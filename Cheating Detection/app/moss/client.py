"""Executes the official Stanford MOSS Perl script safely with retries and validation."""

from __future__ import annotations

import logging
import os
import re
import subprocess
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Protocol

from app.core.config import Settings, get_settings
from app.core.exceptions import MossIntegrationError

logger = logging.getLogger(__name__)

MOSS_URL_RE = re.compile(r"https?://moss\.stanford\.edu/results/\S+", re.IGNORECASE)


@dataclass
class MossExecutionResult:
    report_url: str
    command_args: list[str]
    stdout: str
    stderr: str
    attempts: int


class MossClientProtocol(Protocol):
    """Protocol enabling clean dependency injection for tests without altering production."""

    def submit(
        self,
        *,
        staging_dir: Path,
        language: str,
        student_files: list[str],
        base_files: list[str],
        directory_mode: bool = True,
        comment: str = "",
    ) -> MossExecutionResult:
        ...


class OfficialMossScriptClient:
    """Invokes the authentic Stanford MOSS Perl submission script (`./moss`)."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    def validate_environment(self) -> tuple[str, Path]:
        if not self.settings.moss_transmission_approved:
            raise MossIntegrationError(
                "External transmission to Stanford MOSS is disabled "
                "(MOSS_TRANSMISSION_APPROVED=false)."
            )

        moss_path = self.settings.resolved_moss_script()
        if not moss_path.is_file():
            raise MossIntegrationError(
                f"Official Stanford MOSS script not found at '{moss_path}'. "
                "Place the official 'moss' Perl script in the workspace root or set MOSS_SCRIPT_PATH."
            )

        content = moss_path.read_text(encoding="utf-8", errors="replace")
        if "[moss.stanford.edu](" in content:
            raise MossIntegrationError(
                "The 'moss' script contains an email-client markdown link in $server "
                "('[moss.stanford.edu](http://moss.stanford.edu/)'). "
                "Ensure $server = 'moss.stanford.edu'; is plain text in the official script."
            )

        if "MOSS_USER_ID" in content and not self._moss_user_id():
            raise MossIntegrationError(
                "MOSS user ID is not configured. Set CHEATING_DETECTION_MOSS_USER_ID in "
                "PROCTR backend/.env (or MOSS_USER_ID in this module's .env)."
            )

        perl_exe = self.settings.resolved_perl_executable()
        return perl_exe, moss_path

    def _moss_user_id(self) -> str:
        return self.settings.moss_user_id.strip() or os.environ.get("MOSS_USER_ID", "").strip()

    def submit(
        self,
        *,
        staging_dir: Path,
        language: str,
        student_files: list[str],
        base_files: list[str],
        directory_mode: bool = True,
        comment: str = "",
    ) -> MossExecutionResult:
        if not student_files:
            raise MossIntegrationError("No student source files provided to MOSS submission")

        perl_exe, moss_path = self.validate_environment()

        cmd: list[str] = [perl_exe, str(moss_path), "-l", language]
        if directory_mode:
            cmd.append("-d")
        if self.settings.moss_experimental:
            cmd.append("-x")
        cmd.extend(["-m", str(self.settings.moss_max_matches)])
        cmd.extend(["-n", str(self.settings.moss_show_matches)])
        if comment:
            safe_comment = re.sub(r"[^A-Za-z0-9_.:/\- ]+", "_", comment)[:100]
            cmd.extend(["-c", safe_comment])
        for bf in base_files:
            cmd.extend(["-b", bf])
        cmd.extend(student_files)

        max_attempts = max(1, self.settings.moss_max_retries)
        last_error: str = ""
        script_env = {**os.environ}
        if self._moss_user_id():
            script_env["MOSS_USER_ID"] = self._moss_user_id()

        for attempt in range(1, max_attempts + 1):
            try:
                proc = subprocess.run(
                    cmd,
                    cwd=str(staging_dir),
                    # Never inherit stdin: under the backend supervisor it is a pipe that a
                    # watcher thread is blocked reading, and on Windows Perl then hangs on it.
                    stdin=subprocess.DEVNULL,
                    capture_output=True,
                    text=True,
                    timeout=self.settings.moss_timeout_seconds,
                    check=False,
                    env=script_env,
                )
            except subprocess.TimeoutExpired:
                last_error = (
                    f"MOSS script timed out after {self.settings.moss_timeout_seconds}s"
                )
                logger.warning("MOSS attempt %d/%d timed out", attempt, max_attempts)
            except OSError as exc:
                raise MossIntegrationError(
                    f"Failed to execute Perl '{perl_exe}' on '{moss_path}': {exc}"
                ) from exc
            else:
                combined_out = f"{proc.stdout}\n{proc.stderr}"
                match = MOSS_URL_RE.findall(combined_out)
                if proc.returncode == 0 and match:
                    report_url = match[-1].strip().rstrip("/")
                    return MossExecutionResult(
                        report_url=report_url,
                        command_args=[c if i != 1 else str(moss_path.name) for i, c in enumerate(cmd)],
                        stdout=proc.stdout,
                        stderr=proc.stderr,
                        attempts=attempt,
                    )
                last_error = (
                    f"MOSS exited with code {proc.returncode}. "
                    f"stdout={proc.stdout.strip()!r} stderr={proc.stderr.strip()!r}"
                )
                logger.warning(
                    "MOSS attempt %d/%d failed: %s", attempt, max_attempts, last_error
                )

            if attempt < max_attempts:
                time.sleep(self.settings.moss_retry_backoff_seconds * attempt)

        raise MossIntegrationError(
            f"Stanford MOSS submission failed after {max_attempts} attempt(s): {last_error}"
        )

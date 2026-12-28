"""Coordinates a single MOSS submission run, report retrieval, and result persistence."""

from __future__ import annotations

import tempfile
from datetime import datetime, timezone
from pathlib import Path

import httpx
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import MossIntegrationError
from app.database.models.detection import (
    MossResult,
    MossRun,
    MossSubmissionGroup,
    ProcessingError,
)
from app.database.models.enums import MossRunMode, MossRunStatus
from app.database.models.exam import QuestionBaseFile
from app.database.models.submission import ExtractedCodeBlock
from app.moss.client import MossClientProtocol, OfficialMossScriptClient
from app.moss.report_parser import (
    ParsedMossPair,
    parse_moss_index_html,
    parse_moss_match_frames,
)
from app.moss.report_retriever import RetrievedMossReport, retrieve_and_archive_moss_report
from app.moss.submission_builder import StagedMossJob, stage_moss_submission
from app.storage.interfaces import StorageBackend


class MossRunManager:
    """Executes one MOSS run (QUESTION_WISE or EXAM_WIDE) and persists parsed results."""

    def __init__(
        self,
        db: Session,
        storage: StorageBackend,
        *,
        moss_client: MossClientProtocol | None = None,
        http_client: httpx.Client | None = None,
        settings: Settings | None = None,
    ) -> None:
        self.db = db
        self.storage = storage
        self.settings = settings or get_settings()
        self.moss_client = moss_client or OfficialMossScriptClient(self.settings)
        self.http_client = http_client

    def execute_run(
        self,
        *,
        exam_id: str,
        job_id: str | None,
        mode: MossRunMode,
        moss_language: str,
        question_id: str | None,
        student_blocks: list[tuple[str, str, ExtractedCodeBlock, str | None]],
        base_files: list[QuestionBaseFile],
        comment: str = "",
    ) -> tuple[MossRun, dict[str, list], StagedMossJob | None]:
        """Stage files, invoke official MOSS, retrieve & archive HTML, parse pairs."""
        distinct_students = {(sid, vid) for sid, vid, _cb, _qid in student_blocks}
        run = MossRun(
            exam_id=exam_id,
            job_id=job_id,
            mode=mode,
            question_id=question_id,
            moss_language=moss_language,
            status=MossRunStatus.PENDING,
            submission_count=len(distinct_students),
            base_file_count=len(base_files),
            started_at=datetime.now(timezone.utc),
        )
        self.db.add(run)
        self.db.flush()

        if len(distinct_students) < 2:
            run.status = MossRunStatus.SKIPPED
            run.error_message = (
                f"Only {len(distinct_students)} eligible student submission(s) in language "
                f"'{moss_language}'; at least 2 distinct students are required for comparison."
            )
            run.completed_at = datetime.now(timezone.utc)
            self.db.flush()
            return run, {}, None

        with tempfile.TemporaryDirectory(prefix=f"moss_{run.id}_") as tmp_dir:
            staged = stage_moss_submission(
                staging_dir=Path(tmp_dir),
                moss_language=moss_language,
                student_blocks=student_blocks,
                base_files=base_files,
                storage=self.storage,
            )

            if len(staged.alias_to_student) < 2:
                run.status = MossRunStatus.SKIPPED
                run.error_message = (
                    "Fewer than 2 non-empty student submissions remained after filtering."
                )
                run.completed_at = datetime.now(timezone.utc)
                self.db.flush()
                return run, {}, staged

            run.alias_map = staged.alias_to_student
            for alias, info in staged.alias_to_student.items():
                grp = MossSubmissionGroup(
                    moss_run_id=run.id,
                    exam_id=exam_id,
                    student_id=info["student_id"],
                    submission_version_id=info["submission_version_id"],
                    opaque_alias=alias,
                    files_submitted=info["files"],
                )
                self.db.add(grp)
            self.db.flush()

            try:
                exec_res = self.moss_client.submit(
                    staging_dir=staged.staging_dir,
                    language=moss_language,
                    student_files=staged.student_file_rel_paths,
                    base_files=staged.base_file_rel_paths,
                    directory_mode=staged.use_directory_mode,
                    comment=comment,
                )
                run.moss_report_url = exec_res.report_url
                run.command_summary = {
                    "attempts": exec_res.attempts,
                    "directory_mode": staged.use_directory_mode,
                    "language": moss_language,
                    "student_file_count": len(staged.student_file_rel_paths),
                    "base_file_count": len(staged.base_file_rel_paths),
                    "skipped_files": staged.skipped_files,
                }
                run.status = MossRunStatus.SUBMITTED
                self.db.flush()

                retrieved: RetrievedMossReport = retrieve_and_archive_moss_report(
                    report_url=exec_res.report_url,
                    exam_id=exam_id,
                    moss_run_id=run.id,
                    storage=self.storage,
                    settings=self.settings,
                    http_client=self.http_client,
                )
                run.archived_index_key = retrieved.index_storage_key
                run.status = MossRunStatus.REPORT_RETRIEVED
                self.db.flush()

                parsed_pairs: list[ParsedMossPair] = parse_moss_index_html(
                    retrieved.index_html
                )
                match_pages_by_idx = {m.match_index: m for m in retrieved.matches}
                blocks_by_result_id: dict[str, list] = {}

                for pair in parsed_pairs:
                    info_a = staged.alias_to_student.get(pair.alias_a)
                    info_b = staged.alias_to_student.get(pair.alias_b)
                    if not info_a or not info_b:
                        continue
                    # Never report same-student self-comparison
                    if info_a["student_id"] == info_b["student_id"]:
                        continue

                    page_bundle = match_pages_by_idx.get(pair.match_index)
                    mres = MossResult(
                        moss_run_id=run.id,
                        exam_id=exam_id,
                        match_index=pair.match_index,
                        student_a_id=info_a["student_id"],
                        student_b_id=info_b["student_id"],
                        submission_version_a_id=info_a["submission_version_id"],
                        submission_version_b_id=info_b["submission_version_id"],
                        student_a_pct=pair.pct_a,
                        student_b_pct=pair.pct_b,
                        lines_matched=pair.lines_matched,
                        moss_match_url=page_bundle.match_url if page_bundle else None,
                        archived_match_html_key=page_bundle.match_html_key if page_bundle else None,
                        archived_left_html_key=page_bundle.left_html_key if page_bundle else None,
                        archived_right_html_key=page_bundle.right_html_key if page_bundle else None,
                        raw_label_a=pair.raw_label_a,
                        raw_label_b=pair.raw_label_b,
                    )
                    self.db.add(mres)
                    self.db.flush()

                    if page_bundle:
                        blocks = parse_moss_match_frames(
                            top_html=page_bundle.top_html,
                            left_html=page_bundle.left_html,
                            right_html=page_bundle.right_html,
                            fallback_label_a=pair.raw_label_a,
                            fallback_label_b=pair.raw_label_b,
                        )
                    else:
                        blocks = []
                    blocks_by_result_id[mres.id] = blocks

                run.status = MossRunStatus.PARSED
                run.completed_at = datetime.now(timezone.utc)
                self.db.flush()
                return run, blocks_by_result_id, staged

            except MossIntegrationError as exc:
                run.status = MossRunStatus.FAILED
                run.error_message = exc.message
                run.completed_at = datetime.now(timezone.utc)
                err = ProcessingError(
                    exam_id=exam_id,
                    job_id=job_id,
                    moss_run_id=run.id,
                    stage="moss_execution",
                    error_code=exc.error_code,
                    message=exc.message,
                )
                self.db.add(err)
                self.db.flush()
                raise

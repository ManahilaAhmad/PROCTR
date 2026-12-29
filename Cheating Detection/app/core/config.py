"""Application configuration using Pydantic Settings."""

from __future__ import annotations

import re
import shutil
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_perl_executable() -> str:
    """Resolve Perl executable from PATH or common Windows Git/Cygwin/Strawberry locations."""
    found = shutil.which("perl")
    if found:
        return found
    for candidate in (
        r"C:\Program Files\Git\usr\bin\perl.exe",
        r"C:\Program Files (x86)\Git\usr\bin\perl.exe",
        r"C:\cygwin64\bin\perl.exe",
        r"C:\Strawberry\perl\bin\perl.exe",
    ):
        if Path(candidate).exists():
            return candidate
    return "perl"


class Settings(BaseSettings):
    """Runtime settings loaded from environment variables and optional .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "PROCTR MOSS Cheating Detection Module"
    app_env: str = "development"
    debug: bool = True
    log_level: str = "INFO"

    # Database
    database_url: str = "sqlite:///./local_storage/proctr_moss.db"

    # Postgres schema for this module's tables (keeps them apart from PROCTR's own tables)
    database_schema: str = ""

    # Storage: "local" (folder) or "supabase" (private bucket, encrypted)
    storage_backend: str = "local"
    local_storage_root: str = "./local_storage"
    supabase_url: str = ""
    supabase_secret_key: str = ""
    supabase_bucket: str = "proctr-cheating-detection"
    storage_encryption_key: str = ""

    # Upload & Archive Security Limits
    max_upload_file_bytes: int = 50 * 1024 * 1024  # 50 MB
    max_zip_uncompressed_bytes: int = 100 * 1024 * 1024  # 100 MB
    max_zip_entry_count: int = 500
    max_zip_depth: int = 5
    max_zip_compression_ratio: int = 50

    # OCR
    ocr_engine: str = "rapidocr"
    tesseract_cmd: str = ""

    # Official Stanford MOSS Script Configuration
    moss_script_path: str = "./moss"
    perl_executable: str = ""
    moss_max_matches: int = 10
    moss_show_matches: int = 250
    moss_timeout_seconds: int = 180
    moss_max_retries: int = 3
    moss_retry_backoff_seconds: float = 3.0
    moss_report_fetch_timeout_seconds: int = 30
    moss_experimental: bool = False
    moss_transmission_approved: bool = True

    # Stanford MOSS user ID, passed to the ./moss script as MOSS_USER_ID
    moss_user_id: str = ""

    # Shared secret PROCTR's backend sends in X-PROCTR-Service-Token. Empty = no check (standalone).
    service_token: str = ""

    # Optional AI mapper (disabled by default)
    ai_mapper_enabled: bool = False

    def resolved_storage_root(self) -> Path:
        root = Path(self.local_storage_root).resolve()
        root.mkdir(parents=True, exist_ok=True)
        return root

    def resolved_moss_script(self) -> Path:
        return Path(self.moss_script_path).resolve()

    def resolved_perl_executable(self) -> str:
        if self.perl_executable.strip():
            return self.perl_executable.strip()
        return _default_perl_executable()


PROCTR_ENV_FILE = Path(__file__).resolve().parents[3] / "backend" / ".env"
PROCTR_ENV_PREFIX = "CHEATING_DETECTION_"


def _settings_from_proctr_env() -> dict[str, str]:
    """Read CHEATING_DETECTION_* keys from PROCTR's backend/.env (prefix removed).

    The prefix keeps these apart from PROCTR's own keys such as DATABASE_URL.
    Values here take precedence over this module's own standalone .env.
    """
    if not PROCTR_ENV_FILE.is_file():
        return {}
    from dotenv import dotenv_values

    env = dotenv_values(PROCTR_ENV_FILE)
    values = {
        key[len(PROCTR_ENV_PREFIX):].lower(): value
        for key, value in env.items()
        if key.startswith(PROCTR_ENV_PREFIX) and value is not None
    }
    # Shared with PROCTR rather than copied: its Supabase project credentials.
    for shared_key in ("SUPABASE_URL", "SUPABASE_SECRET_KEY"):
        if env.get(shared_key) and not values.get(shared_key.lower()):
            values[shared_key.lower()] = env[shared_key]
    # CHEATING_DETECTION_DATABASE_URL=proctr means "PROCTR's own Postgres database"
    # (tables go in database_schema, so they never mix with PROCTR's).
    if values.get("database_url") == "proctr" and env.get("DATABASE_URL"):
        values["database_url"] = re.sub(r"^postgres(ql)?://", "postgresql+psycopg2://", env["DATABASE_URL"])
    return values


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings(**_settings_from_proctr_env())

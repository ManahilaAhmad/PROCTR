"""Shared FastAPI dependencies for DB sessions, settings, and storage backend."""

from __future__ import annotations

from functools import lru_cache

from fastapi import Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.database.session import get_db, get_session_factory
from app.storage.interfaces import StorageBackend
from app.storage.local_storage import LocalStorageBackend


@lru_cache(maxsize=1)
def build_storage() -> StorageBackend:
    """Build the configured storage backend once: local folder, or encrypted Supabase bucket."""
    settings = get_settings()
    if settings.storage_backend == "local":
        return LocalStorageBackend(settings.resolved_storage_root())
    if settings.storage_backend == "supabase":
        from app.storage.crypto import FileCipher
        from app.storage.supabase_storage import SupabaseStorageBackend

        backend = SupabaseStorageBackend(
            url=settings.supabase_url,
            secret_key=settings.supabase_secret_key,
            bucket=settings.supabase_bucket,
            cipher=FileCipher(settings.storage_encryption_key),
        )
        backend.ensure_bucket()
        return backend
    raise RuntimeError(f"Unsupported storage_backend: {settings.storage_backend}")


def get_storage(settings: Settings = Depends(get_settings)) -> StorageBackend:
    """Return the configured storage backend."""
    return build_storage()


def get_db_session(db: Session = Depends(get_db)) -> Session:
    """Expose DB session dependency."""
    return db


def get_background_session_factory():
    """Session factory for work that outlives the request (background detection jobs)."""
    return get_session_factory()

"""Abstract storage interface allowing local FS now and Supabase Storage later."""

from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path


class StorageBackend(ABC):
    """Port for persisting immutable uploads, extracted artifacts, and archived reports."""

    @abstractmethod
    def save_bytes(self, storage_key: str, data: bytes) -> str:
        """Persist bytes at storage_key (must fail or isolate safely) and return normalized key."""

    @abstractmethod
    def read_bytes(self, storage_key: str) -> bytes:
        """Read bytes for a stored object."""

    @abstractmethod
    def exists(self, storage_key: str) -> bool:
        """Return True if storage_key exists."""

    @abstractmethod
    def delete(self, storage_key: str) -> None:
        """Delete object if present (never used on immutable student originals in normal flows)."""

    @abstractmethod
    def materialize_to_path(self, storage_key: str, dest_path: Path) -> Path:
        """Copy a stored artifact to a local filesystem path (e.g., staging directory for MOSS)."""

    @abstractmethod
    def resolve_local_path(self, storage_key: str) -> Path | None:
        """Return local filesystem path when backed by local disk, else None."""

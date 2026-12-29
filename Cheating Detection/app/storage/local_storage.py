"""Local filesystem implementation of StorageBackend with strict path containment."""

from __future__ import annotations

import shutil
from pathlib import Path, PurePosixPath

from app.core.exceptions import StorageError
from app.core.security import ensure_within_directory
from app.storage.interfaces import StorageBackend


class LocalStorageBackend(StorageBackend):
    """Stores artifacts inside a confined local root directory."""

    def __init__(self, root_dir: Path) -> None:
        self.root_dir = root_dir.resolve()
        self.root_dir.mkdir(parents=True, exist_ok=True)

    def _safe_target(self, storage_key: str) -> Path:
        clean_key = storage_key.replace("\\", "/").lstrip("/")
        if not clean_key:
            raise StorageError("Empty storage key is not allowed")
        parts = PurePosixPath(clean_key).parts
        if any(p in {"..", ""} for p in parts):
            raise StorageError(f"Unsafe storage key rejected: {storage_key}")
        candidate = self.root_dir.joinpath(*parts)
        return ensure_within_directory(self.root_dir, candidate)

    def save_bytes(self, storage_key: str, data: bytes) -> str:
        target = self._safe_target(storage_key)
        target.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = target.with_name(f".{target.name}.tmp")
        try:
            tmp_path.write_bytes(data)
            tmp_path.replace(target)
        except OSError as exc:
            if tmp_path.exists():
                tmp_path.unlink(missing_ok=True)
            raise StorageError(f"Failed to write storage object '{storage_key}': {exc}") from exc
        return storage_key.replace("\\", "/").lstrip("/")

    def read_bytes(self, storage_key: str) -> bytes:
        target = self._safe_target(storage_key)
        if not target.is_file():
            raise StorageError(f"Storage object not found: {storage_key}")
        try:
            return target.read_bytes()
        except OSError as exc:
            raise StorageError(f"Failed to read storage object '{storage_key}': {exc}") from exc

    def exists(self, storage_key: str) -> bool:
        target = self._safe_target(storage_key)
        return target.is_file()

    def delete(self, storage_key: str) -> None:
        target = self._safe_target(storage_key)
        if target.is_file():
            target.unlink(missing_ok=True)

    def materialize_to_path(self, storage_key: str, dest_path: Path) -> Path:
        src = self._safe_target(storage_key)
        if not src.is_file():
            raise StorageError(f"Storage object not found for materialization: {storage_key}")
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest_path)
        return dest_path

    def resolve_local_path(self, storage_key: str) -> Path | None:
        return self._safe_target(storage_key)

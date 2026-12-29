"""Supabase Storage implementation of StorageBackend (private bucket, encrypted objects)."""

from __future__ import annotations

from pathlib import Path, PurePosixPath
from urllib.parse import quote

import httpx

from app.core.exceptions import StorageError
from app.storage.crypto import FileCipher
from app.storage.interfaces import StorageBackend


class SupabaseStorageBackend(StorageBackend):
    """Stores artifacts in a private Supabase Storage bucket, encrypted with AES-256-GCM.

    Only the module (holding the service key and encryption key) can read them.
    """

    def __init__(self, *, url: str, secret_key: str, bucket: str, cipher: FileCipher, timeout: float = 60.0) -> None:
        if not url or not secret_key:
            raise StorageError("Supabase Storage needs SUPABASE_URL and SUPABASE_SECRET_KEY.")
        self.bucket = bucket
        self.cipher = cipher
        self._client = httpx.Client(
            base_url=f"{url.rstrip('/')}/storage/v1",
            headers={"apikey": secret_key, "Authorization": f"Bearer {secret_key}"},
            timeout=timeout,
        )

    @staticmethod
    def _clean_key(storage_key: str) -> str:
        clean = storage_key.replace("\\", "/").lstrip("/")
        parts = PurePosixPath(clean).parts
        if not clean or any(p in {"..", ".", ""} for p in parts):
            raise StorageError(f"Unsafe storage key rejected: {storage_key}")
        return "/".join(parts)

    def _object_path(self, storage_key: str) -> str:
        return f"/object/{quote(self.bucket)}/{quote(self._clean_key(storage_key))}"

    def ensure_bucket(self) -> None:
        response = self._client.get(f"/bucket/{quote(self.bucket)}")
        if response.status_code == 200:
            return
        created = self._client.post("/bucket", json={"id": self.bucket, "name": self.bucket, "public": False})
        if created.status_code not in (200, 201) and "already exists" not in created.text.lower():
            raise StorageError(f"Unable to create Supabase bucket '{self.bucket}': HTTP {created.status_code}")

    def save_bytes(self, storage_key: str, data: bytes) -> str:
        response = self._client.post(
            self._object_path(storage_key),
            content=self.cipher.encrypt(data),
            headers={"Content-Type": "application/octet-stream", "x-upsert": "true"},
        )
        if response.status_code not in (200, 201):
            raise StorageError(f"Failed to store '{storage_key}' in Supabase: HTTP {response.status_code}")
        return self._clean_key(storage_key)

    def read_bytes(self, storage_key: str) -> bytes:
        response = self._client.get(self._object_path(storage_key))
        if response.status_code in (400, 404):
            raise StorageError(f"Storage object not found: {storage_key}")
        if response.status_code != 200:
            raise StorageError(f"Failed to read '{storage_key}' from Supabase: HTTP {response.status_code}")
        return self.cipher.decrypt(response.content)

    def exists(self, storage_key: str) -> bool:
        response = self._client.head(self._object_path(storage_key))
        return response.status_code == 200

    def delete(self, storage_key: str) -> None:
        response = self._client.request(
            "DELETE", f"/object/{quote(self.bucket)}", json={"prefixes": [self._clean_key(storage_key)]}
        )
        if response.status_code not in (200, 204, 404):
            raise StorageError(f"Failed to delete '{storage_key}' from Supabase: HTTP {response.status_code}")

    def materialize_to_path(self, storage_key: str, dest_path: Path) -> Path:
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        dest_path.write_bytes(self.read_bytes(storage_key))
        return dest_path

    def resolve_local_path(self, storage_key: str) -> Path | None:
        return None

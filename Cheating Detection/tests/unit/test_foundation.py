"""Phase 1 foundation tests: health endpoint, DB isolation, storage containment."""

from __future__ import annotations

import pytest

from app.core.exceptions import StorageError
from app.storage.local_storage import LocalStorageBackend


def test_health_endpoint(api_client) -> None:
    resp = api_client.get("/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "healthy"
    assert body["database"] == "ok"
    assert body["storage"] == "ok"


def test_storage_save_read_and_traversal_block(tmp_storage: LocalStorageBackend) -> None:
    key = tmp_storage.save_bytes("exams/e1/test.txt", b"hello world")
    assert key == "exams/e1/test.txt"
    assert tmp_storage.exists(key)
    assert tmp_storage.read_bytes(key) == b"hello world"

    with pytest.raises(StorageError):
        tmp_storage.save_bytes("../../outside.txt", b"bad")

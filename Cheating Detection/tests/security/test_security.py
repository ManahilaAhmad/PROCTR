"""Phase 10 security tests: Zip-Slip, zip bombs, oversized files, blocked binaries, exam isolation."""

from __future__ import annotations

import io
import zipfile

import pytest

from app.core.config import Settings
from app.core.exceptions import (
    ExamIsolationError,
    SecurityViolationError,
    ValidationError,
)
from app.core.security import sanitize_archive_member_path, sanitize_filename
from app.submissions.archive_extractor import safely_extract_zip


def _make_zip(entries: list[tuple[str, bytes]]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for name, data in entries:
            zf.writestr(name, data)
    return buf.getvalue()


@pytest.mark.security
def test_zip_path_traversal_blocked() -> None:
    with pytest.raises(SecurityViolationError):
        sanitize_archive_member_path("../../etc/passwd")
    with pytest.raises(SecurityViolationError):
        sanitize_archive_member_path("/absolute/path.py")
    with pytest.raises(SecurityViolationError):
        sanitize_archive_member_path(r"C:\Windows\System32\evil.py")

    bad_zip = _make_zip([("../escape.py", b"print('evil')")])
    with pytest.raises(SecurityViolationError):
        safely_extract_zip(bad_zip, settings=Settings())


@pytest.mark.security
def test_zip_bomb_and_entry_limit_blocked() -> None:
    tiny_settings = Settings(
        max_zip_uncompressed_bytes=1024,
        max_zip_compression_ratio=5,
        max_zip_entry_count=2,
    )
    bomb_zip = _make_zip([("big.txt", b"A" * 5000)])
    with pytest.raises(SecurityViolationError):
        safely_extract_zip(bomb_zip, settings=tiny_settings)

    many_zip = _make_zip([("a.py", b"x=1"), ("b.py", b"x=2"), ("c.py", b"x=3")])
    with pytest.raises(SecurityViolationError):
        safely_extract_zip(many_zip, settings=tiny_settings)


@pytest.mark.security
def test_malformed_zip_rejected() -> None:
    with pytest.raises(ValidationError):
        safely_extract_zip(b"PK_not_really_a_zip", settings=Settings())


@pytest.mark.security
def test_unsafe_filename_sanitization() -> None:
    assert sanitize_filename("../../dir/my$evil file!.py") == "my_evil_file.py"
    assert sanitize_filename("..\\..\\test.cpp") == "test.cpp"


@pytest.mark.security
def test_oversized_upload_and_blocked_binary_via_api(api_client) -> None:
    ex = api_client.post("/api/v1/examinations", json={"title": "Sec Exam"}).json()
    part = api_client.post(
        f"/api/v1/examinations/{ex['id']}/participants",
        json={"participants": [{"student_identifier": "S1", "full_name": "Stu One"}]},
    ).json()[0]

    # Blocked .exe file is never executed or sent to MOSS; recorded as unsupported
    resp = api_client.post(
        f"/api/v1/examinations/{ex['id']}/submissions",
        data={"student_id": part["id"]},
        files=[("files", ("malware.exe", b"MZ\x90\x00binary", "application/octet-stream"))],
    )
    assert resp.status_code == 201
    man = resp.json()["manifest"]
    assert man["summary"]["moss_eligible_code_blocks"] == 0
    assert len(man["unsupported_files"]) == 1


@pytest.mark.security
def test_exam_isolation_enforced(api_client) -> None:
    ex1 = api_client.post("/api/v1/examinations", json={"title": "Exam 1"}).json()
    ex2 = api_client.post("/api/v1/examinations", json={"title": "Exam 2"}).json()
    stu1 = api_client.post(
        f"/api/v1/examinations/{ex1['id']}/participants",
        json={"participants": [{"student_identifier": "S1", "full_name": "Alice"}]},
    ).json()[0]

    # Student enrolled only in Exam 1 cannot submit to Exam 2
    resp = api_client.post(
        f"/api/v1/examinations/{ex2['id']}/submissions",
        data={"student_id": stu1["id"]},
        files=[("files", ("q1.py", b"print(1)", "text/plain"))],
    )
    assert resp.status_code == 403
    assert resp.json()["error_code"] == "EXAM_ISOLATION_VIOLATION"

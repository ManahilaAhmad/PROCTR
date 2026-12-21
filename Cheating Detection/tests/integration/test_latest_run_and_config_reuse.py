"""Regression tests: (1) results are reused only when nothing relevant changed,
(2) results not found in the latest run are labelled as history, never as current.

MOSS is faked (the existing test client + a fake report transport), so these runs exercise
the job/result logic, not Stanford MOSS.
"""

from __future__ import annotations

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.api.deps import get_background_session_factory, get_db_session, get_storage
from app.core.security import generate_opaque_student_alias
from app.database.models.enums import JobStatus
from app.detection.orchestrator import DetectionOrchestrator
from app.evidence.report_exporter import build_teacher_report_data
from app.main import create_app
from tests.end_to_end.test_full_pipeline import _fake_moss_http_transport, _TestMossClient
from tests.integration.test_proctr_sync_and_background_detection import CODE, _question, _sync, _upload

PREFIX = "/api/v1/integration/proctr"
NO_MATCHES = "<html><body><table><tr><th>File 1</th><th>File 2</th><th>Lines Matched</th></tr></table></body></html>"


@pytest.fixture()
def client(db_session: Session, tmp_storage) -> TestClient:
    factory = sessionmaker(bind=db_session.get_bind(), autocommit=False, autoflush=False, expire_on_commit=False)
    app = create_app()
    app.dependency_overrides[get_db_session] = lambda: db_session
    app.dependency_overrides[get_storage] = lambda: tmp_storage
    app.dependency_overrides[get_background_session_factory] = lambda: factory
    with TestClient(app) as test_client:
        yield test_client


def _setup(client) -> dict:
    synced = _sync(client, [_question(1, "qa"), _question(2, "qb")])
    for student in ("s1", "s2"):
        _upload(client, student, {"Q1/a.py": CODE, "Q2/b.py": CODE.replace("total", "acc")}, f"sub-{student}")
    return synced


def _orchestrator(db_session, tmp_storage, synced, *, matches=True) -> DetectionOrchestrator:
    alias_a = generate_opaque_student_alias(synced["student_id_map"]["s1"], 1)
    alias_b = generate_opaque_student_alias(synced["student_id_map"]["s2"], 2)

    def handler(request: httpx.Request) -> httpx.Response:
        if not matches:
            return httpx.Response(200, text=NO_MATCHES)
        text = _fake_moss_http_transport().handle_request(request).text
        return httpx.Response(200, text=text.replace("stu_001", alias_a).replace("stu_002", alias_b))

    return DetectionOrchestrator(db_session, tmp_storage, moss_client=_TestMossClient(),
                                 http_client=httpx.Client(transport=httpx.MockTransport(handler)))


def _run(db_session, tmp_storage, synced, **kw):
    orch = _orchestrator(db_session, tmp_storage, synced, matches=kw.pop("matches", True))
    job = orch.run_detection_for_exam(exam_id=synced["exam_id"], **kw)
    assert job.status == JobStatus.SUCCEEDED, job.error_details
    return job


def _start(db_session, tmp_storage, synced):
    db_session.expire_all()
    return _orchestrator(db_session, tmp_storage, synced).start_detection_job(exam_id=synced["exam_id"])


def _put_starter(client, text: str, name: str = "starter.py") -> None:
    response = client.put(f"{PREFIX}/exams/proctr_exam_t/base-files", files=[("files", (name, text.encode(), "text/plain"))])
    assert response.status_code == 200, response.text


# ── Issue 1: reuse only when nothing relevant changed ─────────────────────

def test_unchanged_exam_and_submissions_reuse_the_successful_job(client, db_session, tmp_storage):
    synced = _setup(client)
    first = _run(db_session, tmp_storage, synced)
    job, is_new = _start(db_session, tmp_storage, synced)
    assert (job.id, is_new) == (first.id, False)
    again = _run(db_session, tmp_storage, synced)  # direct path reuses too
    assert again.id == first.id


def test_changed_starter_code_is_not_reused(client, db_session, tmp_storage):
    synced = _setup(client)
    _put_starter(client, "def helper():\n    return 1\n")
    first = _run(db_session, tmp_storage, synced)
    _put_starter(client, "def helper():\n    return 2\n")
    job, is_new = _start(db_session, tmp_storage, synced)
    assert is_new and job.id != first.id


def test_changed_question_set_is_not_reused(client, db_session, tmp_storage):
    synced = _setup(client)
    first = _run(db_session, tmp_storage, synced)
    _sync(client, [_question(1, "qa"), _question(2, "qb"), _question(3, "qc")])  # question added
    job, is_new = _start(db_session, tmp_storage, synced)
    assert is_new and job.id != first.id


def test_renaming_or_renumbering_alone_does_not_force_a_new_run(client, db_session, tmp_storage):
    """MOSS compares the same files for the same questions, so the earlier result still holds."""
    synced = _setup(client)
    first = _run(db_session, tmp_storage, synced)
    renamed = [{**_question(1, "qb"), "title": "Strings"}, {**_question(2, "qa"), "prompt_text": "edited"}]
    _sync(client, renamed)
    job, is_new = _start(db_session, tmp_storage, synced)
    assert (job.id, is_new) == (first.id, False)


def test_archived_then_restored_question(client, db_session, tmp_storage):
    synced = _setup(client)
    first = _run(db_session, tmp_storage, synced)

    _sync(client, [_question(1, "qa")])  # q2 archived -> different MOSS input
    archived_job, is_new = _start(db_session, tmp_storage, synced)
    assert is_new and archived_job.id != first.id
    db_session.expire_all()
    _run(db_session, tmp_storage, synced, existing_job=archived_job)

    _sync(client, [_question(1, "qa"), _question(2, "qb")])  # q2 restored -> same input as the first run
    restored_job, is_new = _start(db_session, tmp_storage, synced)
    # The first job matches again, but it is no longer what the results page shows (the
    # archived-question run is), so it is run again instead of being reported as current.
    assert is_new and restored_job.id == first.id


# ── Issue 2: latest results vs history ───────────────────────────────────

def test_pair_from_the_latest_run_is_current(client, db_session, tmp_storage):
    synced = _setup(client)
    _run(db_session, tmp_storage, synced)
    exam_id = synced["exam_id"]
    pairs = client.get(f"/api/v1/examinations/{exam_id}/detection/results/overall").json()
    assert len(pairs) == 1 and pairs[0]["is_current"] is True
    questions = client.get(f"/api/v1/examinations/{exam_id}/detection/results/questions").json()
    assert questions and all(q["is_current"] for q in questions)
    status = client.get(f"/api/v1/examinations/{exam_id}/detection/status").json()
    assert status["current_comparisons_count"] == 1


def test_pair_missing_from_the_latest_run_is_history_not_current(client, db_session, tmp_storage):
    synced = _setup(client)
    exam_id = synced["exam_id"]
    first = _run(db_session, tmp_storage, synced)
    pair_id = client.get(f"/api/v1/examinations/{exam_id}/detection/results/overall").json()[0]["id"]
    evidence_before = client.get(f"/api/v1/examinations/{exam_id}/detection/comparisons/{pair_id}").json()

    latest = _run(db_session, tmp_storage, synced, force_new_run=True, matches=False)  # pair no longer matches
    assert latest.id != first.id

    pairs = client.get(f"/api/v1/examinations/{exam_id}/detection/results/overall").json()
    assert [(p["id"], p["is_current"]) for p in pairs] == [(pair_id, False)], "kept, but not presented as current"
    questions = client.get(f"/api/v1/examinations/{exam_id}/detection/results/questions").json()
    assert questions and not any(q["is_current"] for q in questions)
    status = client.get(f"/api/v1/examinations/{exam_id}/detection/status").json()
    assert status["current_comparisons_count"] == 0 and status["comparisons_count"] == 1

    # History stays accessible, unchanged, and labelled.
    detail = client.get(f"/api/v1/examinations/{exam_id}/detection/comparisons/{pair_id}").json()
    assert detail["is_current"] is False
    assert len(detail["evidence_blocks"]) == len(evidence_before["evidence_blocks"]) > 0
    assert all(block["is_current"] is False for block in detail["evidence_blocks"])

    report = build_teacher_report_data(db_session, exam_id)
    assert report["pair_comparisons"][0]["is_current"] is False
    assert report["pair_comparisons"][0]["reasoning"][0].startswith("HISTORICAL RESULT")
    assert all(s["matched_peers_count"] == 0 for s in report["student_summaries"]), "summaries reflect the latest run only"


def test_exam_scoping_still_applies_to_history(client, db_session, tmp_storage):
    synced = _setup(client)
    _run(db_session, tmp_storage, synced)
    pair_id = client.get(f"/api/v1/examinations/{synced['exam_id']}/detection/results/overall").json()[0]["id"]
    other = _sync(client, [], students=(), exam="proctr_exam_other")["exam_id"]
    assert client.get(f"/api/v1/examinations/{other}/detection/comparisons/{pair_id}").status_code == 404

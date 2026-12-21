"""Regression tests for the PROCTR integration fixes:

- questions removed in PROCTR are archived on re-sync (not deleted, not compared again);
- detection is started in the background and returns at once, without duplicate runs.

MOSS itself is not called here: the background run is replaced by a fake that only changes
the job status, so these tests exercise the job lifecycle, not Stanford MOSS.
"""

from __future__ import annotations

import io
import threading
import time
import zipfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.api.deps import get_background_session_factory, get_db_session, get_storage
from app.database.models.detection import ProcessingJob
from app.database.models.enums import JobStatus
from app.database.models.exam import Question
from app.database.repositories.exam_repo import ExamRepository, is_question_archived
from app.database.repositories.submission_repo import SubmissionRepository
from app.detection.orchestrator import DetectionOrchestrator
from app.detection.question_wise import collect_question_wise_batches
from app.jobs.queue import PersistentJobManager
from app.main import create_app

PREFIX = "/api/v1/integration/proctr"


@pytest.fixture()
def client(db_session: Session, tmp_storage) -> TestClient:
    factory = sessionmaker(bind=db_session.get_bind(), autocommit=False, autoflush=False, expire_on_commit=False)
    app = create_app()
    app.dependency_overrides[get_db_session] = lambda: db_session
    app.dependency_overrides[get_storage] = lambda: tmp_storage
    app.dependency_overrides[get_background_session_factory] = lambda: factory
    with TestClient(app) as test_client:
        yield test_client


def _question(n: int, ext: str) -> dict:
    return {"proctr_question_id": ext, "question_number": str(n), "title": f"Question {n}",
            "prompt_text": f"Task {ext}", "order_index": n, "is_programming": True, "expected_language": "python"}


def _sync(client: TestClient, questions: list[dict], students=("s1", "s2"), exam="proctr_exam_t") -> dict:
    response = client.post(f"{PREFIX}/exams/sync", json={
        "proctr_exam_id": exam, "title": "T", "supported_languages": ["python"], "questions": questions,
        "participants": [{"proctr_student_id": s, "student_identifier": s.upper(), "full_name": s} for s in students],
    })
    assert response.status_code == 200, response.text
    return response.json()


def _zip(entries: dict[str, str]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        for name, text in entries.items():
            zf.writestr(name, text)
    return buf.getvalue()


def _upload(client: TestClient, student: str, entries: dict[str, str], sub_id: str, exam="proctr_exam_t") -> dict:
    response = client.post(
        f"{PREFIX}/exams/{exam}/submissions",
        data={"proctr_student_id": student, "proctr_submission_id": sub_id, "is_finalized": "true"},
        files=[("files", ("submission.zip", _zip(entries), "application/zip"))],
    )
    assert response.status_code == 201, response.text
    return response.json()


def _questions_by_ext(db: Session, exam_id: str) -> dict[str, Question]:
    db.expire_all()
    return {q.proctr_question_id: q for q in ExamRepository(db).list_questions(exam_id)}


CODE = "def solve(values):\n    total = 0\n    for v in values:\n        total += v\n    return total\n"


# ── Fix 2: removed questions are archived ───────────────────────────────

def test_removed_question_is_archived_and_numbers_can_shift(client, db_session):
    exam_id = _sync(client, [_question(1, "qa"), _question(2, "qb"), _question(3, "qc")])["exam_id"]

    # PROCTR deletes question 1 and renumbers the rest (2 -> 1, 3 -> 2).
    _sync(client, [_question(1, "qb"), _question(2, "qc")])
    qs = _questions_by_ext(db_session, exam_id)
    assert len(qs) == 3, "the removed question is kept for history, not deleted"
    assert is_question_archived(qs["qa"])
    assert qs["qa"].location_metadata["archived_question_number"] == "1"
    assert qs["qb"].question_number == "1" and qs["qc"].question_number == "2"
    assert not is_question_archived(qs["qb"]) and not is_question_archived(qs["qc"])
    active = ExamRepository(db_session).list_questions(exam_id, include_archived=False)
    assert [q.proctr_question_id for q in active] == ["qb", "qc"]


def test_resync_is_idempotent_and_reorder_does_not_clash(client, db_session):
    exam_id = _sync(client, [_question(1, "qa"), _question(2, "qb"), _question(3, "qc")])["exam_id"]
    _sync(client, [_question(1, "qb"), _question(2, "qc")])
    before = {k: (q.question_number, dict(q.location_metadata or {})) for k, q in _questions_by_ext(db_session, exam_id).items()}

    _sync(client, [_question(1, "qb"), _question(2, "qc")])  # same payload again
    after = {k: (q.question_number, dict(q.location_metadata or {})) for k, q in _questions_by_ext(db_session, exam_id).items()}
    assert after == before

    _sync(client, [_question(1, "qc"), _question(2, "qb")])  # swap order
    qs = _questions_by_ext(db_session, exam_id)
    assert (qs["qc"].question_number, qs["qb"].question_number) == ("1", "2")


def test_question_added_back_in_proctr_is_restored(client, db_session):
    exam_id = _sync(client, [_question(1, "qa"), _question(2, "qb")])["exam_id"]
    _sync(client, [_question(1, "qb")])
    assert is_question_archived(_questions_by_ext(db_session, exam_id)["qa"])
    _sync(client, [_question(1, "qb"), _question(2, "qa")])
    qa = _questions_by_ext(db_session, exam_id)["qa"]
    assert not is_question_archived(qa) and qa.question_number == "2"
    assert "archived_question_number" not in (qa.location_metadata or {})


def test_new_uploads_are_not_mapped_to_removed_questions(client, db_session):
    _sync(client, [_question(1, "qa"), _question(2, "qb")])
    _sync(client, [_question(1, "qa")])  # question 2 removed
    upload = _upload(client, "s1", {"Q2/solution.py": CODE}, "sub-1")
    assert upload["manifest_summary"]["questions_mapped_ids"] == []


def test_removed_questions_get_no_new_question_wise_run(client, db_session):
    exam_id = _sync(client, [_question(1, "qa"), _question(2, "qb")])["exam_id"]
    for student in ("s1", "s2"):
        _upload(client, student, {"Q1/a.py": CODE, "Q2/b.py": CODE.replace("total", "acc")}, f"sub-{student}")
    versions = SubmissionRepository(db_session).get_latest_finalized_versions(exam_id)
    qs = _questions_by_ext(db_session, exam_id)
    before = {q.id for q, *_ in collect_question_wise_batches(db_session, exam_id=exam_id, finalized_versions=versions)}
    assert before == {qs["qa"].id, qs["qb"].id}

    _sync(client, [_question(1, "qa")])  # question 2 removed after the uploads
    db_session.expire_all()
    after = {q.id for q, *_ in collect_question_wise_batches(db_session, exam_id=exam_id, finalized_versions=versions)}
    assert after == {qs["qa"].id}


# ── Fix 1: detection starts in the background, no duplicate runs ────────

class _FakeRun:
    """Replaces the MOSS pipeline in the background thread: marks the job finished after a delay."""

    def __init__(self, seconds: float, final: JobStatus = JobStatus.SUCCEEDED) -> None:
        self.seconds, self.final, self.calls = seconds, final, 0
        self.release = threading.Event()

    def __call__(self, orchestrator: DetectionOrchestrator, *, exam_id: str, force_new_run: bool = False, existing_job=None):
        self.calls += 1
        job = existing_job
        job.status = JobStatus.RUNNING
        orchestrator.db.commit()
        self.release.wait(self.seconds)
        job.status = self.final
        job.error_details = "MOSS server unreachable" if self.final == JobStatus.FAILED else None
        orchestrator.db.commit()
        return job


def _wait_for(client, exam_id: str, job_id: str, statuses: set[str], timeout: float = 10.0) -> dict:
    deadline = time.time() + timeout
    while time.time() < deadline:
        jobs = {j["id"]: j for j in client.get(f"/api/v1/examinations/{exam_id}/detection/jobs").json()}
        if jobs.get(job_id, {}).get("status") in statuses:
            return jobs[job_id]
        time.sleep(0.05)
    raise AssertionError(f"job {job_id} did not reach {statuses}")


def test_start_returns_immediately_and_never_duplicates(client, db_session, monkeypatch):
    fake = _FakeRun(seconds=5.0)
    monkeypatch.setattr(DetectionOrchestrator, "run_detection_for_exam", lambda self, **kw: fake(self, **kw))
    exam_id = _sync(client, [_question(1, "qa")])["exam_id"]
    _upload(client, "s1", {"Q1/a.py": CODE}, "sub-1")
    _upload(client, "s2", {"Q1/a.py": CODE}, "sub-2")

    started = time.time()
    first = client.post(f"{PREFIX}/exams/proctr_exam_t/detection/start").json()
    assert time.time() - started < 2.0, "the request must not wait for the run"
    assert first["started"] is True and first["job"]["status"] in {"QUEUED", "RUNNING"}

    again = client.post(f"{PREFIX}/exams/proctr_exam_t/detection/start").json()
    assert again["started"] is False and again["job"]["id"] == first["job"]["id"], "a running job is reused"

    fake.release.set()
    done = _wait_for(client, exam_id, first["job"]["id"], {"SUCCEEDED"})
    assert done["status"] == "SUCCEEDED"

    repeat = client.post(f"{PREFIX}/exams/proctr_exam_t/detection/start").json()
    assert repeat["started"] is False and repeat["job"]["id"] == first["job"]["id"], "same submissions -> no new run"
    assert fake.calls == 1

    _upload(client, "s2", {"Q1/a.py": CODE + "\nprint(solve([1]))\n"}, "sub-2")  # resubmission
    newer = client.post(f"{PREFIX}/exams/proctr_exam_t/detection/start").json()
    assert newer["started"] is True and newer["job"]["id"] != first["job"]["id"]
    fake.release.set()
    _wait_for(client, exam_id, newer["job"]["id"], {"SUCCEEDED"})
    assert fake.calls == 2


def test_failed_run_for_same_submissions_is_rerun_without_new_job(client, db_session, monkeypatch):
    fake = _FakeRun(seconds=0.0, final=JobStatus.FAILED)
    monkeypatch.setattr(DetectionOrchestrator, "run_detection_for_exam", lambda self, **kw: fake(self, **kw))
    exam_id = _sync(client, [_question(1, "qa")])["exam_id"]
    _upload(client, "s1", {"Q1/a.py": CODE}, "sub-1")
    _upload(client, "s2", {"Q1/a.py": CODE}, "sub-2")
    first = client.post(f"{PREFIX}/exams/proctr_exam_t/detection/start").json()
    failed = _wait_for(client, exam_id, first["job"]["id"], {"FAILED"})
    assert failed["error_details"] == "MOSS server unreachable"

    fake.final = JobStatus.SUCCEEDED
    retry = client.post(f"{PREFIX}/exams/proctr_exam_t/detection/start").json()
    assert retry["started"] is True and retry["job"]["id"] == first["job"]["id"]
    done = _wait_for(client, exam_id, retry["job"]["id"], {"SUCCEEDED"})
    assert done["error_details"] is None
    assert db_session.query(ProcessingJob).filter_by(exam_id=exam_id).count() == 1


def test_queued_job_left_by_a_restart_is_marked_failed(client, db_session, tmp_storage):
    exam_id = _sync(client, [_question(1, "qa")])["exam_id"]
    job = ProcessingJob(exam_id=exam_id, job_type="DETECTION_PIPELINE", status=JobStatus.QUEUED, payload={})
    db_session.add(job)
    db_session.commit()
    assert PersistentJobManager(db_session, tmp_storage).recover_interrupted_jobs() == 1
    db_session.refresh(job)
    assert job.status == JobStatus.FAILED


def test_results_of_a_removed_question_are_kept_after_the_next_run(client, db_session, tmp_storage):
    """Re-runs replace a pair's comparisons; those of an archived question must survive (history)."""
    import httpx

    from app.core.security import generate_opaque_student_alias
    from app.database.models.detection import EvidenceRecord, QuestionWiseComparison
    from tests.end_to_end.test_full_pipeline import _TestMossClient, _fake_moss_http_transport

    synced = _sync(client, [_question(1, "qa"), _question(2, "qb")])
    exam_id = synced["exam_id"]
    for student in ("s1", "s2"):
        _upload(client, student, {"Q1/a.py": CODE, "Q2/b.py": CODE.replace("total", "acc")}, f"sub-{student}")
    alias_a = generate_opaque_student_alias(synced["student_id_map"]["s1"], 1)
    alias_b = generate_opaque_student_alias(synced["student_id_map"]["s2"], 2)

    def handler(request: httpx.Request) -> httpx.Response:
        text = _fake_moss_http_transport().handle_request(request).text
        return httpx.Response(200, text=text.replace("stu_001", alias_a).replace("stu_002", alias_b))

    def run():
        orch = DetectionOrchestrator(db_session, tmp_storage, moss_client=_TestMossClient(),
                                     http_client=httpx.Client(transport=httpx.MockTransport(handler)))
        job = orch.run_detection_for_exam(exam_id=exam_id, force_new_run=True)
        assert job.status == JobStatus.SUCCEEDED, job.error_details

    run()
    qb_id = _questions_by_ext(db_session, exam_id)["qb"].id
    q2_comparisons = db_session.query(QuestionWiseComparison).filter_by(exam_id=exam_id, question_id=qb_id).count()
    q2_runs = {r.id for r in db_session.query(__import__("app.database.models.detection", fromlist=["MossRun"]).MossRun)
               .filter_by(exam_id=exam_id, question_id=qb_id)}
    q2_evidence = db_session.query(EvidenceRecord).filter(EvidenceRecord.moss_run_id.in_(q2_runs)).count()
    assert q2_comparisons == 1 and q2_evidence > 0

    _sync(client, [_question(1, "qa")])  # question 2 removed in PROCTR
    db_session.expire_all()
    run()  # next run: only Q1 question-wise + exam-wide
    db_session.expire_all()
    assert db_session.query(QuestionWiseComparison).filter_by(exam_id=exam_id, question_id=qb_id).count() == q2_comparisons
    assert db_session.query(EvidenceRecord).filter(EvidenceRecord.moss_run_id.in_(q2_runs)).count() == q2_evidence

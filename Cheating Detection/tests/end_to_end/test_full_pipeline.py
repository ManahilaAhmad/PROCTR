"""End-to-end pipeline test: exam paper -> submissions -> auto detection -> evidence -> teacher decision."""

from __future__ import annotations

import io
from pathlib import Path

import httpx
from docx import Document

from app.core.exceptions import MossIntegrationError
from app.database.models.enums import ExamStatus, JobStatus, ReviewStatus
from app.detection.orchestrator import DetectionOrchestrator
from app.jobs.queue import PersistentJobManager
from app.moss.client import MossExecutionResult


def _build_exam_paper_docx() -> bytes:
    doc = Document()
    doc.add_heading("Question 1: Array Sum", level=1)
    doc.add_paragraph("Write a Python function sum_list(nums) to return the sum.")
    doc.add_heading("Question 2: Palindrome", level=1)
    doc.add_paragraph("Write a Python function is_palindrome(s).")
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _fake_moss_http_transport() -> httpx.MockTransport:
    index_html = """
    <html><body><table>
    <tr><th>File 1</th><th>File 2</th><th>Lines Matched</th></tr>
    <tr>
      <td><a href="match0.html">stu_001/ (90%)</a></td>
      <td><a href="match0.html">stu_002/ (88%)</a></td>
      <td>12</td>
    </tr>
    </table></body></html>
    """
    match_html = """
    <html><frameset rows="150,*">
      <frame src="match0-top.html">
      <frameset cols="50%,50%">
        <frame src="match0-0.html">
        <frame src="match0-1.html">
      </frameset>
    </frameset></html>
    """
    top_html = """
    <html><body><table>
    <tr><th>stu_001/q1/sol.py (90%)</th><th></th><th>stu_002/q1/sol.py (88%)</th><th></th></tr>
    <tr><td><a href="match0-0.html#0">1-5</a></td><td></td><td><a href="match0-1.html#0">1-5</a></td><td></td></tr>
    </table></body></html>
    """
    left_html = '<html><body><pre><a name="0"></a><font color="#F00">def sum_list(nums):\n    return sum(nums)</font></pre></body></html>'
    right_html = '<html><body><pre><a name="0"></a><font color="#F00">def sum_list(items):\n    return sum(items)</font></pre></body></html>'

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path
        if path.endswith("match0-top.html"):
            return httpx.Response(200, text=top_html)
        if path.endswith("match0-0.html"):
            return httpx.Response(200, text=left_html)
        if path.endswith("match0-1.html"):
            return httpx.Response(200, text=right_html)
        if path.endswith("match0.html"):
            return httpx.Response(200, text=match_html)
        return httpx.Response(200, text=index_html)

    return httpx.MockTransport(handler)


class _TestMossClient:
    """In-test stub returning a mock MOSS result URL with dynamic student aliases from staging_dir."""

    def __init__(self, fail_once: bool = False) -> None:
        self.fail_once = fail_once
        self.calls = 0

    def submit(
        self,
        *,
        staging_dir: Path,
        language: str,
        student_files: list[str],
        base_files: list[str],
        directory_mode: bool = True,
        comment: str = "",
    ) -> MossExecutionResult:
        self.calls += 1
        if self.fail_once and self.calls == 1:
            raise MossIntegrationError("Simulated transient MOSS network error")
        return MossExecutionResult(
            report_url="http://moss.stanford.edu/results/999000111",
            command_args=["perl", "moss", "-l", language],
            stdout="http://moss.stanford.edu/results/999000111\n",
            stderr="",
            attempts=1,
        )


def test_full_e2e_workflow_and_teacher_decision(api_client, db_session, tmp_storage) -> None:
    # 1. Create exam & upload paper
    ex = api_client.post(
        "/api/v1/examinations",
        json={"title": "CS101 Final Lab", "supported_languages": ["python"]},
    ).json()
    paper_res = api_client.post(
        f"/api/v1/examinations/{ex['id']}/paper",
        files=[("file", ("exam.docx", _build_exam_paper_docx(), "application/octet-stream"))],
    )
    assert paper_res.status_code == 201
    questions = paper_res.json()["questions"]
    assert len(questions) == 2

    # 2. Confirm questions & add base code
    conf = api_client.put(
        f"/api/v1/examinations/{ex['id']}/questions/confirm",
        json={"activate_exam": True, "questions": questions},
    )
    assert conf.status_code == 200
    api_client.post(
        f"/api/v1/examinations/{ex['id']}/base-files",
        files=[("file", ("starter.py", b"# starter template\n", "text/plain"))],
    )

    # 3. Register 3 students and upload v1 + v2 (same-student versions should not self-flag)
    students = api_client.post(
        f"/api/v1/examinations/{ex['id']}/participants",
        json={
            "participants": [
                {"student_identifier": "CS-01", "full_name": "Alice"},
                {"student_identifier": "CS-02", "full_name": "Bob"},
                {"student_identifier": "CS-03", "full_name": "Charlie"},
            ]
        },
    ).json()

    # Alice v1 then v2
    api_client.post(
        f"/api/v1/examinations/{ex['id']}/submissions",
        data={"student_id": students[0]["id"]},
        files=[("files", ("Q1.py", b"def sum_list(nums):\n    return sum(nums)\n", "text/plain"))],
    )
    api_client.post(
        f"/api/v1/examinations/{ex['id']}/submissions",
        data={"student_id": students[0]["id"]},
        files=[
            ("files", ("Q1.py", b"def sum_list(nums):\n    return sum(nums)\n", "text/plain")),
            ("files", ("Q2.py", b"def is_palindrome(s):\n    return s == s[::-1]\n", "text/plain")),
        ],
    )
    # Bob (similar Q1)
    api_client.post(
        f"/api/v1/examinations/{ex['id']}/submissions",
        data={"student_id": students[1]["id"]},
        files=[
            ("files", ("Q1.py", b"def sum_list(items):\n    return sum(items)\n", "text/plain")),
            ("files", ("Q2.py", b"def is_palindrome(w):\n    return w == ''.join(reversed(w))\n", "text/plain")),
        ],
    )
    # Charlie (different)
    api_client.post(
        f"/api/v1/examinations/{ex['id']}/submissions",
        data={"student_id": students[2]["id"]},
        files=[("files", ("Q1.py", b"acc = 0\nfor v in [1,2,3]: acc += v\nprint(acc)\n", "text/plain"))],
    )

    # 4. Run orchestrator using dynamic aliases discovered from staged run
    # Build transport using actual aliases produced for Alice & Bob
    from app.core.security import generate_opaque_student_alias

    alias_a = generate_opaque_student_alias(students[0]["id"], 1)
    alias_b = generate_opaque_student_alias(students[1]["id"], 2)

    def dynamic_handler(request: httpx.Request) -> httpx.Response:
        resp = _fake_moss_http_transport().handle_request(request)
        text = resp.text.replace("stu_001", alias_a).replace("stu_002", alias_b)
        return httpx.Response(200, text=text)

    http_cli = httpx.Client(transport=httpx.MockTransport(dynamic_handler))
    orch = DetectionOrchestrator(
        db_session,
        tmp_storage,
        moss_client=_TestMossClient(),
        http_client=http_cli,
    )
    job = orch.close_exam_and_run_detection(exam_id=ex["id"])
    assert job.status == JobStatus.SUCCEEDED

    # Idempotent re-call without force returns same job without duplicate runs
    job_again = orch.run_detection_for_exam(exam_id=ex["id"])
    assert job_again.id == job.id

    # 5. Verify overall, question-wise, archived report, and evidence endpoints
    overall = api_client.get(f"/api/v1/examinations/{ex['id']}/detection/results/overall").json()
    assert len(overall) == 1
    assert overall[0]["is_system_derived_aggregate"] is True
    assert overall[0]["overall_similarity_pct"] == 89.0

    qres = api_client.get(f"/api/v1/examinations/{ex['id']}/detection/results/questions").json()
    assert len(qres) >= 1

    ev = api_client.get(
        f"/api/v1/examinations/{ex['id']}/detection/comparisons/{overall[0]['id']}"
    ).json()
    assert len(ev["evidence_blocks"]) >= 1
    assert ev["review"]["status"] == ReviewStatus.PENDING.value

    report = api_client.get(f"/api/v1/examinations/{ex['id']}/detection/report")
    assert report.status_code == 200
    rep_body = report.json()
    assert len(rep_body["student_summaries"]) == 3
    assert rep_body["student_summaries"][0]["highest_similarity_pct"] >= 88.0
    assert len(rep_body["pair_comparisons"][0]["reasoning"]) >= 1

    # Verify downloadable teacher record reports in PDF, DOCX, and HTML
    pdf_dl = api_client.get(f"/api/v1/examinations/{ex['id']}/detection/report/download?format=pdf")
    assert pdf_dl.status_code == 200
    assert pdf_dl.content.startswith(b"%PDF")

    docx_dl = api_client.get(f"/api/v1/examinations/{ex['id']}/detection/report/download?format=docx")
    assert docx_dl.status_code == 200
    assert docx_dl.content.startswith(b"PK")

    html_dl = api_client.get(f"/api/v1/examinations/{ex['id']}/detection/report/download?format=html")
    assert html_dl.status_code == 200
    assert "Evidence &amp; Reasoning" in html_dl.text

    runs = api_client.get(f"/api/v1/examinations/{ex['id']}/detection/moss-runs").json()
    archived = api_client.get(
        f"/api/v1/examinations/{ex['id']}/detection/moss-runs/{runs[0]['id']}/archived-report"
    )
    assert archived.status_code == 200
    assert alias_a in archived.text

    # 6. Teacher records final decision & audit trail is preserved
    dec = api_client.post(
        f"/api/v1/examinations/{ex['id']}/reviews/{overall[0]['id']}/decision",
        json={
            "reviewer_id": "dr_sara",
            "final_decision": "NEEDS_VIVA_FOLLOWUP",
            "teacher_notes": "Line 1-5 nearly identical; schedule viva.",
        },
    )
    assert dec.status_code == 200
    assert dec.json()["status"] == "DECISION_RECORDED"

    hist = api_client.get(
        f"/api/v1/examinations/{ex['id']}/reviews/{overall[0]['id']}/history"
    ).json()
    assert len(hist) == 2
    assert hist[-1]["decision"] == "NEEDS_VIVA_FOLLOWUP"

    # 7. Verify interrupted job recovery
    job.status = JobStatus.RUNNING
    db_session.commit()
    recovered = PersistentJobManager(db_session, tmp_storage).recover_interrupted_jobs()
    assert recovered == 1
    db_session.refresh(job)
    assert job.status == JobStatus.FAILED

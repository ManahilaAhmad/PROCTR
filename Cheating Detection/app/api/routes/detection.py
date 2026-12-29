"""Detection pipeline, MOSS run history, overall/question-wise results, and evidence routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.api.deps import get_db_session, get_storage
from app.api.schemas.detection import (
    DetectionTriggerRequest,
    MossRunResponse,
    OverallPairComparisonResponse,
    ProcessingJobResponse,
    QuestionWiseComparisonResponse,
)
from app.core.exceptions import NotFoundError
from app.core.security import sanitize_filename
from app.database.models.submission import Student
from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository
from app.detection.latest_run import latest_run
from app.detection.orchestrator import DetectionOrchestrator
from app.evidence.evidence_manager import EvidenceManager
from app.evidence.report_exporter import build_teacher_report_data, export_teacher_report
from app.jobs.queue import PersistentJobManager
from app.storage.interfaces import StorageBackend

router = APIRouter(prefix="/api/v1/examinations/{exam_id}/detection", tags=["Detection"])


@router.post("/run", response_model=ProcessingJobResponse)
def trigger_detection(
    exam_id: str,
    payload: DetectionTriggerRequest | None = None,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> ProcessingJobResponse:
    orchestrator = DetectionOrchestrator(db, storage)
    job = orchestrator.run_detection_for_exam(
        exam_id=exam_id,
        force_new_run=payload.force_new_run if payload else False,
    )
    return ProcessingJobResponse.model_validate(job)


@router.get("/status")
def get_detection_status(exam_id: str, db: Session = Depends(get_db_session)) -> dict:
    exam = ExamRepository(db).get_exam(exam_id)
    det_repo = DetectionRepository(db)
    jobs = det_repo.list_jobs(exam_id)
    runs = det_repo.list_moss_runs(exam_id)
    errors = det_repo.list_errors(exam_id)
    pairs = det_repo.list_pair_comparisons(exam_id)
    latest = latest_run(db, exam_id)
    return {
        "exam_id": exam.id,
        "exam_status": exam.status.value,
        "jobs_count": len(jobs),
        "latest_job": ProcessingJobResponse.model_validate(jobs[0]).model_dump() if jobs else None,
        "moss_runs_count": len(runs),
        "comparisons_count": len(pairs),
        # Pairs produced by the latest completed run; the rest are kept as history.
        "current_comparisons_count": len(latest.pair_ids),
        "latest_completed_job_id": latest.job.id if latest.job else None,
        "errors_count": len(errors),
        "recent_errors": [
            {"stage": e.stage, "error_code": e.error_code, "message": e.message}
            for e in errors[:10]
        ],
    }


@router.get("/jobs", response_model=list[ProcessingJobResponse])
def list_jobs(exam_id: str, db: Session = Depends(get_db_session)) -> list[ProcessingJobResponse]:
    ExamRepository(db).get_exam(exam_id)
    return [
        ProcessingJobResponse.model_validate(j)
        for j in DetectionRepository(db).list_jobs(exam_id)
    ]


@router.post("/jobs/{job_id}/retry", response_model=ProcessingJobResponse)
def retry_failed_job(
    exam_id: str,
    job_id: str,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> ProcessingJobResponse:
    mgr = PersistentJobManager(db, storage)
    job = mgr.retry_job(exam_id, job_id)
    return ProcessingJobResponse.model_validate(job)


@router.get("/moss-runs", response_model=list[MossRunResponse])
def list_moss_runs(exam_id: str, db: Session = Depends(get_db_session)) -> list[MossRunResponse]:
    ExamRepository(db).get_exam(exam_id)
    return [
        MossRunResponse.model_validate(r)
        for r in DetectionRepository(db).list_moss_runs(exam_id)
    ]


@router.get("/moss-runs/{moss_run_id}/archived-report")
def get_archived_moss_report(
    exam_id: str,
    moss_run_id: str,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> Response:
    ExamRepository(db).get_exam(exam_id)
    runs = {r.id: r for r in DetectionRepository(db).list_moss_runs(exam_id)}
    run = runs.get(moss_run_id)
    if not run or not run.archived_index_key:
        raise NotFoundError(f"Archived MOSS report not available for run '{moss_run_id}'")
    html_bytes = storage.read_bytes(run.archived_index_key)
    return Response(content=html_bytes, media_type="text/html")


@router.get("/results/overall", response_model=list[OverallPairComparisonResponse])
def get_overall_results(
    exam_id: str, db: Session = Depends(get_db_session)
) -> list[OverallPairComparisonResponse]:
    ExamRepository(db).get_exam(exam_id)
    pairs = DetectionRepository(db).list_pair_comparisons(exam_id)
    latest = latest_run(db, exam_id)
    out: list[OverallPairComparisonResponse] = []
    for p in pairs:
        sa = db.get(Student, p.student_a_id)
        sb = db.get(Student, p.student_b_id)
        out.append(
            OverallPairComparisonResponse(
                id=p.id,
                exam_id=p.exam_id,
                student_a_id=p.student_a_id,
                student_a_identifier=sa.student_identifier if sa else "",
                student_a_name=sa.full_name if sa else "",
                student_b_id=p.student_b_id,
                student_b_identifier=sb.student_identifier if sb else "",
                student_b_name=sb.full_name if sb else "",
                overall_similarity_pct=p.overall_similarity_pct,
                is_system_derived_aggregate=p.is_system_derived_aggregate,
                aggregate_method=p.aggregate_method,
                aggregate_status=p.aggregate_status,
                max_reported_moss_pct=p.max_reported_moss_pct,
                exam_wide_pct_a=p.exam_wide_pct_a,
                exam_wide_pct_b=p.exam_wide_pct_b,
                total_matched_lines=p.total_matched_lines,
                matched_questions_count=p.matched_questions_count,
                summary_notes=p.summary_notes,
                review_status=p.review.status.value if p.review else None,
                final_decision=p.review.final_decision if p.review else None,
                is_current=latest.is_current_pair(p.id),
            )
        )
    return out


@router.get("/results/questions", response_model=list[QuestionWiseComparisonResponse])
def get_all_question_wise_results(
    exam_id: str, db: Session = Depends(get_db_session)
) -> list[QuestionWiseComparisonResponse]:
    return get_question_wise_results_for_question(
        exam_id=exam_id, question_id=None, db=db
    )


@router.get(
    "/results/questions/{question_id}",
    response_model=list[QuestionWiseComparisonResponse],
)
def get_question_wise_results_for_question(
    exam_id: str,
    question_id: str | None,
    db: Session = Depends(get_db_session),
) -> list[QuestionWiseComparisonResponse]:
    exam_repo = ExamRepository(db)
    exam_repo.get_exam(exam_id)
    if question_id is not None:
        exam_repo.get_question(exam_id, question_id)
    questions = {q.id: q for q in exam_repo.list_questions(exam_id)}
    items = DetectionRepository(db).list_question_comparisons(exam_id, question_id=question_id)
    latest = latest_run(db, exam_id)

    out: list[QuestionWiseComparisonResponse] = []
    for qc in items:
        sa = db.get(Student, qc.student_a_id)
        sb = db.get(Student, qc.student_b_id)
        q = questions.get(qc.question_id)
        out.append(
            QuestionWiseComparisonResponse(
                id=qc.id,
                exam_id=qc.exam_id,
                question_id=qc.question_id,
                question_number=q.question_number if q else None,
                question_title=q.title if q else None,
                pair_comparison_id=qc.pair_comparison_id,
                student_a_id=qc.student_a_id,
                student_a_name=sa.full_name if sa else "",
                student_b_id=qc.student_b_id,
                student_b_name=sb.full_name if sb else "",
                student_a_pct=qc.student_a_pct,
                student_b_pct=qc.student_b_pct,
                lines_matched=qc.lines_matched,
                moss_report_url=qc.moss_report_url,
                is_current=latest.is_current_run(qc.moss_run_id),
            )
        )
    return out


@router.get("/comparisons/{pair_id}")
def get_pair_comparison_evidence(
    exam_id: str, pair_id: str, db: Session = Depends(get_db_session)
) -> dict:
    ExamRepository(db).get_exam(exam_id)
    return EvidenceManager(db).get_pair_evidence_detail(exam_id, pair_id)


@router.get("/report")
def get_final_cheating_report(
    exam_id: str, db: Session = Depends(get_db_session)
) -> dict:
    """Build a teacher-ready final similarity report with factual reasoning."""
    return build_teacher_report_data(db, exam_id)


@router.get("/report/download")
def download_final_cheating_report(
    exam_id: str,
    format: str = Query(default="pdf", pattern="^(pdf|docx|html)$"),
    db: Session = Depends(get_db_session),
) -> Response:
    """Download the teacher similarity report & reasoning as PDF, DOCX, or HTML."""
    exam = ExamRepository(db).get_exam(exam_id)
    content, media_type, ext = export_teacher_report(db, exam_id=exam_id, fmt=format)
    safe_title = sanitize_filename(exam.title, fallback="exam_report")
    filename = f"{safe_title}_MOSS_Report.{ext}"
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )

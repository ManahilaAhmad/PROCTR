"""Examination, paper upload, question verification, base-code, and exam-close endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_db_session, get_storage
from app.api.schemas.detection import ProcessingJobResponse
from app.api.schemas.examinations import (
    BaseFileResponse,
    ConfirmQuestionsRequest,
    ExamCreateRequest,
    ExamDetailResponse,
    ExamPaperResponse,
    ExamSummaryResponse,
    ExamUpdateRequest,
    PaperExtractionResponse,
    QuestionResponse,
)
from app.core.config import get_settings
from app.core.exceptions import ValidationError
from app.core.security import validate_upload_size
from app.database.models.enums import ExamStatus, JobStatus
from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository
from app.detection.orchestrator import DetectionOrchestrator
from app.examination.question_manager import QuestionManager
from app.storage.interfaces import StorageBackend

router = APIRouter(prefix="/api/v1/examinations", tags=["Examinations"])


def _build_exam_summary(db: Session, exam) -> ExamSummaryResponse:
    exam_repo = ExamRepository(db)
    sub_repo = SubmissionRepository(db)
    det_repo = DetectionRepository(db)
    questions = exam_repo.list_questions(exam.id)
    participants = sub_repo.list_participants(exam.id)
    submissions = sub_repo.list_submissions(exam.id)
    failed_jobs = [j for j in det_repo.list_jobs(exam.id) if j.status == JobStatus.FAILED]
    return ExamSummaryResponse(
        id=exam.id,
        proctr_exam_id=exam.proctr_exam_id,
        title=exam.title,
        description=exam.description,
        supported_languages=exam.supported_languages or [],
        status=exam.status.value,
        closing_date=exam.closing_date,
        closed_at=exam.closed_at,
        created_at=exam.created_at,
        question_count=len(questions),
        participant_count=len(participants),
        submission_count=len(submissions),
        failed_jobs_count=len(failed_jobs),
    )


@router.post("", response_model=ExamSummaryResponse, status_code=201)
def create_examination(
    payload: ExamCreateRequest,
    db: Session = Depends(get_db_session),
) -> ExamSummaryResponse:
    repo = ExamRepository(db)
    exam = repo.create_exam(
        title=payload.title,
        description=payload.description,
        supported_languages=payload.supported_languages,
        proctr_exam_id=payload.proctr_exam_id,
        closing_date=payload.closing_date,
    )
    db.commit()
    return _build_exam_summary(db, exam)


@router.get("", response_model=list[ExamSummaryResponse])
def list_examinations(db: Session = Depends(get_db_session)) -> list[ExamSummaryResponse]:
    repo = ExamRepository(db)
    return [_build_exam_summary(db, e) for e in repo.list_exams()]


@router.get("/{exam_id}", response_model=ExamDetailResponse)
def get_examination(exam_id: str, db: Session = Depends(get_db_session)) -> ExamDetailResponse:
    repo = ExamRepository(db)
    exam = repo.get_exam(exam_id)
    summary = _build_exam_summary(db, exam)
    return ExamDetailResponse(
        **summary.model_dump(),
        questions=[QuestionResponse.model_validate(q) for q in exam.questions],
        papers=[ExamPaperResponse.model_validate(p) for p in exam.papers],
    )


@router.patch("/{exam_id}", response_model=ExamSummaryResponse)
def update_examination(
    exam_id: str,
    payload: ExamUpdateRequest,
    db: Session = Depends(get_db_session),
) -> ExamSummaryResponse:
    repo = ExamRepository(db)
    exam = repo.get_exam(exam_id)
    if payload.title is not None:
        exam.title = payload.title
    if payload.description is not None:
        exam.description = payload.description
    if payload.supported_languages is not None:
        exam.supported_languages = payload.supported_languages
    if payload.closing_date is not None:
        exam.closing_date = payload.closing_date
    if payload.status is not None:
        try:
            exam.status = ExamStatus(payload.status)
        except ValueError as exc:
            raise ValidationError(f"Invalid exam status '{payload.status}'") from exc
    db.commit()
    return _build_exam_summary(db, exam)


@router.post("/{exam_id}/paper", response_model=PaperExtractionResponse, status_code=201)
async def upload_exam_paper(
    exam_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> PaperExtractionResponse:
    data = await file.read()
    validate_upload_size(
        len(data), get_settings().max_upload_file_bytes, file.filename or "paper"
    )
    mgr = QuestionManager(db, storage)
    paper, questions, warnings = mgr.upload_and_extract_paper(
        exam_id=exam_id,
        filename=file.filename or "paper.docx",
        content=data,
        mime_type=file.content_type,
    )
    return PaperExtractionResponse(
        paper=ExamPaperResponse.model_validate(paper),
        questions=[QuestionResponse.model_validate(q) for q in questions],
        warnings=warnings,
    )


@router.get("/{exam_id}/questions", response_model=list[QuestionResponse])
def list_questions(exam_id: str, db: Session = Depends(get_db_session)) -> list[QuestionResponse]:
    repo = ExamRepository(db)
    repo.get_exam(exam_id)
    return [QuestionResponse.model_validate(q) for q in repo.list_questions(exam_id)]


@router.put("/{exam_id}/questions/confirm", response_model=list[QuestionResponse])
def confirm_questions(
    exam_id: str,
    payload: ConfirmQuestionsRequest,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> list[QuestionResponse]:
    mgr = QuestionManager(db, storage)
    saved = mgr.confirm_questions(
        exam_id=exam_id,
        questions_payload=[q.model_dump() for q in payload.questions],
        activate_exam=payload.activate_exam,
    )
    return [QuestionResponse.model_validate(q) for q in saved]


@router.post("/{exam_id}/base-files", response_model=BaseFileResponse, status_code=201)
async def upload_base_file(
    exam_id: str,
    file: UploadFile = File(...),
    question_id: str | None = Form(default=None),
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> BaseFileResponse:
    data = await file.read()
    validate_upload_size(
        len(data), get_settings().max_upload_file_bytes, file.filename or "base_file"
    )
    mgr = QuestionManager(db, storage)
    bf = mgr.add_base_file(
        exam_id=exam_id,
        filename=file.filename or "starter.txt",
        content=data,
        question_id=question_id,
    )
    return BaseFileResponse.model_validate(bf)


@router.post("/{exam_id}/close", response_model=ProcessingJobResponse)
def close_examination_and_detect(
    exam_id: str,
    force_new_run: bool = False,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> ProcessingJobResponse:
    """Close exam and automatically initiate MOSS question-wise + exam-wide detection."""
    orchestrator = DetectionOrchestrator(db, storage)
    job = orchestrator.close_exam_and_run_detection(
        exam_id=exam_id, force_new_run=force_new_run
    )
    return ProcessingJobResponse.model_validate(job)

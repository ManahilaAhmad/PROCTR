"""PROCTR integration endpoints using external proctr_* identifiers."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import validate_upload_size
from app.database.models.exam import QuestionBaseFile
from app.examination.question_manager import QuestionManager
from app.jobs.background import launch_detection_job

from app.api.deps import get_background_session_factory, get_db_session, get_storage
from app.api.schemas.detection import DetectionStartResponse, ProcessingJobResponse
from app.api.schemas.submissions import SubmissionUploadResponse, SubmissionVersionResponse
from app.core.exceptions import NotFoundError
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository
from app.detection.orchestrator import DetectionOrchestrator
from app.integration.proctr_contracts import (
    ProctrSyncExamRequest,
    ProctrSyncExamResponse,
    sync_exam_from_proctr,
)
from app.storage.interfaces import StorageBackend
from app.submissions.upload_handler import IncomingFilePayload, SubmissionUploadHandler

router = APIRouter(prefix="/api/v1/integration/proctr", tags=["PROCTR Integration"])


@router.post("/exams/sync", response_model=ProctrSyncExamResponse)
def proctr_sync_exam(
    payload: ProctrSyncExamRequest, db: Session = Depends(get_db_session)
) -> ProctrSyncExamResponse:
    return sync_exam_from_proctr(db, payload)


@router.post(
    "/exams/{proctr_exam_id}/submissions",
    response_model=SubmissionUploadResponse,
    status_code=201,
)
async def proctr_ingest_submission(
    proctr_exam_id: str,
    proctr_student_id: str = Form(...),
    proctr_submission_id: str = Form(...),
    is_finalized: bool = Form(default=True),
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> SubmissionUploadResponse:
    exam = ExamRepository(db).get_by_proctr_id(proctr_exam_id)
    if not exam:
        raise NotFoundError(f"PROCTR exam '{proctr_exam_id}' is not registered")

    sub_repo = SubmissionRepository(db)
    participants = {
        s.proctr_student_id: s for s in sub_repo.list_participants(exam.id) if s.proctr_student_id
    }
    stu = participants.get(proctr_student_id)
    if not stu:
        raise NotFoundError(
            f"PROCTR student '{proctr_student_id}' is not enrolled in exam '{proctr_exam_id}'"
        )

    payloads = [
        IncomingFilePayload(
            filename=f.filename or "upload",
            content=await f.read(),
            mime_type=f.content_type,
        )
        for f in files
    ]
    version, manifest = SubmissionUploadHandler(db, storage).process_submission_upload(
        exam_id=exam.id,
        student_id=stu.id,
        files=payloads,
        is_finalized=is_finalized,
        proctr_submission_id=proctr_submission_id,
    )
    return SubmissionUploadResponse(
        submission_id=version.submission_id,
        version=SubmissionVersionResponse.model_validate(version),
        manifest_summary=manifest.summary,
        requires_review=manifest.requires_review,
        manifest=manifest.manifest_json,
    )


@router.put("/exams/{proctr_exam_id}/base-files")
async def proctr_replace_base_files(
    proctr_exam_id: str,
    files: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> dict:
    """Replace the exam's starter code. MOSS ignores matches against it (-b), so code every
    student was given does not count as similarity."""
    exam = ExamRepository(db).get_by_proctr_id(proctr_exam_id)
    if not exam:
        raise NotFoundError(f"PROCTR exam '{proctr_exam_id}' is not registered")

    existing = db.scalars(
        select(QuestionBaseFile).where(
            QuestionBaseFile.exam_id == exam.id, QuestionBaseFile.question_id.is_(None)
        )
    ).all()
    for base_file in existing:
        storage.delete(base_file.storage_key)
        db.delete(base_file)
    db.flush()

    manager = QuestionManager(db, storage)
    added = []
    for upload in files:
        content = await upload.read()
        validate_upload_size(len(content), get_settings().max_upload_file_bytes, upload.filename or "starter")
        base_file = manager.add_base_file(exam_id=exam.id, filename=upload.filename or "starter.txt", content=content)
        added.append({"filename": base_file.original_filename, "moss_language": base_file.moss_language})
    db.commit()
    return {"exam_id": exam.id, "removed": len(existing), "base_files": added}


@router.post("/exams/{proctr_exam_id}/detection/start", response_model=DetectionStartResponse)
def proctr_start_detection(
    proctr_exam_id: str,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
    session_factory=Depends(get_background_session_factory),
) -> DetectionStartResponse:
    """Close the exam and start detection in the background; returns at once.

    Follow the job with GET /api/v1/examinations/{exam_id}/detection/jobs. A job that is
    already running, or already succeeded for the same submissions, is returned instead of
    starting a duplicate MOSS run.
    """
    exam = ExamRepository(db).get_by_proctr_id(proctr_exam_id)
    if not exam:
        raise NotFoundError(f"PROCTR exam '{proctr_exam_id}' is not registered")
    job, is_new = DetectionOrchestrator(db, storage).start_detection_job(exam_id=exam.id)
    response = DetectionStartResponse(started=is_new, job=ProcessingJobResponse.model_validate(job))
    if is_new:
        launch_detection_job(session_factory, storage, exam_id=exam.id, job_id=job.id)
    return response


@router.post("/exams/{proctr_exam_id}/close-and-detect", response_model=ProcessingJobResponse)
def proctr_close_and_detect(
    proctr_exam_id: str,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> ProcessingJobResponse:
    exam = ExamRepository(db).get_by_proctr_id(proctr_exam_id)
    if not exam:
        raise NotFoundError(f"PROCTR exam '{proctr_exam_id}' is not registered")
    job = DetectionOrchestrator(db, storage).close_exam_and_run_detection(exam_id=exam.id)
    return ProcessingJobResponse.model_validate(job)

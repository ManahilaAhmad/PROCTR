"""Student participant registration, multi-format submission upload, manifest & mapping routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import get_db_session, get_storage
from app.api.schemas.submissions import (
    QuestionMappingResponse,
    RegisterParticipantsRequest,
    ResolveMappingRequest,
    StudentResponse,
    SubmissionResponse,
    SubmissionUploadResponse,
    SubmissionVersionResponse,
)
from app.core.exceptions import NotFoundError
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository
from app.storage.interfaces import StorageBackend
from app.submissions.upload_handler import IncomingFilePayload, SubmissionUploadHandler

router = APIRouter(prefix="/api/v1/examinations/{exam_id}", tags=["Submissions"])


@router.post("/participants", response_model=list[StudentResponse], status_code=201)
def register_participants(
    exam_id: str,
    payload: RegisterParticipantsRequest,
    db: Session = Depends(get_db_session),
) -> list[StudentResponse]:
    exam_repo = ExamRepository(db)
    sub_repo = SubmissionRepository(db)
    exam_repo.get_exam(exam_id)

    for item in payload.participants:
        stu = sub_repo.get_or_create_student(
            student_identifier=item.student_identifier,
            full_name=item.full_name,
            email=item.email,
            proctr_student_id=item.proctr_student_id,
        )
        sub_repo.ensure_participant(exam_id, stu.id)

    db.commit()
    return [StudentResponse.model_validate(s) for s in sub_repo.list_participants(exam_id)]


@router.get("/participants", response_model=list[StudentResponse])
def list_participants(
    exam_id: str, db: Session = Depends(get_db_session)
) -> list[StudentResponse]:
    ExamRepository(db).get_exam(exam_id)
    sub_repo = SubmissionRepository(db)
    return [StudentResponse.model_validate(s) for s in sub_repo.list_participants(exam_id)]


@router.post("/submissions", response_model=SubmissionUploadResponse, status_code=201)
async def upload_submission(
    exam_id: str,
    student_id: str = Form(...),
    is_finalized: bool = Form(default=True),
    proctr_submission_id: str | None = Form(default=None),
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> SubmissionUploadResponse:
    payloads: list[IncomingFilePayload] = []
    for f in files:
        content = await f.read()
        payloads.append(
            IncomingFilePayload(
                filename=f.filename or "upload",
                content=content,
                mime_type=f.content_type,
            )
        )

    handler = SubmissionUploadHandler(db, storage)
    version, manifest = handler.process_submission_upload(
        exam_id=exam_id,
        student_id=student_id,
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


@router.get("/submissions", response_model=list[SubmissionResponse])
def list_submissions(
    exam_id: str, db: Session = Depends(get_db_session)
) -> list[SubmissionResponse]:
    ExamRepository(db).get_exam(exam_id)
    sub_repo = SubmissionRepository(db)
    return [SubmissionResponse.model_validate(s) for s in sub_repo.list_submissions(exam_id)]


@router.get("/submissions/{submission_id}", response_model=SubmissionResponse)
def get_submission(
    exam_id: str, submission_id: str, db: Session = Depends(get_db_session)
) -> SubmissionResponse:
    sub_repo = SubmissionRepository(db)
    return SubmissionResponse.model_validate(sub_repo.get_submission(exam_id, submission_id))


@router.get("/submissions/{submission_id}/versions/{version_id}/manifest")
def get_submission_manifest(
    exam_id: str,
    submission_id: str,
    version_id: str,
    db: Session = Depends(get_db_session),
) -> dict:
    sub_repo = SubmissionRepository(db)
    sub_repo.get_submission(exam_id, submission_id)
    manifest = sub_repo.get_manifest(exam_id, version_id)
    if not manifest:
        raise NotFoundError(f"Manifest not found for version '{version_id}'")
    return manifest.manifest_json


@router.get(
    "/submissions/{submission_id}/versions/{version_id}/mappings",
    response_model=list[QuestionMappingResponse],
)
def get_version_mappings(
    exam_id: str,
    submission_id: str,
    version_id: str,
    db: Session = Depends(get_db_session),
) -> list[QuestionMappingResponse]:
    sub_repo = SubmissionRepository(db)
    sub_repo.get_submission(exam_id, submission_id)
    return [
        QuestionMappingResponse.model_validate(m)
        for m in sub_repo.list_version_mappings(version_id)
    ]


@router.patch("/mappings/{mapping_id}", response_model=QuestionMappingResponse)
def resolve_mapping(
    exam_id: str,
    mapping_id: str,
    payload: ResolveMappingRequest,
    db: Session = Depends(get_db_session),
    storage: StorageBackend = Depends(get_storage),
) -> QuestionMappingResponse:
    handler = SubmissionUploadHandler(db, storage)
    qmap = handler.resolve_question_mapping(
        exam_id=exam_id,
        mapping_id=mapping_id,
        question_id=payload.question_id,
        teacher_note=payload.teacher_note,
        resolved_by=payload.resolved_by,
    )
    return QuestionMappingResponse.model_validate(qmap)

"""Explicit integration contracts for future PROCTR Node.js/Express communication."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database.models.enums import ExamStatus, QuestionVerificationStatus
from app.database.models.exam import Examination, Question
from app.database.repositories.exam_repo import ARCHIVED_FLAG, ExamRepository, is_question_archived
from app.database.repositories.submission_repo import SubmissionRepository


class ProctrQuestionSyncItem(BaseModel):
    proctr_question_id: str
    question_number: str
    title: str
    prompt_text: str = ""
    order_index: int = 1
    is_programming: bool = True
    expected_language: str | None = None


class ProctrParticipantSyncItem(BaseModel):
    proctr_student_id: str
    student_identifier: str
    full_name: str
    email: str | None = None


class ProctrSyncExamRequest(BaseModel):
    proctr_exam_id: str
    title: str
    description: str | None = None
    supported_languages: list[str] = Field(default_factory=list)
    closing_date: datetime | None = None
    questions: list[ProctrQuestionSyncItem] = Field(default_factory=list)
    participants: list[ProctrParticipantSyncItem] = Field(default_factory=list)


class ProctrSyncExamResponse(BaseModel):
    exam_id: str
    proctr_exam_id: str
    question_id_map: dict[str, str]
    student_id_map: dict[str, str]
    status: str


def sync_exam_from_proctr(db: Session, payload: ProctrSyncExamRequest) -> ProctrSyncExamResponse:
    """Idempotently register or update an exam, its questions, and participants from PROCTR."""
    exam_repo = ExamRepository(db)
    sub_repo = SubmissionRepository(db)

    exam: Examination | None = exam_repo.get_by_proctr_id(payload.proctr_exam_id)
    if not exam:
        exam = exam_repo.create_exam(
            title=payload.title,
            description=payload.description,
            supported_languages=payload.supported_languages,
            proctr_exam_id=payload.proctr_exam_id,
            closing_date=payload.closing_date,
        )
    else:
        exam.title = payload.title
        exam.description = payload.description
        exam.supported_languages = payload.supported_languages
        exam.closing_date = payload.closing_date

    existing_q_by_ext = {
        q.proctr_question_id: q
        for q in exam_repo.list_questions(exam.id)
        if q.proctr_question_id
    }
    wanted_ids = {qitem.proctr_question_id for qitem in payload.questions}
    wanted_numbers = {qitem.proctr_question_id: qitem.question_number for qitem in payload.questions}

    # Questions PROCTR no longer has are archived, not deleted: past comparisons and evidence
    # still point at them, but new uploads and question-wise runs ignore them.
    to_archive = [
        q for ext_id, q in existing_q_by_ext.items()
        if ext_id not in wanted_ids and not is_question_archived(q)
    ]
    # (exam_id, question_number) is unique. PROCTR renumbers after a deletion (Q2 -> Q1) and
    # questions can be reordered, so first move every changing number out of the way.
    renumbered = [
        q for ext_id, q in existing_q_by_ext.items()
        if ext_id in wanted_ids and q.question_number != wanted_numbers[ext_id]
    ]
    original_numbers = {q.id: q.question_number for q in to_archive}
    for q in to_archive + renumbered:
        q.question_number = f"~moving~{q.id}"
    if to_archive or renumbered:
        db.flush()
    archived_at = datetime.now(timezone.utc).isoformat()
    for q in to_archive:
        metadata = dict(q.location_metadata or {})
        original_number = original_numbers[q.id]
        metadata.update({ARCHIVED_FLAG: True, "archived_question_number": original_number, "archived_at": archived_at})
        q.location_metadata = metadata  # reassign: plain JSON columns don't track in-place changes
        q.question_number = f"{original_number} (removed {q.id[-6:]})"

    q_map: dict[str, str] = {}
    for qitem in payload.questions:
        if qitem.proctr_question_id in existing_q_by_ext:
            q = existing_q_by_ext[qitem.proctr_question_id]
            if is_question_archived(q):  # question came back in PROCTR: make it current again
                metadata = {k: v for k, v in (q.location_metadata or {}).items()
                            if k not in {ARCHIVED_FLAG, "archived_question_number", "archived_at"}}
                q.location_metadata = metadata
            q.question_number = qitem.question_number
            q.title = qitem.title
            q.prompt_text = qitem.prompt_text
            q.order_index = qitem.order_index
            q.is_programming = qitem.is_programming
            q.expected_language = qitem.expected_language
            q.verification_status = QuestionVerificationStatus.CONFIRMED
        else:
            q = Question(
                exam_id=exam.id,
                proctr_question_id=qitem.proctr_question_id,
                question_number=qitem.question_number,
                title=qitem.title,
                prompt_text=qitem.prompt_text,
                order_index=qitem.order_index,
                is_programming=qitem.is_programming,
                expected_language=qitem.expected_language,
                extraction_confidence="HIGH",
                verification_status=QuestionVerificationStatus.CONFIRMED,
            )
            exam_repo.add_question(q)
        q_map[qitem.proctr_question_id] = q.id

    if payload.questions and exam.status == ExamStatus.DRAFT:
        exam.status = ExamStatus.ACTIVE

    s_map: dict[str, str] = {}
    for pitem in payload.participants:
        stu = sub_repo.get_or_create_student(
            student_identifier=pitem.student_identifier,
            full_name=pitem.full_name,
            email=pitem.email,
            proctr_student_id=pitem.proctr_student_id,
        )
        sub_repo.ensure_participant(exam.id, stu.id)
        s_map[pitem.proctr_student_id] = stu.id

    db.commit()
    return ProctrSyncExamResponse(
        exam_id=exam.id,
        proctr_exam_id=payload.proctr_exam_id,
        question_id_map=q_map,
        student_id_map=s_map,
        status=exam.status.value,
    )

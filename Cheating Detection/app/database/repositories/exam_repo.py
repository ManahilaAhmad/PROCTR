"""Repository for examinations, papers, questions, and base files."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import NotFoundError
from app.database.models.enums import ExamStatus, QuestionVerificationStatus
from app.database.models.exam import (
    Examination,
    ExaminationPaper,
    Question,
    QuestionBaseFile,
)


ARCHIVED_FLAG = "proctr_archived"


def is_question_archived(question: Question) -> bool:
    """True for a question removed in PROCTR. The flag lives in location_metadata (JSON), so
    archiving needs no schema change and keeps the row for past results."""
    return bool((question.location_metadata or {}).get(ARCHIVED_FLAG))


class ExamRepository:
    """Data-access operations for examinations and questions."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def create_exam(
        self,
        *,
        title: str,
        description: str | None = None,
        supported_languages: list[str] | None = None,
        proctr_exam_id: str | None = None,
        closing_date=None,
    ) -> Examination:
        exam = Examination(
            title=title,
            description=description,
            supported_languages=supported_languages or [],
            proctr_exam_id=proctr_exam_id,
            closing_date=closing_date,
            status=ExamStatus.DRAFT,
        )
        self.db.add(exam)
        self.db.flush()
        return exam

    def get_exam(self, exam_id: str) -> Examination:
        stmt = (
            select(Examination)
            .where(Examination.id == exam_id)
            .options(selectinload(Examination.questions), selectinload(Examination.papers))
        )
        exam = self.db.scalar(stmt)
        if not exam:
            raise NotFoundError(f"Examination '{exam_id}' not found")
        return exam

    def get_by_proctr_id(self, proctr_exam_id: str) -> Examination | None:
        stmt = select(Examination).where(Examination.proctr_exam_id == proctr_exam_id)
        return self.db.scalar(stmt)

    def list_exams(self) -> list[Examination]:
        stmt = select(Examination).order_by(Examination.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def add_paper(self, paper: ExaminationPaper) -> ExaminationPaper:
        self.db.add(paper)
        self.db.flush()
        return paper

    def list_questions(self, exam_id: str, *, include_archived: bool = True) -> list[Question]:
        """All questions of the exam. include_archived=False leaves out questions removed in PROCTR
        (kept only so past comparisons and evidence still show them)."""
        stmt = (
            select(Question)
            .where(Question.exam_id == exam_id)
            .order_by(Question.order_index, Question.created_at)
        )
        questions = list(self.db.scalars(stmt).all())
        if include_archived:
            return questions
        return [q for q in questions if not is_question_archived(q)]

    def get_question(self, exam_id: str, question_id: str) -> Question:
        stmt = select(Question).where(
            Question.id == question_id, Question.exam_id == exam_id
        )
        question = self.db.scalar(stmt)
        if not question:
            raise NotFoundError(
                f"Question '{question_id}' not found in examination '{exam_id}'"
            )
        return question

    def add_question(self, question: Question) -> Question:
        self.db.add(question)
        self.db.flush()
        return question

    def replace_draft_questions(
        self, exam_id: str, new_questions: list[Question]
    ) -> list[Question]:
        existing = self.list_questions(exam_id)
        for q in existing:
            if q.verification_status == QuestionVerificationStatus.DRAFT_EXTRACTED:
                self.db.delete(q)
        self.db.flush()
        for q in new_questions:
            self.db.add(q)
        self.db.flush()
        return self.list_questions(exam_id)

    def add_base_file(self, base_file: QuestionBaseFile) -> QuestionBaseFile:
        self.db.add(base_file)
        self.db.flush()
        return base_file

    def list_base_files(
        self, exam_id: str, question_id: str | None = None
    ) -> list[QuestionBaseFile]:
        stmt = select(QuestionBaseFile).where(QuestionBaseFile.exam_id == exam_id)
        if question_id is not None:
            stmt = stmt.where(
                (QuestionBaseFile.question_id == question_id)
                | (QuestionBaseFile.question_id.is_(None))
            )
        return list(self.db.scalars(stmt).all())

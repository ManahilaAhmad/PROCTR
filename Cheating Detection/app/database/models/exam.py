"""Examination, examination paper, question, and starter/base file ORM models."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.security import generate_internal_id
from app.database.models.enums import ExamStatus, QuestionVerificationStatus
from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Examination(Base):
    """Represents a single isolated programming examination."""

    __tablename__ = "examinations"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("exam")
    )
    proctr_exam_id: Mapped[str | None] = mapped_column(String(128), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    supported_languages: Mapped[list[str]] = mapped_column(JSON, default=list)
    status: Mapped[ExamStatus] = mapped_column(
        Enum(ExamStatus), default=ExamStatus.DRAFT, nullable=False
    )
    closing_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    papers: Mapped[list[ExaminationPaper]] = relationship(
        back_populates="examination", cascade="all, delete-orphan"
    )
    questions: Mapped[list[Question]] = relationship(
        back_populates="examination",
        cascade="all, delete-orphan",
        order_by="Question.order_index",
    )
    base_files: Mapped[list[QuestionBaseFile]] = relationship(
        back_populates="examination", cascade="all, delete-orphan"
    )


class ExaminationPaper(Base):
    """Original uploaded examination paper (.docx / .pdf) and extraction status."""

    __tablename__ = "examination_papers"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("paper")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    mime_type: Mapped[str | None] = mapped_column(String(128))
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    extraction_status: Mapped[str] = mapped_column(String(64), default="PENDING")
    extraction_summary: Mapped[dict] = mapped_column(JSON, default=dict)
    extraction_errors: Mapped[list] = mapped_column(JSON, default=list)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    examination: Mapped[Examination] = relationship(back_populates="papers")
    questions: Mapped[list[Question]] = relationship(back_populates="paper")


class Question(Base):
    """Individual exam question or nested subquestion extracted or added manually."""

    __tablename__ = "questions"
    __table_args__ = (
        UniqueConstraint("exam_id", "question_number", name="uq_exam_question_number"),
    )

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("q")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    paper_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("examination_papers.id", ondelete="SET NULL")
    )
    parent_question_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("questions.id", ondelete="SET NULL")
    )
    proctr_question_id: Mapped[str | None] = mapped_column(String(128), index=True)
    question_number: Mapped[str] = mapped_column(String(64), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    prompt_text: Mapped[str] = mapped_column(Text, default="")
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_programming: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    expected_language: Mapped[str | None] = mapped_column(String(64))
    page_reference: Mapped[str | None] = mapped_column(String(64))
    location_metadata: Mapped[dict] = mapped_column(JSON, default=dict)
    extraction_confidence: Mapped[str] = mapped_column(String(32), default="HIGH")
    verification_status: Mapped[QuestionVerificationStatus] = mapped_column(
        Enum(QuestionVerificationStatus),
        default=QuestionVerificationStatus.DRAFT_EXTRACTED,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    examination: Mapped[Examination] = relationship(back_populates="questions")
    paper: Mapped[ExaminationPaper | None] = relationship(back_populates="questions")
    base_files: Mapped[list[QuestionBaseFile]] = relationship(
        back_populates="question", cascade="all, delete-orphan"
    )


class QuestionBaseFile(Base):
    """Instructor-provided starter/base code excluded by MOSS via -b."""

    __tablename__ = "question_base_files"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("base")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    question_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("questions.id", ondelete="CASCADE"), index=True
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False)
    detected_language: Mapped[str | None] = mapped_column(String(64))
    moss_language: Mapped[str | None] = mapped_column(String(64))
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    examination: Mapped[Examination] = relationship(back_populates="base_files")
    question: Mapped[Question | None] = relationship(back_populates="base_files")

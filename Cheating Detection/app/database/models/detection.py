"""MOSS runs, comparisons, evidence, teacher review, and persistent job ORM models."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.security import generate_internal_id
from app.database.models.enums import (
    JobStatus,
    MossRunMode,
    MossRunStatus,
    ReviewStatus,
)
from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ProcessingJob(Base):
    """Persistent job tracking for intake, detection, and retries."""

    __tablename__ = "processing_jobs"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("job")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    submission_version_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="SET NULL"), index=True
    )
    job_type: Mapped[str] = mapped_column(String(64), nullable=False)
    idempotency_key: Mapped[str | None] = mapped_column(String(128), unique=True, index=True)
    status: Mapped[JobStatus] = mapped_column(
        Enum(JobStatus), default=JobStatus.QUEUED, nullable=False
    )
    retry_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    max_retries: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    result_summary: Mapped[dict] = mapped_column(JSON, default=dict)
    error_details: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )


class ProcessingError(Base):
    """Persistent error log entry for diagnostics and visibility."""

    __tablename__ = "processing_errors"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("err")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    job_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("processing_jobs.id", ondelete="SET NULL"), index=True
    )
    submission_version_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="SET NULL"), index=True
    )
    moss_run_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("moss_runs.id", ondelete="SET NULL"), index=True
    )
    stage: Mapped[str] = mapped_column(String(64), nullable=False)
    error_code: Mapped[str] = mapped_column(String(64), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class MossRun(Base):
    """Represents a single execution of the official Stanford MOSS script."""

    __tablename__ = "moss_runs"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("mrun")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    job_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("processing_jobs.id", ondelete="SET NULL"), index=True
    )
    mode: Mapped[MossRunMode] = mapped_column(Enum(MossRunMode), nullable=False)
    question_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("questions.id", ondelete="SET NULL"), index=True
    )
    moss_language: Mapped[str] = mapped_column(String(64), nullable=False)
    moss_report_url: Mapped[str | None] = mapped_column(String(512))
    archived_index_key: Mapped[str | None] = mapped_column(String(512))
    status: Mapped[MossRunStatus] = mapped_column(
        Enum(MossRunStatus), default=MossRunStatus.PENDING, nullable=False
    )
    submission_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    base_file_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    command_summary: Mapped[dict] = mapped_column(JSON, default=dict)
    alias_map: Mapped[dict] = mapped_column(JSON, default=dict)
    error_message: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    groups: Mapped[list[MossSubmissionGroup]] = relationship(
        back_populates="moss_run", cascade="all, delete-orphan"
    )
    results: Mapped[list[MossResult]] = relationship(
        back_populates="moss_run", cascade="all, delete-orphan"
    )


class MossSubmissionGroup(Base):
    """Tracks anonymized student folder groups submitted in a MOSS run."""

    __tablename__ = "moss_submission_groups"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("mgrp")
    )
    moss_run_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("moss_runs.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    opaque_alias: Mapped[str] = mapped_column(String(128), nullable=False)
    files_submitted: Mapped[list[dict]] = mapped_column(JSON, default=list)

    moss_run: Mapped[MossRun] = relationship(back_populates="groups")


class MossResult(Base):
    """Raw parsed pair row returned by a Stanford MOSS HTML report."""

    __tablename__ = "moss_results"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("mres")
    )
    moss_run_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("moss_runs.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    match_index: Mapped[int] = mapped_column(Integer, nullable=False)
    student_a_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    student_b_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    submission_version_a_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE")
    )
    submission_version_b_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE")
    )
    student_a_pct: Mapped[float] = mapped_column(Float, nullable=False)
    student_b_pct: Mapped[float] = mapped_column(Float, nullable=False)
    lines_matched: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    moss_match_url: Mapped[str | None] = mapped_column(String(512))
    archived_match_html_key: Mapped[str | None] = mapped_column(String(512))
    archived_left_html_key: Mapped[str | None] = mapped_column(String(512))
    archived_right_html_key: Mapped[str | None] = mapped_column(String(512))
    raw_label_a: Mapped[str] = mapped_column(String(255), nullable=False)
    raw_label_b: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    moss_run: Mapped[MossRun] = relationship(back_populates="results")


class StudentPairComparison(Base):
    """Aggregated exam-level comparison between two distinct students."""

    __tablename__ = "student_pair_comparisons"
    __table_args__ = (
        UniqueConstraint(
            "exam_id", "student_a_id", "student_b_id", name="uq_exam_student_pair"
        ),
    )

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("pair")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    student_a_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    student_b_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    submission_version_a_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE")
    )
    submission_version_b_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE")
    )
    overall_similarity_pct: Mapped[float | None] = mapped_column(Float)
    is_system_derived_aggregate: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )
    aggregate_method: Mapped[str | None] = mapped_column(String(128))
    aggregate_status: Mapped[str] = mapped_column(String(32), default="UNAVAILABLE")
    max_reported_moss_pct: Mapped[float | None] = mapped_column(Float)
    exam_wide_pct_a: Mapped[float | None] = mapped_column(Float)
    exam_wide_pct_b: Mapped[float | None] = mapped_column(Float)
    exam_wide_moss_run_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("moss_runs.id", ondelete="SET NULL")
    )
    total_matched_lines: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    matched_questions_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    summary_notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    review: Mapped[TeacherReview | None] = relationship(
        back_populates="pair_comparison", uselist=False, cascade="all, delete-orphan"
    )


class QuestionWiseComparison(Base):
    """Per-question similarity metrics reported directly by a question-wise MOSS run."""

    __tablename__ = "question_wise_comparisons"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("qcmp")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    question_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("questions.id", ondelete="CASCADE"), index=True
    )
    moss_run_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("moss_runs.id", ondelete="CASCADE"), index=True
    )
    moss_result_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("moss_results.id", ondelete="CASCADE"), index=True
    )
    pair_comparison_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("student_pair_comparisons.id", ondelete="CASCADE"), index=True
    )
    student_a_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    student_b_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    submission_version_a_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE")
    )
    submission_version_b_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE")
    )
    student_a_pct: Mapped[float] = mapped_column(Float, nullable=False)
    student_b_pct: Mapped[float] = mapped_column(Float, nullable=False)
    lines_matched: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    moss_report_url: Mapped[str | None] = mapped_column(String(512))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class EvidenceRecord(Base):
    """Line-level matched code blocks extracted from MOSS HTML reports with provenance."""

    __tablename__ = "evidence_records"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("ev")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    moss_run_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("moss_runs.id", ondelete="CASCADE"), index=True
    )
    moss_result_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("moss_results.id", ondelete="CASCADE"), index=True
    )
    pair_comparison_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("student_pair_comparisons.id", ondelete="CASCADE"), index=True
    )
    question_wise_comparison_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("question_wise_comparisons.id", ondelete="SET NULL"), index=True
    )
    question_a_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("questions.id", ondelete="SET NULL")
    )
    question_b_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("questions.id", ondelete="SET NULL")
    )
    code_block_a_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_code_blocks.id", ondelete="SET NULL")
    )
    code_block_b_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_code_blocks.id", ondelete="SET NULL")
    )
    file_a_label: Mapped[str] = mapped_column(String(512), nullable=False)
    file_b_label: Mapped[str] = mapped_column(String(512), nullable=False)
    line_start_a: Mapped[int] = mapped_column(Integer, nullable=False)
    line_end_a: Mapped[int] = mapped_column(Integer, nullable=False)
    line_start_b: Mapped[int] = mapped_column(Integer, nullable=False)
    line_end_b: Mapped[int] = mapped_column(Integer, nullable=False)
    matched_lines_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    snippet_a: Mapped[str] = mapped_column(Text, default="")
    snippet_b: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class TeacherReview(Base):
    """Teacher review status and final human decision (separate from machine evidence)."""

    __tablename__ = "teacher_reviews"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("rev")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    pair_comparison_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("student_pair_comparisons.id", ondelete="CASCADE"),
        unique=True,
        index=True,
    )
    status: Mapped[ReviewStatus] = mapped_column(
        Enum(ReviewStatus), default=ReviewStatus.PENDING, nullable=False
    )
    reviewer_id: Mapped[str | None] = mapped_column(String(128))
    teacher_notes: Mapped[str | None] = mapped_column(Text)
    final_decision: Mapped[str | None] = mapped_column(String(128))
    decision_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    pair_comparison: Mapped[StudentPairComparison] = relationship(back_populates="review")
    history: Mapped[list[ReviewHistory]] = relationship(
        back_populates="review",
        cascade="all, delete-orphan",
        order_by="ReviewHistory.created_at",
    )


class ReviewHistory(Base):
    """Immutable audit trail of teacher review state transitions and notes."""

    __tablename__ = "review_history"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("revh")
    )
    review_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("teacher_reviews.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    actor_id: Mapped[str | None] = mapped_column(String(128))
    previous_status: Mapped[str | None] = mapped_column(String(64))
    new_status: Mapped[str] = mapped_column(String(64), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text)
    decision: Mapped[str | None] = mapped_column(String(128))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    review: Mapped[TeacherReview] = relationship(back_populates="history")

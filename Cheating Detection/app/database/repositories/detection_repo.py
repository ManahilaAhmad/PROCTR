"""Repository for MOSS runs, comparisons, evidence, reviews, and jobs."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import NotFoundError
from app.database.models.detection import (
    EvidenceRecord,
    MossResult,
    MossRun,
    ProcessingError,
    ProcessingJob,
    QuestionWiseComparison,
    ReviewHistory,
    StudentPairComparison,
    TeacherReview,
)
from app.database.models.enums import ReviewStatus


class DetectionRepository:
    """Data-access operations for detection jobs, MOSS runs, evidence, and teacher reviews."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_job_by_idempotency(self, key: str) -> ProcessingJob | None:
        return self.db.scalar(
            select(ProcessingJob).where(ProcessingJob.idempotency_key == key)
        )

    def get_job(self, exam_id: str, job_id: str) -> ProcessingJob:
        job = self.db.scalar(
            select(ProcessingJob).where(
                ProcessingJob.id == job_id, ProcessingJob.exam_id == exam_id
            )
        )
        if not job:
            raise NotFoundError(f"Job '{job_id}' not found in examination '{exam_id}'")
        return job

    def list_jobs(self, exam_id: str) -> list[ProcessingJob]:
        stmt = (
            select(ProcessingJob)
            .where(ProcessingJob.exam_id == exam_id)
            .order_by(ProcessingJob.created_at.desc())
        )
        return list(self.db.scalars(stmt).all())

    def list_errors(self, exam_id: str) -> list[ProcessingError]:
        stmt = (
            select(ProcessingError)
            .where(ProcessingError.exam_id == exam_id)
            .order_by(ProcessingError.created_at.desc())
        )
        return list(self.db.scalars(stmt).all())

    def list_moss_runs(self, exam_id: str) -> list[MossRun]:
        stmt = (
            select(MossRun)
            .where(MossRun.exam_id == exam_id)
            .order_by(MossRun.created_at.desc())
        )
        return list(self.db.scalars(stmt).all())

    def list_pair_comparisons(self, exam_id: str) -> list[StudentPairComparison]:
        stmt = (
            select(StudentPairComparison)
            .where(StudentPairComparison.exam_id == exam_id)
            .options(selectinload(StudentPairComparison.review))
            .order_by(StudentPairComparison.max_reported_moss_pct.desc().nullslast())
        )
        return list(self.db.scalars(stmt).all())

    def get_pair_comparison(self, exam_id: str, pair_id: str) -> StudentPairComparison:
        pair = self.db.scalar(
            select(StudentPairComparison)
            .where(
                StudentPairComparison.id == pair_id,
                StudentPairComparison.exam_id == exam_id,
            )
            .options(selectinload(StudentPairComparison.review))
        )
        if not pair:
            raise NotFoundError(
                f"Comparison '{pair_id}' not found in examination '{exam_id}'"
            )
        return pair

    def list_question_comparisons(
        self, exam_id: str, question_id: str | None = None
    ) -> list[QuestionWiseComparison]:
        stmt = select(QuestionWiseComparison).where(
            QuestionWiseComparison.exam_id == exam_id
        )
        if question_id:
            stmt = stmt.where(QuestionWiseComparison.question_id == question_id)
        stmt = stmt.order_by(QuestionWiseComparison.student_a_pct.desc())
        return list(self.db.scalars(stmt).all())

    def list_evidence_for_pair(
        self, exam_id: str, pair_comparison_id: str
    ) -> list[EvidenceRecord]:
        stmt = (
            select(EvidenceRecord)
            .where(
                EvidenceRecord.exam_id == exam_id,
                EvidenceRecord.pair_comparison_id == pair_comparison_id,
            )
            .order_by(EvidenceRecord.matched_lines_count.desc())
        )
        return list(self.db.scalars(stmt).all())

    def list_moss_results_for_run(self, moss_run_id: str) -> list[MossResult]:
        stmt = (
            select(MossResult)
            .where(MossResult.moss_run_id == moss_run_id)
            .order_by(MossResult.match_index)
        )
        return list(self.db.scalars(stmt).all())

    def list_pending_reviews(self, exam_id: str) -> list[TeacherReview]:
        stmt = (
            select(TeacherReview)
            .where(
                TeacherReview.exam_id == exam_id,
                TeacherReview.status.in_(
                    [ReviewStatus.PENDING, ReviewStatus.UNDER_REVIEW]
                ),
            )
            .order_by(TeacherReview.created_at.asc())
        )
        return list(self.db.scalars(stmt).all())

    def get_review_by_pair(self, exam_id: str, pair_comparison_id: str) -> TeacherReview:
        review = self.db.scalar(
            select(TeacherReview)
            .where(
                TeacherReview.exam_id == exam_id,
                TeacherReview.pair_comparison_id == pair_comparison_id,
            )
            .options(selectinload(TeacherReview.history))
        )
        if not review:
            raise NotFoundError(
                f"Teacher review for comparison '{pair_comparison_id}' not found"
            )
        return review

    def list_review_history(self, exam_id: str, review_id: str) -> list[ReviewHistory]:
        stmt = (
            select(ReviewHistory)
            .where(
                ReviewHistory.exam_id == exam_id, ReviewHistory.review_id == review_id
            )
            .order_by(ReviewHistory.created_at.asc())
        )
        return list(self.db.scalars(stmt).all())

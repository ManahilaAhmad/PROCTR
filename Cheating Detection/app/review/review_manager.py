"""Manages teacher review status, notes, final decisions, and audit history."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.exceptions import ValidationError
from app.database.models.detection import ReviewHistory, TeacherReview
from app.database.models.enums import ReviewStatus
from app.database.repositories.detection_repo import DetectionRepository


class ReviewManager:
    """Records teacher investigation notes and final human decisions (never auto-guilty)."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.det_repo = DetectionRepository(db)

    def update_review(
        self,
        *,
        exam_id: str,
        pair_comparison_id: str,
        new_status: ReviewStatus | None = None,
        reviewer_id: str | None = None,
        teacher_notes: str | None = None,
    ) -> TeacherReview:
        review = self.det_repo.get_review_by_pair(exam_id, pair_comparison_id)
        prev_status = review.status.value

        if new_status is not None:
            if new_status == ReviewStatus.DECISION_RECORDED and not review.final_decision:
                raise ValidationError(
                    "Use the record_decision endpoint to set DECISION_RECORDED with a final_decision."
                )
            review.status = new_status

        if reviewer_id is not None:
            review.reviewer_id = reviewer_id
        if teacher_notes is not None:
            review.teacher_notes = teacher_notes

        self.db.add(
            ReviewHistory(
                review_id=review.id,
                exam_id=exam_id,
                actor_id=reviewer_id or review.reviewer_id or "teacher",
                previous_status=prev_status,
                new_status=review.status.value,
                notes=teacher_notes,
                decision=review.final_decision,
            )
        )
        self.db.commit()
        return review

    def record_decision(
        self,
        *,
        exam_id: str,
        pair_comparison_id: str,
        reviewer_id: str,
        final_decision: str,
        teacher_notes: str | None = None,
    ) -> TeacherReview:
        if not final_decision.strip():
            raise ValidationError("final_decision must not be empty")

        review = self.det_repo.get_review_by_pair(exam_id, pair_comparison_id)
        prev_status = review.status.value

        review.status = ReviewStatus.DECISION_RECORDED
        review.reviewer_id = reviewer_id
        review.final_decision = final_decision.strip()
        if teacher_notes is not None:
            review.teacher_notes = teacher_notes
        review.decision_timestamp = datetime.now(timezone.utc)

        self.db.add(
            ReviewHistory(
                review_id=review.id,
                exam_id=exam_id,
                actor_id=reviewer_id,
                previous_status=prev_status,
                new_status=ReviewStatus.DECISION_RECORDED.value,
                notes=teacher_notes,
                decision=review.final_decision,
            )
        )
        self.db.commit()
        return review

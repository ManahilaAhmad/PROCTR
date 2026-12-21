"""Teacher review workflow endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db_session
from app.api.schemas.detection import (
    ReviewDecisionRequest,
    ReviewHistoryResponse,
    ReviewUpdateRequest,
    TeacherReviewResponse,
)
from app.core.exceptions import ValidationError
from app.database.models.enums import ReviewStatus
from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository
from app.review.review_manager import ReviewManager

router = APIRouter(prefix="/api/v1/examinations/{exam_id}/reviews", tags=["Teacher Reviews"])


@router.get("/pending", response_model=list[TeacherReviewResponse])
def list_pending_reviews(
    exam_id: str, db: Session = Depends(get_db_session)
) -> list[TeacherReviewResponse]:
    ExamRepository(db).get_exam(exam_id)
    return [
        TeacherReviewResponse.model_validate(r)
        for r in DetectionRepository(db).list_pending_reviews(exam_id)
    ]


@router.get("/{pair_id}", response_model=TeacherReviewResponse)
def get_review(
    exam_id: str, pair_id: str, db: Session = Depends(get_db_session)
) -> TeacherReviewResponse:
    ExamRepository(db).get_exam(exam_id)
    return TeacherReviewResponse.model_validate(
        DetectionRepository(db).get_review_by_pair(exam_id, pair_id)
    )


@router.patch("/{pair_id}", response_model=TeacherReviewResponse)
def update_review(
    exam_id: str,
    pair_id: str,
    payload: ReviewUpdateRequest,
    db: Session = Depends(get_db_session),
) -> TeacherReviewResponse:
    status_enum: ReviewStatus | None = None
    if payload.status is not None:
        try:
            status_enum = ReviewStatus(payload.status)
        except ValueError as exc:
            raise ValidationError(f"Invalid review status '{payload.status}'") from exc
    rev = ReviewManager(db).update_review(
        exam_id=exam_id,
        pair_comparison_id=pair_id,
        new_status=status_enum,
        reviewer_id=payload.reviewer_id,
        teacher_notes=payload.teacher_notes,
    )
    return TeacherReviewResponse.model_validate(rev)


@router.post("/{pair_id}/decision", response_model=TeacherReviewResponse)
def record_final_decision(
    exam_id: str,
    pair_id: str,
    payload: ReviewDecisionRequest,
    db: Session = Depends(get_db_session),
) -> TeacherReviewResponse:
    rev = ReviewManager(db).record_decision(
        exam_id=exam_id,
        pair_comparison_id=pair_id,
        reviewer_id=payload.reviewer_id,
        final_decision=payload.final_decision,
        teacher_notes=payload.teacher_notes,
    )
    return TeacherReviewResponse.model_validate(rev)


@router.get("/{pair_id}/history", response_model=list[ReviewHistoryResponse])
def get_review_history(
    exam_id: str, pair_id: str, db: Session = Depends(get_db_session)
) -> list[ReviewHistoryResponse]:
    det_repo = DetectionRepository(db)
    review = det_repo.get_review_by_pair(exam_id, pair_id)
    return [
        ReviewHistoryResponse.model_validate(h)
        for h in det_repo.list_review_history(exam_id, review.id)
    ]

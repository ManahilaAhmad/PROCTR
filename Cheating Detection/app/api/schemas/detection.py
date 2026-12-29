"""Pydantic schemas for detection jobs, MOSS runs, comparisons, evidence, and reviews."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class DetectionTriggerRequest(BaseModel):
    force_new_run: bool = False


class ProcessingJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    job_type: str
    status: str
    retry_count: int
    max_retries: int
    result_summary: dict[str, Any]
    error_details: str | None
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime


class DetectionStartResponse(BaseModel):
    """Result of starting detection in the background.

    started=False means no new run was needed: the returned job is already running, or it
    already finished for exactly the same submissions.
    """

    started: bool
    job: ProcessingJobResponse


class MossRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    job_id: str | None
    mode: str
    question_id: str | None
    moss_language: str
    moss_report_url: str | None
    archived_index_key: str | None
    status: str
    submission_count: int
    base_file_count: int
    command_summary: dict[str, Any]
    error_message: str | None
    started_at: datetime | None
    completed_at: datetime | None


class OverallPairComparisonResponse(BaseModel):
    id: str
    exam_id: str
    student_a_id: str
    student_a_identifier: str
    student_a_name: str
    student_b_id: str
    student_b_identifier: str
    student_b_name: str
    overall_similarity_pct: float | None
    is_system_derived_aggregate: bool
    aggregate_method: str | None
    aggregate_status: str
    max_reported_moss_pct: float | None
    exam_wide_pct_a: float | None
    exam_wide_pct_b: float | None
    total_matched_lines: int
    matched_questions_count: int
    summary_notes: str | None
    review_status: str | None
    final_decision: str | None
    # False = not found in the latest completed detection run (kept as history only).
    is_current: bool = True


class QuestionWiseComparisonResponse(BaseModel):
    id: str
    exam_id: str
    question_id: str
    question_number: str | None
    question_title: str | None
    pair_comparison_id: str
    student_a_id: str
    student_a_name: str
    student_b_id: str
    student_b_name: str
    student_a_pct: float
    student_b_pct: float
    lines_matched: int
    moss_report_url: str | None
    # False = produced by an earlier run (history), not by the latest completed run.
    is_current: bool = True


class ReviewUpdateRequest(BaseModel):
    status: str | None = None
    reviewer_id: str | None = None
    teacher_notes: str | None = None


class ReviewDecisionRequest(BaseModel):
    reviewer_id: str = Field(min_length=1, max_length=128)
    final_decision: str = Field(min_length=1, max_length=128)
    teacher_notes: str | None = None


class TeacherReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    pair_comparison_id: str
    status: str
    reviewer_id: str | None
    teacher_notes: str | None
    final_decision: str | None
    decision_timestamp: datetime | None
    updated_at: datetime


class ReviewHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    review_id: str
    actor_id: str | None
    previous_status: str | None
    new_status: str
    notes: str | None
    decision: str | None
    created_at: datetime

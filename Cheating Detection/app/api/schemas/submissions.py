"""Pydantic schemas for participants, submissions, manifests, and question mappings."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ParticipantCreateItem(BaseModel):
    student_identifier: str = Field(min_length=1, max_length=128)
    full_name: str = Field(min_length=1, max_length=255)
    email: str | None = None
    proctr_student_id: str | None = None


class RegisterParticipantsRequest(BaseModel):
    participants: list[ParticipantCreateItem]


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    proctr_student_id: str | None
    student_identifier: str
    full_name: str
    email: str | None


class SubmissionVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    submission_id: str
    exam_id: str
    student_id: str
    proctr_submission_id: str | None
    version_number: int
    is_finalized: bool
    processing_status: str
    uploaded_at: datetime
    finalized_at: datetime | None


class SubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    student_id: str
    proctr_submission_id: str | None
    latest_version_number: int
    created_at: datetime
    versions: list[SubmissionVersionResponse] = Field(default_factory=list)


class QuestionMappingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    submission_version_id: str
    exam_id: str
    question_id: str | None
    code_block_id: str | None
    output_id: str | None
    screenshot_id: str | None
    confidence: str
    status: str
    evidence: list[dict[str, Any]]
    teacher_note: str | None
    resolved_by: str | None
    resolved_at: datetime | None


class ResolveMappingRequest(BaseModel):
    question_id: str | None = None
    teacher_note: str | None = None
    resolved_by: str = "teacher"


class SubmissionUploadResponse(BaseModel):
    submission_id: str
    version: SubmissionVersionResponse
    manifest_summary: dict[str, Any]
    requires_review: bool
    manifest: dict[str, Any]

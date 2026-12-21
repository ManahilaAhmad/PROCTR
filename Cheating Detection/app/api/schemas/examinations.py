"""Pydantic schemas for examinations, papers, questions, and base files."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ExamCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    supported_languages: list[str] = Field(default_factory=list)
    proctr_exam_id: str | None = None
    closing_date: datetime | None = None


class ExamUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    supported_languages: list[str] | None = None
    closing_date: datetime | None = None
    status: str | None = None


class QuestionItemPayload(BaseModel):
    id: str | None = None
    proctr_question_id: str | None = None
    question_number: str = Field(min_length=1, max_length=64)
    title: str = Field(min_length=1, max_length=255)
    prompt_text: str = ""
    order_index: int = 1
    is_programming: bool = True
    expected_language: str | None = None


class ConfirmQuestionsRequest(BaseModel):
    questions: list[QuestionItemPayload]
    activate_exam: bool = True


class QuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    parent_question_id: str | None
    proctr_question_id: str | None
    question_number: str
    title: str
    prompt_text: str
    order_index: int
    is_programming: bool
    expected_language: str | None
    page_reference: str | None
    location_metadata: dict[str, Any]
    extraction_confidence: str
    verification_status: str


class ExamPaperResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    original_filename: str
    sha256: str
    size_bytes: int
    extraction_status: str
    extraction_summary: dict[str, Any]
    extraction_errors: list[Any]
    uploaded_at: datetime


class PaperExtractionResponse(BaseModel):
    paper: ExamPaperResponse
    questions: list[QuestionResponse]
    warnings: list[str]


class BaseFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    exam_id: str
    question_id: str | None
    original_filename: str
    detected_language: str | None
    moss_language: str | None
    size_bytes: int
    created_at: datetime


class ExamSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    proctr_exam_id: str | None
    title: str
    description: str | None
    supported_languages: list[str]
    status: str
    closing_date: datetime | None
    closed_at: datetime | None
    created_at: datetime
    question_count: int = 0
    participant_count: int = 0
    submission_count: int = 0
    failed_jobs_count: int = 0


class ExamDetailResponse(ExamSummaryResponse):
    questions: list[QuestionResponse] = Field(default_factory=list)
    papers: list[ExamPaperResponse] = Field(default_factory=list)

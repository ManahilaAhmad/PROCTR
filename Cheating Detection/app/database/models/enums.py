"""Domain status enums persisted in database columns."""

from __future__ import annotations

import enum


class ExamStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PAPER_UPLOADED = "PAPER_UPLOADED"
    ACTIVE = "ACTIVE"
    CLOSED = "CLOSED"
    DETECTING = "DETECTING"
    COMPLETED = "COMPLETED"
    COMPLETED_WITH_ERRORS = "COMPLETED_WITH_ERRORS"
    FAILED = "FAILED"


class QuestionVerificationStatus(str, enum.Enum):
    DRAFT_EXTRACTED = "DRAFT_EXTRACTED"
    CONFIRMED = "CONFIRMED"
    MANUAL = "MANUAL"


class MappingConfidence(str, enum.Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    UNCERTAIN = "UNCERTAIN"
    UNIDENTIFIED = "UNIDENTIFIED"


class MappingStatus(str, enum.Enum):
    AUTO_MAPPED = "AUTO_MAPPED"
    TEACHER_CONFIRMED = "TEACHER_CONFIRMED"
    NEEDS_REVIEW = "NEEDS_REVIEW"
    UNRESOLVED = "UNRESOLVED"


class ArtifactOriginType(str, enum.Enum):
    DIRECT_UPLOAD = "DIRECT_UPLOAD"
    ARCHIVE_ENTRY = "ARCHIVE_ENTRY"
    DOCX_CODE_BLOCK = "DOCX_CODE_BLOCK"
    PDF_CODE_BLOCK = "PDF_CODE_BLOCK"
    TXT_CODE_BLOCK = "TXT_CODE_BLOCK"


class MossRunMode(str, enum.Enum):
    QUESTION_WISE = "QUESTION_WISE"
    EXAM_WIDE = "EXAM_WIDE"


class MossRunStatus(str, enum.Enum):
    PENDING = "PENDING"
    SUBMITTED = "SUBMITTED"
    REPORT_RETRIEVED = "REPORT_RETRIEVED"
    PARSED = "PARSED"
    FAILED = "FAILED"
    SKIPPED = "SKIPPED"


class ReviewStatus(str, enum.Enum):
    PENDING = "PENDING"
    UNDER_REVIEW = "UNDER_REVIEW"
    REVIEWED = "REVIEWED"
    DECISION_RECORDED = "DECISION_RECORDED"


class JobStatus(str, enum.Enum):
    QUEUED = "QUEUED"
    RUNNING = "RUNNING"
    SUCCEEDED = "SUCCEEDED"
    FAILED = "FAILED"
    RETRYING = "RETRYING"

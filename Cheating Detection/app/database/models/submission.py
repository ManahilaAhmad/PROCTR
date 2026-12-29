"""Student, participant, submission, extraction, mapping, and manifest ORM models."""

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
from app.database.models.enums import (
    ArtifactOriginType,
    MappingConfidence,
    MappingStatus,
)
from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Student(Base):
    """Student record with optional external PROCTR student identifier."""

    __tablename__ = "students"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("stu")
    )
    proctr_student_id: Mapped[str | None] = mapped_column(String(128), unique=True, index=True)
    student_identifier: Mapped[str] = mapped_column(String(128), unique=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ExamParticipant(Base):
    """Enforces examination isolation for enrolled students."""

    __tablename__ = "exam_participants"
    __table_args__ = (
        UniqueConstraint("exam_id", "student_id", name="uq_exam_participant"),
    )

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("part")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    registered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class Submission(Base):
    """Logical submission container for one student in one examination."""

    __tablename__ = "submissions"
    __table_args__ = (
        UniqueConstraint("exam_id", "student_id", name="uq_exam_student_submission"),
    )

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("sub")
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    proctr_submission_id: Mapped[str | None] = mapped_column(String(128), index=True)
    latest_version_number: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    versions: Mapped[list[SubmissionVersion]] = relationship(
        back_populates="submission",
        cascade="all, delete-orphan",
        order_by="SubmissionVersion.version_number",
    )


class SubmissionVersion(Base):
    """Immutable version snapshot of a student's submission."""

    __tablename__ = "submission_versions"
    __table_args__ = (
        UniqueConstraint("submission_id", "version_number", name="uq_submission_version"),
    )

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("subv")
    )
    submission_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submissions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    proctr_submission_id: Mapped[str | None] = mapped_column(String(128), index=True)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    is_finalized: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    processing_status: Mapped[str] = mapped_column(String(64), default="PENDING")
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    finalized_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    submission: Mapped[Submission] = relationship(back_populates="versions")
    uploaded_files: Mapped[list[UploadedFile]] = relationship(
        back_populates="submission_version", cascade="all, delete-orphan"
    )
    manifest: Mapped[SubmissionManifest | None] = relationship(
        back_populates="submission_version", uselist=False, cascade="all, delete-orphan"
    )


class UploadedFile(Base):
    """Original raw file uploaded by a student (preserved untouched)."""

    __tablename__ = "uploaded_files"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("uf")
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    original_filename: Mapped[str] = mapped_column(String(512), nullable=False)
    safe_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False)
    mime_type: Mapped[str | None] = mapped_column(String(128))
    extension: Mapped[str] = mapped_column(String(32), default="")
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    is_archive: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_supported: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    unsupported_reason: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    submission_version: Mapped[SubmissionVersion] = relationship(back_populates="uploaded_files")


class ExtractedArchiveFile(Base):
    """Individual entry safely unpacked from an uploaded ZIP archive."""

    __tablename__ = "extracted_archive_files"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("archf")
    )
    uploaded_file_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("uploaded_files.id", ondelete="CASCADE"), index=True
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    archive_member_path: Mapped[str] = mapped_column(String(512), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False)
    extension: Mapped[str] = mapped_column(String(32), default="")
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    is_supported: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    unsupported_reason: Mapped[str | None] = mapped_column(Text)
    depth: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ParsedDocument(Base):
    """Parsed DOCX, PDF, or TXT document metadata and extracted text reference."""

    __tablename__ = "parsed_documents"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("doc")
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    source_uploaded_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("uploaded_files.id", ondelete="SET NULL")
    )
    source_archive_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_archive_files.id", ondelete="SET NULL")
    )
    document_type: Mapped[str] = mapped_column(String(32), nullable=False)
    original_path: Mapped[str] = mapped_column(String(512), nullable=False)
    extraction_method: Mapped[str] = mapped_column(String(64), default="native")
    extracted_text_storage_key: Mapped[str | None] = mapped_column(String(512))
    page_count: Mapped[int | None] = mapped_column(Integer)
    parse_metadata: Mapped[dict] = mapped_column(JSON, default=dict)
    parse_errors: Mapped[list] = mapped_column(JSON, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ExtractedCodeBlock(Base):
    """Normalized source-code artifact (direct source file or extracted from DOCX/PDF/TXT)."""

    __tablename__ = "extracted_code_blocks"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("code")
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    origin_type: Mapped[ArtifactOriginType] = mapped_column(
        Enum(ArtifactOriginType), nullable=False
    )
    source_uploaded_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("uploaded_files.id", ondelete="SET NULL")
    )
    source_archive_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_archive_files.id", ondelete="SET NULL")
    )
    parsed_document_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("parsed_documents.id", ondelete="SET NULL")
    )
    original_path: Mapped[str] = mapped_column(String(512), nullable=False)
    virtual_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False)
    line_start: Mapped[int | None] = mapped_column(Integer)
    line_end: Mapped[int | None] = mapped_column(Integer)
    paragraph_index: Mapped[int | None] = mapped_column(Integer)
    context_heading: Mapped[str | None] = mapped_column(String(255))
    detected_language: Mapped[str | None] = mapped_column(String(64))
    moss_language: Mapped[str | None] = mapped_column(String(64))
    moss_eligible: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    exclusion_reason: Mapped[str | None] = mapped_column(Text)
    sha256: Mapped[str] = mapped_column(String(64), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    line_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ScreenshotReference(Base):
    """Uploaded/extracted screenshot with optional OCR output text (never sent to MOSS)."""

    __tablename__ = "screenshot_references"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("img")
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    source_uploaded_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("uploaded_files.id", ondelete="SET NULL")
    )
    source_archive_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_archive_files.id", ondelete="SET NULL")
    )
    original_path: Mapped[str] = mapped_column(String(512), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False)
    ocr_text: Mapped[str | None] = mapped_column(Text)
    ocr_status: Mapped[str] = mapped_column(String(64), default="PENDING")
    ocr_error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class ExtractedOutput(Base):
    """Program output extracted from documents, txt files, or screenshot OCR (never sent to MOSS)."""

    __tablename__ = "extracted_outputs"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("out")
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    origin_type: Mapped[str] = mapped_column(String(64), nullable=False)
    source_uploaded_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("uploaded_files.id", ondelete="SET NULL")
    )
    source_archive_file_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_archive_files.id", ondelete="SET NULL")
    )
    parsed_document_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("parsed_documents.id", ondelete="SET NULL")
    )
    screenshot_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("screenshot_references.id", ondelete="SET NULL")
    )
    original_path: Mapped[str] = mapped_column(String(512), nullable=False)
    content_text: Mapped[str] = mapped_column(Text, nullable=False)
    context_heading: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class QuestionMapping(Base):
    """Maps an extracted code block, output, or screenshot to an examination question."""

    __tablename__ = "question_mappings"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("qmap")
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("submission_versions.id", ondelete="CASCADE"), index=True
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    question_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("questions.id", ondelete="SET NULL"), index=True
    )
    code_block_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_code_blocks.id", ondelete="CASCADE"), index=True
    )
    output_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("extracted_outputs.id", ondelete="CASCADE"), index=True
    )
    screenshot_id: Mapped[str | None] = mapped_column(
        String(64), ForeignKey("screenshot_references.id", ondelete="CASCADE"), index=True
    )
    confidence: Mapped[MappingConfidence] = mapped_column(
        Enum(MappingConfidence), nullable=False
    )
    status: Mapped[MappingStatus] = mapped_column(Enum(MappingStatus), nullable=False)
    evidence: Mapped[list[dict]] = mapped_column(JSON, default=list)
    teacher_note: Mapped[str | None] = mapped_column(Text)
    resolved_by: Mapped[str | None] = mapped_column(String(128))
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )


class SubmissionManifest(Base):
    """Canonical normalized manifest for a submission version."""

    __tablename__ = "submission_manifests"

    id: Mapped[str] = mapped_column(
        String(64), primary_key=True, default=lambda: generate_internal_id("man")
    )
    submission_version_id: Mapped[str] = mapped_column(
        String(64),
        ForeignKey("submission_versions.id", ondelete="CASCADE"),
        unique=True,
        index=True,
    )
    exam_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("examinations.id", ondelete="CASCADE"), index=True
    )
    student_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("students.id", ondelete="CASCADE"), index=True
    )
    manifest_json: Mapped[dict] = mapped_column(JSON, default=dict)
    requires_review: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    summary: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    submission_version: Mapped[SubmissionVersion] = relationship(back_populates="manifest")

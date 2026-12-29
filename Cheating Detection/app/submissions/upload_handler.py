"""End-to-end submission upload, extraction, mapping, and manifest orchestration."""

from __future__ import annotations

import os
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import (
    DocumentProcessingError,
    ProctrMossError,
    SecurityViolationError,
    ValidationError,
)
from app.core.security import (
    compute_sha256,
    has_null_bytes_text_check,
    is_blocked_binary_extension,
    sanitize_filename,
    validate_upload_size,
)
from app.database.models.detection import ProcessingError
from app.database.models.enums import (
    ArtifactOriginType,
    MappingConfidence,
    MappingStatus,
)
from app.database.models.submission import (
    ExtractedArchiveFile,
    ExtractedCodeBlock,
    ExtractedOutput,
    ParsedDocument,
    QuestionMapping,
    ScreenshotReference,
    SubmissionManifest,
    SubmissionVersion,
    UploadedFile,
)
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository
from app.examination.ocr import ocr_image_bytes
from app.submissions.archive_extractor import safely_extract_zip
from app.submissions.code_extractor import extract_code_and_outputs
from app.submissions.document_parser import parse_student_document
from app.submissions.language_detector import (
    ARCHIVE_EXTENSIONS,
    DOCUMENT_EXTENSIONS,
    EXTENSION_LANGUAGE_MAP,
    IMAGE_EXTENSIONS,
    detect_language,
)
from app.submissions.manifest_builder import build_and_save_manifest
from app.submissions.question_mapper import map_artifact_to_question
from app.storage.interfaces import StorageBackend


@dataclass
class IncomingFilePayload:
    filename: str
    content: bytes
    mime_type: str | None = None


class SubmissionUploadHandler:
    """Processes arbitrary student submissions into normalized, traceable manifests."""

    def __init__(
        self,
        db: Session,
        storage: StorageBackend,
        settings: Settings | None = None,
    ) -> None:
        self.db = db
        self.storage = storage
        self.settings = settings or get_settings()
        self.exam_repo = ExamRepository(db)
        self.sub_repo = SubmissionRepository(db)

    def _record_error(
        self,
        *,
        exam_id: str,
        submission_version_id: str,
        stage: str,
        error_code: str,
        message: str,
        details: dict | None = None,
    ) -> None:
        err = ProcessingError(
            exam_id=exam_id,
            submission_version_id=submission_version_id,
            stage=stage,
            error_code=error_code,
            message=message,
            details=details or {},
        )
        self.db.add(err)
        self.db.flush()

    def _ingest_single_leaf(
        self,
        *,
        exam_id: str,
        student_id: str,
        version: SubmissionVersion,
        display_path: str,
        extension: str,
        raw_bytes: bytes,
        source_uploaded_file_id: str | None,
        source_archive_file_id: str | None,
        origin_is_archive: bool,
        pending_mappings: list[dict],
    ) -> None:
        # 1. Blocked executable/binary files
        if is_blocked_binary_extension(display_path):
            return

        # 2. Screenshots -> OCR (never treated as source code)
        if extension in IMAGE_EXTENSIONS:
            safe_img_name = sanitize_filename(display_path, "screenshot.png")
            img_key = (
                f"ex/{exam_id[:16]}/sv/{version.id[:16]}/img/"
                f"{compute_sha256(raw_bytes)[:12]}_{safe_img_name}"
            )
            self.storage.save_bytes(img_key, raw_bytes)
            ocr_res = ocr_image_bytes(raw_bytes)
            sc = ScreenshotReference(
                submission_version_id=version.id,
                exam_id=exam_id,
                source_uploaded_file_id=source_uploaded_file_id,
                source_archive_file_id=source_archive_file_id,
                original_path=display_path,
                storage_key=img_key,
                ocr_text=ocr_res.text if ocr_res.text else None,
                ocr_status=ocr_res.status,
                ocr_error=ocr_res.error,
            )
            self.db.add(sc)
            self.db.flush()
            pending_mappings.append(
                {
                    "kind": "screenshot",
                    "record": sc,
                    "original_path": display_path,
                    "context_heading": None,
                    "content_text": ocr_res.text or "",
                }
            )
            if ocr_res.text:
                out = ExtractedOutput(
                    submission_version_id=version.id,
                    exam_id=exam_id,
                    origin_type="SCREENSHOT_OCR",
                    source_uploaded_file_id=source_uploaded_file_id,
                    source_archive_file_id=source_archive_file_id,
                    screenshot_id=sc.id,
                    original_path=display_path,
                    content_text=ocr_res.text,
                    context_heading="Screenshot OCR",
                )
                self.db.add(out)
                self.db.flush()
                pending_mappings.append(
                    {
                        "kind": "output",
                        "record": out,
                        "original_path": display_path,
                        "context_heading": None,
                        "content_text": ocr_res.text,
                    }
                )
            return

        # 3. Direct programming source-code files
        if extension in EXTENSION_LANGUAGE_MAP:
            if has_null_bytes_text_check(raw_bytes):
                self._record_error(
                    exam_id=exam_id,
                    submission_version_id=version.id,
                    stage="code_intake",
                    error_code="BINARY_CONTENT_IN_SOURCE",
                    message=f"File '{display_path}' contains null bytes and cannot be treated as text source code",
                )
                return
            text_content = raw_bytes.decode("utf-8", errors="replace")
            lang_res = detect_language(display_path, text_content)
            safe_name = sanitize_filename(display_path, "source.txt")
            code_key = (
                f"ex/{exam_id[:16]}/sv/{version.id[:16]}/code/"
                f"{compute_sha256(raw_bytes)[:12]}_{safe_name}"
            )
            self.storage.save_bytes(code_key, raw_bytes)
            cb = ExtractedCodeBlock(
                submission_version_id=version.id,
                exam_id=exam_id,
                student_id=student_id,
                origin_type=(
                    ArtifactOriginType.ARCHIVE_ENTRY
                    if origin_is_archive
                    else ArtifactOriginType.DIRECT_UPLOAD
                ),
                source_uploaded_file_id=source_uploaded_file_id,
                source_archive_file_id=source_archive_file_id,
                original_path=display_path,
                virtual_filename=safe_name,
                storage_key=code_key,
                detected_language=lang_res.canonical_language,
                moss_language=lang_res.moss_language,
                moss_eligible=lang_res.moss_eligible,
                exclusion_reason=lang_res.exclusion_reason,
                sha256=compute_sha256(raw_bytes),
                size_bytes=len(raw_bytes),
                line_count=len(text_content.splitlines()),
            )
            self.db.add(cb)
            self.db.flush()
            pending_mappings.append(
                {
                    "kind": "code",
                    "record": cb,
                    "original_path": display_path,
                    "context_heading": None,
                    "content_text": text_content,
                }
            )
            return

        # 4. Documents (.docx, .pdf, .txt, .md)
        if extension in DOCUMENT_EXTENSIONS:
            try:
                parsed_doc = parse_student_document(display_path, raw_bytes)
            except DocumentProcessingError as exc:
                self._record_error(
                    exam_id=exam_id,
                    submission_version_id=version.id,
                    stage="document_parse",
                    error_code=exc.error_code,
                    message=f"Failed parsing '{display_path}': {exc.message}",
                )
                return

            text_key = (
                f"ex/{exam_id[:16]}/sv/{version.id[:16]}/doc/"
                f"{compute_sha256(raw_bytes)[:12]}.txt"
            )
            self.storage.save_bytes(text_key, parsed_doc.full_text.encode("utf-8"))
            pdoc = ParsedDocument(
                submission_version_id=version.id,
                exam_id=exam_id,
                source_uploaded_file_id=source_uploaded_file_id,
                source_archive_file_id=source_archive_file_id,
                document_type=parsed_doc.document_type,
                original_path=display_path,
                extraction_method=parsed_doc.extraction_method,
                extracted_text_storage_key=text_key,
                page_count=parsed_doc.page_count,
                parse_errors=parsed_doc.errors,
            )
            self.db.add(pdoc)
            self.db.flush()

            doc_ext = extract_code_and_outputs(filename=display_path, parsed_doc=parsed_doc)
            origin_enum = {
                "docx": ArtifactOriginType.DOCX_CODE_BLOCK,
                "pdf": ArtifactOriginType.PDF_CODE_BLOCK,
                "txt": ArtifactOriginType.TXT_CODE_BLOCK,
            }.get(parsed_doc.document_type, ArtifactOriginType.TXT_CODE_BLOCK)

            for chunk in doc_ext.code_chunks:
                chunk_bytes = chunk.code_text.encode("utf-8")
                csha = compute_sha256(chunk_bytes)
                ckey = (
                    f"ex/{exam_id[:16]}/sv/{version.id[:16]}/code/"
                    f"{csha[:12]}_{sanitize_filename(chunk.virtual_filename)}"
                )
                self.storage.save_bytes(ckey, chunk_bytes)
                cb = ExtractedCodeBlock(
                    submission_version_id=version.id,
                    exam_id=exam_id,
                    student_id=student_id,
                    origin_type=origin_enum,
                    source_uploaded_file_id=source_uploaded_file_id,
                    source_archive_file_id=source_archive_file_id,
                    parsed_document_id=pdoc.id,
                    original_path=f"{display_path}::{chunk.virtual_filename}",
                    virtual_filename=chunk.virtual_filename,
                    storage_key=ckey,
                    line_start=chunk.line_start,
                    line_end=chunk.line_end,
                    paragraph_index=chunk.paragraph_index,
                    context_heading=chunk.context_heading,
                    detected_language=chunk.detected_language,
                    moss_language=chunk.moss_language,
                    moss_eligible=chunk.moss_eligible,
                    exclusion_reason=chunk.exclusion_reason,
                    sha256=csha,
                    size_bytes=len(chunk_bytes),
                    line_count=len(chunk.code_text.splitlines()),
                )
                self.db.add(cb)
                self.db.flush()
                pending_mappings.append(
                    {
                        "kind": "code",
                        "record": cb,
                        "original_path": display_path,
                        "context_heading": chunk.context_heading,
                        "content_text": chunk.code_text,
                    }
                )

            for out_chunk in doc_ext.output_chunks:
                out_rec = ExtractedOutput(
                    submission_version_id=version.id,
                    exam_id=exam_id,
                    origin_type=f"{parsed_doc.document_type.upper()}_OUTPUT",
                    source_uploaded_file_id=source_uploaded_file_id,
                    source_archive_file_id=source_archive_file_id,
                    parsed_document_id=pdoc.id,
                    original_path=display_path,
                    content_text=out_chunk.output_text,
                    context_heading=out_chunk.context_heading,
                )
                self.db.add(out_rec)
                self.db.flush()
                pending_mappings.append(
                    {
                        "kind": "output",
                        "record": out_rec,
                        "original_path": display_path,
                        "context_heading": out_chunk.context_heading,
                        "content_text": out_chunk.output_text,
                    }
                )

    def process_submission_upload(
        self,
        *,
        exam_id: str,
        student_id: str,
        files: list[IncomingFilePayload],
        is_finalized: bool = True,
        proctr_submission_id: str | None = None,
    ) -> tuple[SubmissionVersion, SubmissionManifest]:
        """Validate, store, unpack, parse, map, and normalize a multi-file submission."""
        if not files:
            raise ValidationError("At least one submission file must be provided")

        self.exam_repo.get_exam(exam_id)
        # Files are only ever mapped to the exam's current questions, never to removed ones.
        questions = self.exam_repo.list_questions(exam_id, include_archived=False)
        submission = self.sub_repo.get_or_create_submission(
            exam_id=exam_id,
            student_id=student_id,
            proctr_submission_id=proctr_submission_id,
        )
        version = self.sub_repo.create_submission_version(
            submission=submission,
            is_finalized=is_finalized,
            proctr_submission_id=proctr_submission_id,
        )

        pending_mappings: list[dict] = []

        for f in files:
            validate_upload_size(
                len(f.content), self.settings.max_upload_file_bytes, f.filename
            )
            safe_name = sanitize_filename(f.filename, fallback="upload")
            _, ext = os.path.splitext(safe_name.lower())
            sha = compute_sha256(f.content)
            is_archive = ext in ARCHIVE_EXTENSIONS

            supported = True
            unsupported_reason: str | None = None
            if is_blocked_binary_extension(safe_name):
                supported = False
                unsupported_reason = f"Blocked executable/binary extension '{ext}'"
            elif ext not in (
                set(EXTENSION_LANGUAGE_MAP.keys())
                | DOCUMENT_EXTENSIONS
                | IMAGE_EXTENSIONS
                | ARCHIVE_EXTENSIONS
            ):
                supported = False
                unsupported_reason = f"Unsupported file format '{ext or 'none'}'"

            raw_key = f"ex/{exam_id[:16]}/sv/{version.id[:16]}/orig/{sha[:12]}_{safe_name}"
            self.storage.save_bytes(raw_key, f.content)

            uf = UploadedFile(
                submission_version_id=version.id,
                exam_id=exam_id,
                original_filename=f.filename,
                safe_filename=safe_name,
                storage_key=raw_key,
                mime_type=f.mime_type,
                extension=ext,
                size_bytes=len(f.content),
                sha256=sha,
                is_archive=is_archive,
                is_supported=supported,
                unsupported_reason=unsupported_reason,
            )
            self.db.add(uf)
            self.db.flush()

            if not supported:
                continue

            if is_archive:
                try:
                    arch_res = safely_extract_zip(f.content, settings=self.settings)
                except (SecurityViolationError, ValidationError) as exc:
                    self._record_error(
                        exam_id=exam_id,
                        submission_version_id=version.id,
                        stage="archive_extraction",
                        error_code=exc.error_code,
                        message=exc.message,
                    )
                    version.processing_status = "COMPLETED_WITH_ERRORS"
                    self.db.commit()
                    raise

                for entry in arch_res.entries:
                    entry_supported = entry.is_supported and (
                        entry.extension
                        in (
                            set(EXTENSION_LANGUAGE_MAP.keys())
                            | DOCUMENT_EXTENSIONS
                            | IMAGE_EXTENSIONS
                        )
                    )
                    entry_reason = entry.unsupported_reason
                    if entry.is_supported and not entry_supported:
                        entry_reason = (
                            f"Unsupported archive file format '{entry.extension or 'none'}'"
                        )

                    entry_key = (
                        f"ex/{exam_id[:16]}/sv/{version.id[:16]}/ar/"
                        f"{entry.sha256[:12]}_{sanitize_filename(entry.archive_member_path)}"
                    )
                    self.storage.save_bytes(entry_key, entry.content)
                    arch_rec = ExtractedArchiveFile(
                        uploaded_file_id=uf.id,
                        submission_version_id=version.id,
                        exam_id=exam_id,
                        archive_member_path=entry.archive_member_path,
                        storage_key=entry_key,
                        extension=entry.extension,
                        size_bytes=entry.size_bytes,
                        sha256=entry.sha256,
                        is_supported=entry_supported,
                        unsupported_reason=entry_reason,
                        depth=entry.depth,
                    )
                    self.db.add(arch_rec)
                    self.db.flush()

                    if entry_supported:
                        self._ingest_single_leaf(
                            exam_id=exam_id,
                            student_id=student_id,
                            version=version,
                            display_path=entry.archive_member_path,
                            extension=entry.extension,
                            raw_bytes=entry.content,
                            source_uploaded_file_id=uf.id,
                            source_archive_file_id=arch_rec.id,
                            origin_is_archive=True,
                            pending_mappings=pending_mappings,
                        )
            else:
                self._ingest_single_leaf(
                    exam_id=exam_id,
                    student_id=student_id,
                    version=version,
                    display_path=safe_name,
                    extension=ext,
                    raw_bytes=f.content,
                    source_uploaded_file_id=uf.id,
                    source_archive_file_id=None,
                    origin_is_archive=False,
                    pending_mappings=pending_mappings,
                )

        # Pass 1: Map code artifacts first so outputs can leverage cross-file references
        cross_ref_map: dict[str, str] = {}
        code_pending = [p for p in pending_mappings if p["kind"] == "code"]
        other_pending = [p for p in pending_mappings if p["kind"] != "code"]

        for item in code_pending:
            decision = map_artifact_to_question(
                original_path=item["original_path"],
                context_heading=item["context_heading"],
                content_text=item["content_text"],
                questions=questions,
            )
            cb = item["record"]
            if decision.question_id:
                cross_ref_map[os.path.basename(item["original_path"])] = decision.question_id
                cross_ref_map[cb.virtual_filename] = decision.question_id
            qmap = QuestionMapping(
                submission_version_id=version.id,
                exam_id=exam_id,
                question_id=decision.question_id,
                code_block_id=cb.id,
                confidence=decision.confidence,
                status=decision.status,
                evidence=decision.evidence,
            )
            self.db.add(qmap)

        for item in other_pending:
            decision = map_artifact_to_question(
                original_path=item["original_path"],
                context_heading=item["context_heading"],
                content_text=item["content_text"],
                questions=questions,
                cross_ref_map=cross_ref_map,
            )
            kwargs = {
                "submission_version_id": version.id,
                "exam_id": exam_id,
                "question_id": decision.question_id,
                "confidence": decision.confidence,
                "status": decision.status,
                "evidence": decision.evidence,
            }
            if item["kind"] == "output":
                kwargs["output_id"] = item["record"].id
            elif item["kind"] == "screenshot":
                kwargs["screenshot_id"] = item["record"].id
            self.db.add(QuestionMapping(**kwargs))

        self.db.flush()
        manifest = build_and_save_manifest(
            self.db, exam_id=exam_id, submission_version=version
        )
        version.processing_status = (
            "NEEDS_REVIEW" if manifest.requires_review else "PROCESSED"
        )
        self.db.commit()
        return version, manifest

    def resolve_question_mapping(
        self,
        *,
        exam_id: str,
        mapping_id: str,
        question_id: str | None,
        teacher_note: str | None = None,
        resolved_by: str = "teacher",
    ) -> QuestionMapping:
        """Allow teacher to resolve or correct an uncertain/unidentified mapping."""
        from datetime import datetime, timezone

        from sqlalchemy import select

        qmap = self.db.scalar(
            select(QuestionMapping).where(
                QuestionMapping.id == mapping_id, QuestionMapping.exam_id == exam_id
            )
        )
        if not qmap:
            from app.core.exceptions import NotFoundError

            raise NotFoundError(f"Mapping '{mapping_id}' not found in exam '{exam_id}'")

        if question_id:
            self.exam_repo.get_question(exam_id, question_id)
            qmap.question_id = question_id
            qmap.status = MappingStatus.TEACHER_CONFIRMED
            qmap.confidence = MappingConfidence.HIGH
        else:
            qmap.question_id = None
            qmap.status = MappingStatus.UNRESOLVED
            qmap.confidence = MappingConfidence.UNIDENTIFIED

        qmap.teacher_note = teacher_note
        qmap.resolved_by = resolved_by
        qmap.resolved_at = datetime.now(timezone.utc)
        self.db.flush()

        version = self.db.get(SubmissionVersion, qmap.submission_version_id)
        if version:
            manifest = build_and_save_manifest(
                self.db, exam_id=exam_id, submission_version=version
            )
            version.processing_status = (
                "NEEDS_REVIEW" if manifest.requires_review else "PROCESSED"
            )
        self.db.commit()
        return qmap

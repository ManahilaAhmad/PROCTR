"""Builds and persists canonical submission manifests with full traceability."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.database.models.enums import MappingConfidence, MappingStatus
from app.database.models.submission import SubmissionManifest, SubmissionVersion
from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository


def build_and_save_manifest(
    db: Session,
    *,
    exam_id: str,
    submission_version: SubmissionVersion,
) -> SubmissionManifest:
    """Assemble and upsert the canonical SubmissionManifest for a submission version."""
    exam_repo = ExamRepository(db)
    sub_repo = SubmissionRepository(db)
    det_repo = DetectionRepository(db)

    exam = exam_repo.get_exam(exam_id)
    questions = {q.id: q for q in exam_repo.list_questions(exam_id)}

    uploads = sub_repo.list_version_uploads(submission_version.id)
    archive_files = sub_repo.list_version_archive_files(submission_version.id)
    parsed_docs = sub_repo.list_version_parsed_docs(submission_version.id)
    code_blocks = sub_repo.list_version_code_blocks(submission_version.id)
    outputs = sub_repo.list_version_outputs(submission_version.id)
    screenshots = sub_repo.list_version_screenshots(submission_version.id)
    mappings = sub_repo.list_version_mappings(submission_version.id)
    errors = [
        e
        for e in det_repo.list_errors(exam_id)
        if e.submission_version_id == submission_version.id
    ]

    map_by_code = {m.code_block_id: m for m in mappings if m.code_block_id}
    map_by_output = {m.output_id: m for m in mappings if m.output_id}
    map_by_shot = {m.screenshot_id: m for m in mappings if m.screenshot_id}

    unsupported_files = [
        {
            "file_id": u.id,
            "original_path": u.original_filename,
            "reason": u.unsupported_reason or "Unsupported format",
        }
        for u in uploads
        if not u.is_supported
    ] + [
        {
            "archive_file_id": a.id,
            "original_path": a.archive_member_path,
            "reason": a.unsupported_reason or "Unsupported format inside archive",
        }
        for a in archive_files
        if not a.is_supported
    ]

    code_items_payload: list[dict] = []
    detected_languages: set[str] = set()
    questions_mapped: set[str] = set()
    requires_review = False

    for cb in code_blocks:
        if cb.detected_language:
            detected_languages.add(cb.detected_language)
        m = map_by_code.get(cb.id)
        qid = m.question_id if m else None
        qnum = questions[qid].question_number if qid and qid in questions else None
        if qid:
            questions_mapped.add(qid)
        if m and m.status in {MappingStatus.NEEDS_REVIEW, MappingStatus.UNRESOLVED}:
            requires_review = True
        if m and m.confidence in {MappingConfidence.UNCERTAIN, MappingConfidence.UNIDENTIFIED}:
            requires_review = True
        code_items_payload.append(
            {
                "code_block_id": cb.id,
                "origin_type": cb.origin_type.value,
                "original_path": cb.original_path,
                "virtual_filename": cb.virtual_filename,
                "storage_key": cb.storage_key,
                "detected_language": cb.detected_language,
                "moss_language": cb.moss_language,
                "moss_eligible": cb.moss_eligible,
                "exclusion_reason": cb.exclusion_reason,
                "line_count": cb.line_count,
                "mapped_question_id": qid,
                "mapped_question_number": qnum,
                "mapping_id": m.id if m else None,
                "mapping_confidence": m.confidence.value if m else "UNIDENTIFIED",
                "mapping_status": m.status.value if m else "UNRESOLVED",
                "mapping_evidence": m.evidence if m else [],
            }
        )

    outputs_payload: list[dict] = []
    for out in outputs:
        m = map_by_output.get(out.id)
        qid = m.question_id if m else None
        outputs_payload.append(
            {
                "output_id": out.id,
                "origin_type": out.origin_type,
                "original_path": out.original_path,
                "context_heading": out.context_heading,
                "preview": out.content_text[:300],
                "mapped_question_id": qid,
                "mapping_confidence": m.confidence.value if m else "UNIDENTIFIED",
                "mapping_status": m.status.value if m else "UNRESOLVED",
            }
        )

    screenshots_payload: list[dict] = []
    for sc in screenshots:
        m = map_by_shot.get(sc.id)
        screenshots_payload.append(
            {
                "screenshot_id": sc.id,
                "original_path": sc.original_path,
                "storage_key": sc.storage_key,
                "ocr_status": sc.ocr_status,
                "ocr_text_preview": (sc.ocr_text or "")[:300],
                "mapped_question_id": m.question_id if m else None,
                "mapping_confidence": m.confidence.value if m else "UNIDENTIFIED",
            }
        )

    summary = {
        "original_upload_count": len(uploads),
        "extracted_archive_entries": len(archive_files),
        "parsed_documents_count": len(parsed_docs),
        "total_code_blocks": len(code_blocks),
        "moss_eligible_code_blocks": sum(1 for c in code_blocks if c.moss_eligible),
        "extracted_outputs_count": len(outputs),
        "screenshots_count": len(screenshots),
        "unsupported_files_count": len(unsupported_files),
        "detected_languages": sorted(detected_languages),
        "questions_mapped_ids": sorted(questions_mapped),
        "requires_teacher_review": requires_review,
        "processing_errors_count": len(errors),
    }

    manifest_json = {
        "manifest_version": "1.0",
        "exam_id": exam.id,
        "proctr_exam_id": exam.proctr_exam_id,
        "student_id": submission_version.student_id,
        "submission_id": submission_version.submission_id,
        "submission_version_id": submission_version.id,
        "version_number": submission_version.version_number,
        "is_finalized": submission_version.is_finalized,
        "original_uploads": [
            {
                "uploaded_file_id": u.id,
                "original_filename": u.original_filename,
                "safe_filename": u.safe_filename,
                "storage_key": u.storage_key,
                "sha256": u.sha256,
                "size_bytes": u.size_bytes,
                "is_archive": u.is_archive,
                "is_supported": u.is_supported,
            }
            for u in uploads
        ],
        "archive_entries": [
            {
                "archive_file_id": a.id,
                "uploaded_file_id": a.uploaded_file_id,
                "archive_member_path": a.archive_member_path,
                "storage_key": a.storage_key,
                "size_bytes": a.size_bytes,
                "is_supported": a.is_supported,
            }
            for a in archive_files
        ],
        "parsed_documents": [
            {
                "parsed_document_id": d.id,
                "document_type": d.document_type,
                "original_path": d.original_path,
                "extraction_method": d.extraction_method,
                "page_count": d.page_count,
                "errors": d.parse_errors,
            }
            for d in parsed_docs
        ],
        "extracted_code_blocks": code_items_payload,
        "extracted_outputs": outputs_payload,
        "screenshots": screenshots_payload,
        "unsupported_files": unsupported_files,
        "processing_errors": [
            {"stage": e.stage, "error_code": e.error_code, "message": e.message}
            for e in errors
        ],
        "summary": summary,
    }

    existing = sub_repo.get_manifest(exam_id, submission_version.id)
    if existing:
        existing.manifest_json = manifest_json
        existing.requires_review = requires_review
        existing.summary = summary
        db.flush()
        return existing

    manifest = SubmissionManifest(
        submission_version_id=submission_version.id,
        exam_id=exam_id,
        student_id=submission_version.student_id,
        manifest_json=manifest_json,
        requires_review=requires_review,
        summary=summary,
    )
    db.add(manifest)
    db.flush()
    return manifest

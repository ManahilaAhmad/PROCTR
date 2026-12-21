"""Service layer for examination creation, paper upload, extraction, confirmation, and base files."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.exceptions import DocumentProcessingError, ValidationError
from app.core.security import (
    compute_sha256,
    is_blocked_binary_extension,
    sanitize_filename,
)
from app.database.models.enums import ExamStatus, QuestionVerificationStatus
from app.database.models.exam import (
    Examination,
    ExaminationPaper,
    Question,
    QuestionBaseFile,
)
from app.database.repositories.exam_repo import ExamRepository
from app.examination.document_parser import parse_exam_paper_bytes
from app.examination.question_extractor import extract_questions_from_parsed_paper
from app.storage.interfaces import StorageBackend
from app.submissions.language_detector import detect_language


class QuestionManager:
    """Orchestrates exam paper preservation, automatic extraction, and teacher verification."""

    def __init__(self, db: Session, storage: StorageBackend) -> None:
        self.db = db
        self.storage = storage
        self.repo = ExamRepository(db)

    def upload_and_extract_paper(
        self,
        *,
        exam_id: str,
        filename: str,
        content: bytes,
        mime_type: str | None = None,
    ) -> tuple[ExaminationPaper, list[Question], list[str]]:
        exam = self.repo.get_exam(exam_id)
        safe_name = sanitize_filename(filename, fallback="exam_paper")
        if is_blocked_binary_extension(safe_name):
            raise ValidationError(f"Blocked file extension for '{filename}'")

        sha = compute_sha256(content)
        storage_key = f"exams/{exam_id}/papers/{sha[:12]}_{safe_name}"
        self.storage.save_bytes(storage_key, content)

        paper = ExaminationPaper(
            exam_id=exam_id,
            original_filename=safe_name,
            storage_key=storage_key,
            sha256=sha,
            mime_type=mime_type,
            size_bytes=len(content),
            extraction_status="PROCESSING",
        )
        self.repo.add_paper(paper)

        try:
            parsed = parse_exam_paper_bytes(safe_name, content)
            extracted_items, warnings = extract_questions_from_parsed_paper(parsed)
        except DocumentProcessingError as exc:
            paper.extraction_status = "FAILED"
            paper.extraction_errors = [exc.message]
            self.db.commit()
            raise

        # Store full extracted paper text for auditability
        text_key = f"exams/{exam_id}/papers/{paper.id}_extracted.txt"
        self.storage.save_bytes(text_key, parsed.full_text.encode("utf-8"))

        # Persist questions; link parent_question_id in a second pass
        new_questions: list[Question] = []
        number_to_question: dict[str, Question] = {}

        for item in extracted_items:
            q = Question(
                exam_id=exam_id,
                paper_id=paper.id,
                question_number=item.question_number,
                title=item.title,
                prompt_text=item.prompt_text,
                order_index=item.order_index,
                is_programming=item.is_programming,
                expected_language=item.expected_language,
                page_reference=item.page_reference,
                location_metadata=item.location_metadata,
                extraction_confidence=item.extraction_confidence,
                verification_status=QuestionVerificationStatus.DRAFT_EXTRACTED,
            )
            new_questions.append(q)
            number_to_question[item.question_number] = q

        saved_questions = self.repo.replace_draft_questions(exam_id, new_questions)
        for item in extracted_items:
            if item.parent_question_number and item.parent_question_number in number_to_question:
                child = number_to_question[item.question_number]
                parent = number_to_question[item.parent_question_number]
                child.parent_question_id = parent.id

        paper.extraction_status = "COMPLETED_WITH_WARNINGS" if warnings else "COMPLETED"
        paper.extraction_errors = warnings
        paper.extraction_summary = {
            "document_type": parsed.document_type,
            "extraction_method": parsed.extraction_method,
            "page_count": parsed.page_count,
            "extracted_questions_count": len(saved_questions),
            "extracted_text_storage_key": text_key,
        }
        if exam.status == ExamStatus.DRAFT:
            exam.status = ExamStatus.PAPER_UPLOADED

        self.db.commit()
        return paper, self.repo.list_questions(exam_id), warnings

    def confirm_questions(
        self,
        *,
        exam_id: str,
        questions_payload: list[dict],
        activate_exam: bool = True,
    ) -> list[Question]:
        """Allow teacher to edit, add, remove, and confirm final question list."""
        exam = self.repo.get_exam(exam_id)
        existing = {q.id: q for q in self.repo.list_questions(exam_id)}
        kept_ids: set[str] = set()

        for idx, qdata in enumerate(questions_payload, start=1):
            qid = qdata.get("id")
            if qid and qid in existing:
                q = existing[qid]
                q.question_number = qdata["question_number"]
                q.title = qdata["title"]
                q.prompt_text = qdata.get("prompt_text", "")
                q.order_index = qdata.get("order_index", idx)
                q.is_programming = qdata.get("is_programming", True)
                q.expected_language = qdata.get("expected_language")
                q.proctr_question_id = qdata.get("proctr_question_id", q.proctr_question_id)
                q.verification_status = QuestionVerificationStatus.CONFIRMED
                kept_ids.add(qid)
            else:
                q = Question(
                    exam_id=exam_id,
                    question_number=qdata["question_number"],
                    title=qdata["title"],
                    prompt_text=qdata.get("prompt_text", ""),
                    order_index=qdata.get("order_index", idx),
                    is_programming=qdata.get("is_programming", True),
                    expected_language=qdata.get("expected_language"),
                    proctr_question_id=qdata.get("proctr_question_id"),
                    extraction_confidence="HIGH",
                    verification_status=QuestionVerificationStatus.CONFIRMED,
                )
                self.repo.add_question(q)
                kept_ids.add(q.id)

        # Remove deleted questions
        for qid, q in existing.items():
            if qid not in kept_ids:
                self.db.delete(q)

        if activate_exam and exam.status in {ExamStatus.DRAFT, ExamStatus.PAPER_UPLOADED}:
            exam.status = ExamStatus.ACTIVE

        self.db.commit()
        return self.repo.list_questions(exam_id)

    def add_base_file(
        self,
        *,
        exam_id: str,
        filename: str,
        content: bytes,
        question_id: str | None = None,
    ) -> QuestionBaseFile:
        self.repo.get_exam(exam_id)
        if question_id:
            self.repo.get_question(exam_id, question_id)

        safe_name = sanitize_filename(filename, fallback="base_code.txt")
        text_preview = content.decode("utf-8", errors="replace")
        lang_info = detect_language(safe_name, text_preview)
        sha = compute_sha256(content)
        storage_key = f"exams/{exam_id}/base_files/{sha[:12]}_{safe_name}"
        self.storage.save_bytes(storage_key, content)

        base_file = QuestionBaseFile(
            exam_id=exam_id,
            question_id=question_id,
            original_filename=safe_name,
            storage_key=storage_key,
            detected_language=lang_info.canonical_language,
            moss_language=lang_info.moss_language,
            sha256=sha,
            size_bytes=len(content),
        )
        self.repo.add_base_file(base_file)
        self.db.commit()
        return base_file

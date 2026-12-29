"""Prepares question-wise MOSS submission groups from mapped finalized submissions."""

from __future__ import annotations

from collections import defaultdict

from sqlalchemy.orm import Session

from app.database.models.enums import MappingStatus
from app.database.models.exam import Question, QuestionBaseFile
from app.database.models.submission import ExtractedCodeBlock, SubmissionVersion
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository


def collect_question_wise_batches(
    db: Session,
    *,
    exam_id: str,
    finalized_versions: list[SubmissionVersion],
) -> list[tuple[Question, str, list[tuple[str, str, ExtractedCodeBlock, str | None]], list[QuestionBaseFile]]]:
    """Group mapped MOSS-eligible code blocks by (question, moss_language)."""
    exam_repo = ExamRepository(db)
    sub_repo = SubmissionRepository(db)

    # Removed (archived) questions get no new question-wise run; files mapped to them earlier
    # are still compared in the exam-wide run, and their past results are kept.
    questions = exam_repo.list_questions(exam_id, include_archived=False)
    question_by_id = {q.id: q for q in questions}
    batches: dict[tuple[str, str], list[tuple[str, str, ExtractedCodeBlock, str | None]]] = defaultdict(list)

    for version in finalized_versions:
        blocks = {cb.id: cb for cb in sub_repo.list_version_code_blocks(version.id)}
        mappings = sub_repo.list_version_mappings(version.id)
        for qmap in mappings:
            if not qmap.code_block_id or not qmap.question_id:
                continue
            if qmap.status not in {MappingStatus.AUTO_MAPPED, MappingStatus.TEACHER_CONFIRMED}:
                continue
            cb = blocks.get(qmap.code_block_id)
            if not cb or not cb.moss_eligible or not cb.moss_language:
                continue
            if qmap.question_id not in question_by_id:
                continue
            batches[(qmap.question_id, cb.moss_language)].append(
                (version.student_id, version.id, cb, qmap.question_id)
            )

    prepared = []
    for (qid, moss_lang), items in batches.items():
        q = question_by_id[qid]
        all_base = exam_repo.list_base_files(exam_id, question_id=qid)
        matching_base = [
            bf for bf in all_base if bf.moss_language is None or bf.moss_language == moss_lang
        ]
        prepared.append((q, moss_lang, items, matching_base))
    return prepared

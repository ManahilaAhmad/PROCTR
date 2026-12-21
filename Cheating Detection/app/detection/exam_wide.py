"""Prepares entire-examination MOSS submission batches preserving question traceability."""

from __future__ import annotations

from collections import defaultdict

from sqlalchemy.orm import Session

from app.database.models.enums import MappingStatus
from app.database.models.exam import QuestionBaseFile
from app.database.models.submission import ExtractedCodeBlock, SubmissionVersion
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository


def collect_exam_wide_batches(
    db: Session,
    *,
    exam_id: str,
    finalized_versions: list[SubmissionVersion],
) -> list[tuple[str, list[tuple[str, str, ExtractedCodeBlock, str | None]], list[QuestionBaseFile]]]:
    """Group all MOSS-eligible source files across the entire exam by moss_language."""
    exam_repo = ExamRepository(db)
    sub_repo = SubmissionRepository(db)

    batches: dict[str, list[tuple[str, str, ExtractedCodeBlock, str | None]]] = defaultdict(list)

    for version in finalized_versions:
        blocks = sub_repo.list_version_code_blocks(version.id)
        mappings = sub_repo.list_version_mappings(version.id)
        map_by_cb = {m.code_block_id: m for m in mappings if m.code_block_id}

        for cb in blocks:
            if not cb.moss_eligible or not cb.moss_language:
                continue
            qmap = map_by_cb.get(cb.id)
            qid = (
                qmap.question_id
                if qmap
                and qmap.question_id
                and qmap.status in {MappingStatus.AUTO_MAPPED, MappingStatus.TEACHER_CONFIRMED}
                else None
            )
            batches[cb.moss_language].append((version.student_id, version.id, cb, qid))

    all_base = exam_repo.list_base_files(exam_id)
    prepared = []
    for moss_lang, items in batches.items():
        matching_base = [
            bf for bf in all_base if bf.moss_language is None or bf.moss_language == moss_lang
        ]
        prepared.append((moss_lang, items, matching_base))
    return prepared

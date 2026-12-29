"""Stages anonymized student source files and base files for the official MOSS script."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path

from app.core.security import generate_opaque_student_alias, sanitize_filename
from app.database.models.exam import QuestionBaseFile
from app.database.models.submission import ExtractedCodeBlock
from app.storage.interfaces import StorageBackend


@dataclass
class StagedFileRef:
    code_block_id: str
    student_id: str
    submission_version_id: str
    question_id: str | None
    opaque_alias: str
    relative_path: str  # POSIX path relative to staging_dir, e.g. stu_001_ab12cd34/q1/main.py
    original_path: str


@dataclass
class StagedMossJob:
    staging_dir: Path
    moss_language: str
    use_directory_mode: bool
    base_file_rel_paths: list[str] = field(default_factory=list)
    student_file_rel_paths: list[str] = field(default_factory=list)
    alias_to_student: dict[str, dict] = field(default_factory=dict)
    path_to_file_ref: dict[str, StagedFileRef] = field(default_factory=dict)
    skipped_files: list[dict] = field(default_factory=list)


def stage_moss_submission(
    *,
    staging_dir: Path,
    moss_language: str,
    student_blocks: list[tuple[str, str, ExtractedCodeBlock, str | None]],
    base_files: list[QuestionBaseFile],
    storage: StorageBackend,
) -> StagedMossJob:
    """
    Materialize anonymized student code files and base files into staging_dir.

    student_blocks: list of (student_id, submission_version_id, ExtractedCodeBlock, question_id)
    """
    staging_dir.mkdir(parents=True, exist_ok=True)
    staged = StagedMossJob(
        staging_dir=staging_dir,
        moss_language=moss_language,
        use_directory_mode=True,
    )

    # 1. Stage instructor base files (-b)
    base_dir = staging_dir / "_base"
    for idx, bf in enumerate(base_files, start=1):
        raw = storage.read_bytes(bf.storage_key)
        if not raw.strip():
            continue
        safe_name = sanitize_filename(bf.original_filename, f"base_{idx}.txt")
        rel_posix = f"_base/{idx}_{safe_name}"
        dest = staging_dir / rel_posix
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(raw)
        staged.base_file_rel_paths.append(rel_posix)

    # 2. Group student blocks by (student_id, submission_version_id) with opaque aliases
    student_order: list[tuple[str, str]] = []
    seen_students: dict[tuple[str, str], str] = {}

    for student_id, version_id, cb, qid in student_blocks:
        raw = storage.read_bytes(cb.storage_key)
        # Official Perl moss script uses `-T $file`, which fails on empty (0-byte) files
        if not raw.strip():
            staged.skipped_files.append(
                {
                    "code_block_id": cb.id,
                    "original_path": cb.original_path,
                    "reason": "File is empty or whitespace-only (rejected by MOSS -T check)",
                }
            )
            continue

        key = (student_id, version_id)
        if key not in seen_students:
            alias = generate_opaque_student_alias(student_id, len(student_order) + 1)
            seen_students[key] = alias
            student_order.append(key)
            staged.alias_to_student[alias] = {
                "student_id": student_id,
                "submission_version_id": version_id,
                "files": [],
            }

        alias = seen_students[key]
        q_bucket = f"q_{qid[:12]}" if qid else "unmapped"
        safe_name = sanitize_filename(cb.virtual_filename, f"{cb.id}.txt")
        rel_posix = f"{alias}/{q_bucket}/{cb.id[:8]}_{safe_name}"
        dest = staging_dir / rel_posix
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(raw)

        fref = StagedFileRef(
            code_block_id=cb.id,
            student_id=student_id,
            submission_version_id=version_id,
            question_id=qid,
            opaque_alias=alias,
            relative_path=rel_posix,
            original_path=cb.original_path,
        )
        staged.student_file_rel_paths.append(rel_posix)
        staged.path_to_file_ref[rel_posix] = fref
        staged.alias_to_student[alias]["files"].append(
            {
                "code_block_id": cb.id,
                "virtual_path": rel_posix,
                "original_path": cb.original_path,
                "question_id": qid,
            }
        )

    return staged

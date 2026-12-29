"""Security utilities: filename sanitization, path containment, hashing, upload validation."""

from __future__ import annotations

import hashlib
import os
import re
import uuid
from pathlib import Path, PurePosixPath

from app.core.exceptions import SecurityViolationError, ValidationError

SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")

# Explicitly blocked executable / dangerous extensions
BLOCKED_EXTENSIONS: frozenset[str] = frozenset(
    {
        ".exe",
        ".dll",
        ".so",
        ".dylib",
        ".bat",
        ".cmd",
        ".ps1",
        ".sh",
        ".msi",
        ".com",
        ".scr",
        ".pif",
        ".vbs",
        ".jar",
        ".class",
        ".o",
        ".obj",
        ".a",
        ".out",
        ".bin",
        ".elf",
    }
)


def compute_sha256(data: bytes) -> str:
    """Return hex SHA-256 digest of raw bytes."""
    return hashlib.sha256(data).hexdigest()


def sanitize_filename(filename: str, fallback: str = "file") -> str:
    """Strip directory components and unsafe characters while preserving extension."""
    if not filename:
        return fallback
    # Normalize Windows/POSIX separators before taking basename
    normalized = filename.replace("\\", "/").split("/")[-1].strip()
    if not normalized or normalized in {".", ".."}:
        return fallback
    stem, ext = os.path.splitext(normalized)
    safe_stem = SAFE_FILENAME_RE.sub("_", stem).strip("._") or fallback
    safe_ext = SAFE_FILENAME_RE.sub("", ext.lower())
    return f"{safe_stem[:120]}{safe_ext[:20]}"


def sanitize_archive_member_path(member_path: str) -> str:
    """Validate and normalize a ZIP entry path, blocking traversal and absolute paths."""
    if not member_path or "\x00" in member_path:
        raise SecurityViolationError("Invalid archive member path (empty or null byte)")

    unix_path = member_path.replace("\\", "/")
    if unix_path.startswith("/") or re.match(r"^[A-Za-z]:", unix_path):
        raise SecurityViolationError(f"Absolute path blocked in archive: {member_path}")

    parts = PurePosixPath(unix_path).parts
    clean_parts: list[str] = []
    for part in parts:
        if part in {"", "."}:
            continue
        if part == "..":
            raise SecurityViolationError(f"Path traversal blocked in archive: {member_path}")
        clean_parts.append(SAFE_FILENAME_RE.sub("_", part)[:120] or "_")

    if not clean_parts:
        raise SecurityViolationError(f"Invalid archive member path: {member_path}")
    return "/".join(clean_parts)


def ensure_within_directory(base_dir: Path, target_path: Path) -> Path:
    """Resolve target_path and verify it stays strictly within base_dir."""
    base_resolved = base_dir.resolve()
    target_resolved = target_path.resolve()
    try:
        target_resolved.relative_to(base_resolved)
    except ValueError as exc:
        raise SecurityViolationError(
            f"Path escapes allowed storage boundary: {target_path}"
        ) from exc
    return target_resolved


def validate_upload_size(size_bytes: int, max_bytes: int, filename: str) -> None:
    """Enforce per-file upload size limit."""
    if size_bytes < 0:
        raise ValidationError(f"Invalid file size for {filename}")
    if size_bytes > max_bytes:
        raise ValidationError(
            f"File '{filename}' ({size_bytes} bytes) exceeds maximum allowed size of {max_bytes} bytes"
        )


def is_blocked_binary_extension(filename: str) -> bool:
    """Return True if file has an explicitly blocked executable/binary extension."""
    _, ext = os.path.splitext(filename.lower())
    return ext in BLOCKED_EXTENSIONS


def has_null_bytes_text_check(data: bytes, sample_len: int = 8192) -> bool:
    """Check if a byte sample looks binary due to embedded null bytes."""
    return b"\x00" in data[:sample_len]


def generate_opaque_student_alias(student_id: str, index: int) -> str:
    """Generate a non-PII pseudonym for external MOSS submissions."""
    digest = hashlib.sha256(student_id.encode("utf-8")).hexdigest()[:8]
    return f"stu_{index:03d}_{digest}"


def generate_internal_id(prefix: str) -> str:
    """Generate a stable prefixed UUID4 string identifier."""
    return f"{prefix}_{uuid.uuid4().hex}"

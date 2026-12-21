"""Safe ZIP archive extraction protecting against path traversal and zip bombs."""

from __future__ import annotations

import io
import os
import zipfile
from dataclasses import dataclass, field

from app.core.config import Settings
from app.core.exceptions import SecurityViolationError, ValidationError
from app.core.security import (
    compute_sha256,
    is_blocked_binary_extension,
    sanitize_archive_member_path,
)


@dataclass
class ExtractedZipEntry:
    archive_member_path: str
    content: bytes
    extension: str
    size_bytes: int
    sha256: str
    depth: int
    is_supported: bool
    unsupported_reason: str | None = None


@dataclass
class ArchiveExtractionResult:
    entries: list[ExtractedZipEntry] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)


def _read_zip_entry_bounded(
    zf: zipfile.ZipFile,
    info: zipfile.ZipInfo,
    remaining_budget: int,
    max_ratio: int,
) -> bytes:
    """Stream-read a ZIP entry while strictly enforcing uncompressed byte limits."""
    chunks: list[bytes] = []
    total_read = 0
    with zf.open(info, "r") as stream:
        while True:
            chunk = stream.read(65536)
            if not chunk:
                break
            total_read += len(chunk)
            if total_read > remaining_budget:
                raise SecurityViolationError(
                    "Archive exceeds maximum allowed total uncompressed size (possible zip bomb)"
                )
            if info.compress_size > 0 and (total_read / info.compress_size) > max_ratio and total_read > 1024 * 1024:
                raise SecurityViolationError(
                    f"Archive entry '{info.filename}' exceeds compression ratio limit ({max_ratio}x)"
                )
            chunks.append(chunk)
    return b"".join(chunks)


def safely_extract_zip(
    zip_bytes: bytes,
    *,
    settings: Settings,
    prefix: str = "",
    depth: int = 1,
    total_uncompressed_so_far: int = 0,
    total_entries_so_far: int = 0,
) -> ArchiveExtractionResult:
    """Recursively unpack a ZIP archive with traversal, depth, count, and size safeguards."""
    if depth > settings.max_zip_depth:
        raise SecurityViolationError(
            f"Archive nesting depth {depth} exceeds maximum allowed depth {settings.max_zip_depth}"
        )

    result = ArchiveExtractionResult()
    try:
        zf = zipfile.ZipFile(io.BytesIO(zip_bytes), "r")
    except zipfile.BadZipFile as exc:
        raise ValidationError(f"Invalid or corrupted ZIP archive: {exc}") from exc

    running_bytes = total_uncompressed_so_far
    running_count = total_entries_so_far

    with zf:
        for info in zf.infolist():
            if info.is_dir():
                continue

            # Block Unix symlinks (mode 0120000 in external_attr >> 16)
            unix_mode = (info.external_attr >> 16) & 0o170000
            if unix_mode == 0o120000:
                raise SecurityViolationError(
                    f"Symbolic link blocked inside archive: {info.filename}"
                )

            safe_rel = sanitize_archive_member_path(info.filename)
            # Skip macOS metadata clutter without crashing
            if safe_rel.startswith("__MACOSX/") or safe_rel.endswith(".DS_Store"):
                continue

            running_count += 1
            if running_count > settings.max_zip_entry_count:
                raise SecurityViolationError(
                    f"Archive exceeds maximum entry count ({settings.max_zip_entry_count})"
                )

            remaining = settings.max_zip_uncompressed_bytes - running_bytes
            data = _read_zip_entry_bounded(
                zf, info, remaining_budget=remaining, max_ratio=settings.max_zip_compression_ratio
            )
            running_bytes += len(data)

            full_member_path = f"{prefix}/{safe_rel}".lstrip("/") if prefix else safe_rel
            _, ext = os.path.splitext(safe_rel.lower())

            if ext == ".zip":
                nested = safely_extract_zip(
                    data,
                    settings=settings,
                    prefix=full_member_path,
                    depth=depth + 1,
                    total_uncompressed_so_far=running_bytes,
                    total_entries_so_far=running_count,
                )
                result.entries.extend(nested.entries)
                result.errors.extend(nested.errors)
                continue

            supported = True
            reason: str | None = None
            if is_blocked_binary_extension(safe_rel):
                supported = False
                reason = f"Blocked binary/executable file type '{ext}'"

            result.entries.append(
                ExtractedZipEntry(
                    archive_member_path=full_member_path,
                    content=data,
                    extension=ext,
                    size_bytes=len(data),
                    sha256=compute_sha256(data),
                    depth=depth,
                    is_supported=supported,
                    unsupported_reason=reason,
                )
            )

    return result

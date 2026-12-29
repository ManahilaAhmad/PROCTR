"""MOSS language validation and mapping helpers."""

from __future__ import annotations

from app.submissions.language_detector import MOSS_SUPPORTED_LANGUAGES


def is_moss_supported_language(moss_lang: str | None) -> bool:
    if not moss_lang:
        return False
    return moss_lang.lower() in MOSS_SUPPORTED_LANGUAGES

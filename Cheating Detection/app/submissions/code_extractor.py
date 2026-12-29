"""Separates embedded source code blocks from program outputs inside student documents."""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from app.submissions.document_parser import ParsedSubmissionDocument, SubmissionDocSegment
from app.submissions.language_detector import (
    infer_language_from_content,
    virtual_extension_for_language,
)

QUESTION_HEADING_RE = re.compile(
    r"^(?:question|q\.?|problem|task|exercise|part|section)\s*#?\s*([A-Za-z0-9()._-]+)\b(.*)$",
    re.IGNORECASE,
)

SECTION_MARKER_CODE_RE = re.compile(
    r"^(?:source\s*code|code|solution|program|implementation)\s*[:\-–—]?\s*(.*)$",
    re.IGNORECASE,
)

SECTION_MARKER_OUTPUT_RE = re.compile(
    r"^(?:program\s*output|sample\s*output|output|result|console\s*output|execution\s*output)\s*[:\-–—]?\s*(.*)$",
    re.IGNORECASE,
)

FENCE_OPEN_RE = re.compile(r"^```([A-Za-z0-9_+#.-]*)\s*$")
FENCE_CLOSE_RE = re.compile(r"^```\s*$")

CODE_LINE_INDICATORS = (
    re.compile(r"^\s*#include\s*[<\"].+[>\"]"),
    re.compile(r"^\s*(?:using\s+namespace\s+\w+|import\s+\w+|from\s+\w+\s+import\b|package\s+[\w.]+;)"),
    re.compile(r"^\s*(?:public|private|protected)?\s*(?:static\s+)?(?:class|struct|interface)\s+\w+"),
    re.compile(r"^\s*(?:def|function)\s+\w+\s*\(.*\)\s*[:{]?"),
    re.compile(r"^\s*(?:int|void|double|float|char|bool|string|std::string|let|const|var)\s+\w+.*[{;=)]"),
    re.compile(r"^\s*(?:for|while|if|else\s+if|switch|return)\b.*[({:;]"),
    re.compile(r"^\s*(?:cout\s*<<|cin\s*>>|printf\s*\(|scanf\s*\(|System\.out\.|Console\.Write|console\.log|print\s*\()"),
    re.compile(r"^\s*[{}];?\s*$"),
    re.compile(r"^\s*(?://|/\*|\*/).*"),
)


@dataclass
class ExtractedCodeChunk:
    code_text: str
    virtual_filename: str
    detected_language: str | None
    moss_language: str | None
    moss_eligible: bool
    exclusion_reason: str | None
    context_heading: str | None
    paragraph_index: int | None
    line_start: int | None
    line_end: int | None


@dataclass
class ExtractedOutputChunk:
    output_text: str
    context_heading: str | None
    source_label: str


@dataclass
class DocumentExtractionResult:
    code_chunks: list[ExtractedCodeChunk] = field(default_factory=list)
    output_chunks: list[ExtractedOutputChunk] = field(default_factory=list)


def _looks_like_code_line(line: str) -> bool:
    s = line.strip()
    if not s:
        return False
    return any(pat.search(s) for pat in CODE_LINE_INDICATORS)


def _is_output_document_filename(filename: str) -> bool:
    lower = filename.lower()
    return any(tok in lower for tok in ("output", "outputs", "result", "results", "console"))


def extract_code_and_outputs(
    *,
    filename: str,
    parsed_doc: ParsedSubmissionDocument,
) -> DocumentExtractionResult:
    """Segment a parsed student document into code chunks and contextual output chunks."""
    result = DocumentExtractionResult()
    doc_is_outputs_file = _is_output_document_filename(filename)

    current_heading: str | None = None
    active_mode: str = "output" if doc_is_outputs_file else "prose"
    in_fence = False
    fence_lang: str | None = None

    code_buffer: list[str] = []
    code_start_para: int | None = None
    code_start_line: int | None = None
    code_end_line: int | None = None
    code_heading: str | None = None
    code_hint: str | None = None

    output_buffer: list[str] = []
    output_heading: str | None = None

    def _flush_code() -> None:
        nonlocal code_buffer, code_start_para, code_start_line, code_end_line, code_heading, code_hint
        text = "\n".join(code_buffer).strip()
        code_buffer = []
        if not text:
            return
        # Guard against single short prose line accidentally classified
        lines = [ln for ln in text.splitlines() if ln.strip()]
        canon_lang, moss_lang = infer_language_from_content(text, hint_language=code_hint)
        if not canon_lang and len(lines) < 2:
            code_start_para = None
            code_hint = None
            return

        idx = len(result.code_chunks) + 1
        ext = virtual_extension_for_language(canon_lang)
        base_stem = re.sub(r"[^A-Za-z0-9._-]+", "_", filename)
        virtual_name = f"{base_stem}__block{idx}{ext}"
        eligible = moss_lang is not None
        reason = (
            None
            if eligible
            else (
                f"Language '{canon_lang}' is not supported by Stanford MOSS"
                if canon_lang
                else "Could not identify a MOSS-supported programming language for extracted block"
            )
        )
        result.code_chunks.append(
            ExtractedCodeChunk(
                code_text=text,
                virtual_filename=virtual_name,
                detected_language=canon_lang,
                moss_language=moss_lang,
                moss_eligible=eligible,
                exclusion_reason=reason,
                context_heading=code_heading or current_heading,
                paragraph_index=code_start_para,
                line_start=code_start_line,
                line_end=code_end_line,
            )
        )
        code_start_para = None
        code_start_line = None
        code_end_line = None
        code_heading = None
        code_hint = None

    def _flush_output() -> None:
        nonlocal output_buffer, output_heading
        text = "\n".join(output_buffer).strip()
        output_buffer = []
        if text:
            result.output_chunks.append(
                ExtractedOutputChunk(
                    output_text=text,
                    context_heading=output_heading or current_heading,
                    source_label=filename,
                )
            )
        output_heading = None

    def _append_code_line(seg: SubmissionDocSegment, text: str, hint: str | None = None) -> None:
        nonlocal code_start_para, code_start_line, code_end_line, code_heading, code_hint
        if not code_buffer:
            code_start_para = seg.paragraph_index
            code_start_line = seg.line_start
            code_heading = current_heading
        code_end_line = seg.line_end or code_end_line
        if hint and not code_hint:
            code_hint = hint
        code_buffer.append(text)

    for seg in parsed_doc.segments:
        raw_lines = seg.text.splitlines() if "\n" in seg.text else [seg.text]
        for line in raw_lines:
            stripped = line.strip()
            if not stripped:
                continue

            # Markdown fenced blocks
            if not in_fence:
                m_open = FENCE_OPEN_RE.match(stripped)
                if m_open:
                    _flush_output()
                    _flush_code()
                    in_fence = True
                    fence_lang = m_open.group(1).strip() or None
                    active_mode = "code"
                    continue
            else:
                if FENCE_CLOSE_RE.match(stripped):
                    in_fence = False
                    _flush_code()
                    fence_lang = None
                    active_mode = "output" if doc_is_outputs_file else "prose"
                    continue
                _append_code_line(seg, line, hint=fence_lang)
                continue

            # Explicit question heading resets context
            if seg.kind == "heading" or QUESTION_HEADING_RE.match(stripped):
                _flush_code()
                _flush_output()
                current_heading = stripped[:200]
                active_mode = "output" if doc_is_outputs_file else "prose"
                continue

            # Explicit Output / Result marker
            m_out = SECTION_MARKER_OUTPUT_RE.match(stripped)
            if m_out:
                _flush_code()
                _flush_output()
                active_mode = "output"
                output_heading = current_heading
                trailing = m_out.group(1).strip()
                if trailing:
                    output_buffer.append(trailing)
                continue

            # Explicit Code / Solution marker (unless document is strictly Outputs.docx)
            m_code = SECTION_MARKER_CODE_RE.match(stripped)
            if m_code and not doc_is_outputs_file:
                _flush_output()
                _flush_code()
                active_mode = "code"
                trailing = m_code.group(1).strip()
                if trailing and _looks_like_code_line(trailing):
                    _append_code_line(seg, trailing)
                continue

            if doc_is_outputs_file:
                output_heading = output_heading or current_heading
                output_buffer.append(stripped)
                continue

            # Monospace segment or syntactic code line
            if seg.kind == "code" or seg.is_monospace or _looks_like_code_line(line):
                if active_mode == "output":
                    _flush_output()
                active_mode = "code"
                _append_code_line(seg, line)
            elif active_mode == "code":
                # Keep short indented/comment/continuation lines inside active code block
                if line.startswith((" ", "\t")) or len(stripped) < 60 and not stripped.endswith("."):
                    _append_code_line(seg, line)
                else:
                    _flush_code()
                    active_mode = "prose"
            elif active_mode == "output":
                output_heading = output_heading or current_heading
                output_buffer.append(stripped)

    _flush_code()
    _flush_output()
    return result

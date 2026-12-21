"""Structured document parsing for student DOCX, PDF, and TXT submissions."""

from __future__ import annotations

import io
from dataclasses import dataclass, field

from docx import Document
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P
from docx.table import Table
from docx.text.paragraph import Paragraph

from app.core.exceptions import DocumentProcessingError
from app.examination.document_parser import (
    _is_paragraph_monospace,
    _iter_docx_body_items,
)
from app.examination.ocr import ocr_image_bytes


@dataclass
class SubmissionDocSegment:
    """Single ordered text/code/heading segment inside a student document."""

    text: str
    kind: str  # heading | code | prose
    heading_level: int | None = None
    page_number: int | None = None
    paragraph_index: int = 0
    line_start: int | None = None
    line_end: int | None = None
    is_monospace: bool = False
    code_hint_lang: str | None = None


@dataclass
class ParsedSubmissionDocument:
    document_type: str
    segments: list[SubmissionDocSegment] = field(default_factory=list)
    full_text: str = ""
    page_count: int = 1
    extraction_method: str = "native"
    errors: list[str] = field(default_factory=list)


def parse_student_docx(data: bytes) -> ParsedSubmissionDocument:
    """Parse DOCX student document preserving headings, monospace code blocks, and tables."""
    try:
        doc = Document(io.BytesIO(data))
    except Exception as exc:
        raise DocumentProcessingError(f"Malformed student DOCX file: {exc}") from exc

    segments: list[SubmissionDocSegment] = []
    idx = 0
    for item in _iter_docx_body_items(doc):
        if isinstance(item, Paragraph):
            raw_text = item.text
            if not raw_text or not raw_text.strip():
                continue
            style_name = (item.style.name or "") if item.style else ""
            lower_style = style_name.lower()
            is_mono = _is_paragraph_monospace(item)

            kind = "prose"
            heading_level: int | None = None
            if lower_style.startswith("heading") or lower_style in {"title", "subtitle"}:
                kind = "heading"
                parts = lower_style.split()
                heading_level = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 1
            elif is_mono:
                kind = "code"

            segments.append(
                SubmissionDocSegment(
                    text=raw_text.rstrip(),
                    kind=kind,
                    heading_level=heading_level,
                    paragraph_index=idx,
                    is_monospace=is_mono,
                )
            )
            idx += 1
        elif isinstance(item, Table):
            for row in item.rows:
                row_text = "\n".join(c.text.strip() for c in row.cells if c.text.strip())
                if row_text:
                    segments.append(
                        SubmissionDocSegment(
                            text=row_text,
                            kind="prose",
                            paragraph_index=idx,
                        )
                    )
                    idx += 1

    return ParsedSubmissionDocument(
        document_type="docx",
        segments=segments,
        full_text="\n".join(s.text for s in segments),
        page_count=1,
        extraction_method="docx_xml",
    )


def parse_student_pdf(data: bytes, ocr_min_chars: int = 20) -> ParsedSubmissionDocument:
    """Parse PDF student document with OCR fallback for scanned/image pages."""
    import fitz  # PyMuPDF

    try:
        pdf = fitz.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise DocumentProcessingError(f"Malformed student PDF file: {exc}") from exc

    segments: list[SubmissionDocSegment] = []
    errors: list[str] = []
    idx = 0
    text_pages = 0
    ocr_pages = 0

    try:
        page_count = pdf.page_count
        for pno in range(page_count):
            page = pdf.load_page(pno)
            txt = (page.get_text("text") or "").strip()
            if len("".join(txt.split())) >= ocr_min_chars:
                text_pages += 1
                for line_no, line in enumerate(txt.splitlines(), start=1):
                    if line.strip():
                        segments.append(
                            SubmissionDocSegment(
                                text=line.rstrip(),
                                kind="prose",
                                page_number=pno + 1,
                                paragraph_index=idx,
                                line_start=line_no,
                                line_end=line_no,
                            )
                        )
                        idx += 1
            else:
                pix = page.get_pixmap(dpi=200)
                ocr_res = ocr_image_bytes(pix.tobytes("png"))
                if ocr_res.status == "OK" and ocr_res.text:
                    ocr_pages += 1
                    for line_no, line in enumerate(ocr_res.text.splitlines(), start=1):
                        if line.strip():
                            segments.append(
                                SubmissionDocSegment(
                                    text=line.rstrip(),
                                    kind="prose",
                                    page_number=pno + 1,
                                    paragraph_index=idx,
                                    line_start=line_no,
                                    line_end=line_no,
                                )
                            )
                            idx += 1
                elif ocr_res.error:
                    errors.append(f"Page {pno + 1} OCR failed: {ocr_res.error}")
    finally:
        pdf.close()

    method = "hybrid" if text_pages and ocr_pages else ("ocr" if ocr_pages else "pdf_text")
    return ParsedSubmissionDocument(
        document_type="pdf",
        segments=segments,
        full_text="\n".join(s.text for s in segments),
        page_count=page_count,
        extraction_method=method,
        errors=errors,
    )


def parse_student_txt(data: bytes) -> ParsedSubmissionDocument:
    """Parse plain text or Markdown student document line by line."""
    text = data.decode("utf-8", errors="replace")
    segments: list[SubmissionDocSegment] = []
    for line_no, line in enumerate(text.splitlines(), start=1):
        if line.strip():
            segments.append(
                SubmissionDocSegment(
                    text=line.rstrip(),
                    kind="prose",
                    paragraph_index=line_no - 1,
                    line_start=line_no,
                    line_end=line_no,
                )
            )
    return ParsedSubmissionDocument(
        document_type="txt",
        segments=segments,
        full_text=text,
        page_count=1,
        extraction_method="utf8_text",
    )


def parse_student_document(filename: str, data: bytes) -> ParsedSubmissionDocument:
    lower = filename.lower()
    if lower.endswith(".docx"):
        return parse_student_docx(data)
    if lower.endswith(".pdf"):
        return parse_student_pdf(data)
    if lower.endswith(".txt") or lower.endswith(".md"):
        return parse_student_txt(data)
    raise DocumentProcessingError(f"Unsupported student document format: '{filename}'")

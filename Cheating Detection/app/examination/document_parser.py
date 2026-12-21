"""Exam paper document parser supporting DOCX, selectable PDF, and scanned PDF via OCR."""

from __future__ import annotations

import io
from dataclasses import dataclass, field
from typing import Iterator

from docx import Document
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P
from docx.table import Table
from docx.text.paragraph import Paragraph

from app.core.exceptions import DocumentProcessingError
from app.examination.ocr import ocr_image_bytes

MONOSPACE_FONTS = frozenset(
    {
        "courier",
        "courier new",
        "consolas",
        "lucida console",
        "menlo",
        "monaco",
        "dejavu sans mono",
        "fira code",
        "source code pro",
    }
)


@dataclass
class ParsedBlock:
    """Normalized structural block extracted from a DOCX or PDF document."""

    text: str
    kind: str = "paragraph"  # heading | paragraph | list_item | table_row | code
    heading_level: int | None = None
    page_number: int | None = None
    paragraph_index: int = 0
    is_monospace: bool = False


@dataclass
class ParsedPaperDocument:
    """Complete extracted representation of an uploaded examination paper."""

    document_type: str
    blocks: list[ParsedBlock] = field(default_factory=list)
    full_text: str = ""
    page_count: int = 1
    extraction_method: str = "native"
    errors: list[str] = field(default_factory=list)


def _iter_docx_body_items(doc: Document) -> Iterator[Paragraph | Table]:
    body = doc.element.body
    for child in body.iterchildren():
        if isinstance(child, CT_P):
            yield Paragraph(child, doc)
        elif isinstance(child, CT_Tbl):
            yield Table(child, doc)


def _is_paragraph_monospace(para: Paragraph) -> bool:
    style_name = (para.style.name or "").lower() if para.style else ""
    if "code" in style_name or "pre" in style_name:
        return True
    runs = [r for r in para.runs if r.text.strip()]
    if not runs:
        return False
    mono_count = 0
    for run in runs:
        font_name = (run.font.name or "").lower()
        if font_name in MONOSPACE_FONTS:
            mono_count += 1
    return mono_count == len(runs)


def _paragraph_has_numbering(para: Paragraph) -> bool:
    pPr = para._p.pPr
    return pPr is not None and pPr.numPr is not None


def parse_docx_paper(data: bytes) -> ParsedPaperDocument:
    """Extract ordered paragraphs, headings, numbered lists, and tables from a DOCX paper."""
    try:
        doc = Document(io.BytesIO(data))
    except Exception as exc:
        raise DocumentProcessingError(f"Malformed or unreadable DOCX file: {exc}") from exc

    blocks: list[ParsedBlock] = []
    idx = 0
    for item in _iter_docx_body_items(doc):
        if isinstance(item, Paragraph):
            text = item.text.strip()
            if not text:
                continue
            style_name = (item.style.name or "") if item.style else ""
            lower_style = style_name.lower()
            is_mono = _is_paragraph_monospace(item)
            heading_level: int | None = None
            kind = "paragraph"
            if lower_style.startswith("heading"):
                kind = "heading"
                parts = lower_style.split()
                if len(parts) > 1 and parts[1].isdigit():
                    heading_level = int(parts[1])
                else:
                    heading_level = 1
            elif lower_style in {"title", "subtitle"}:
                kind = "heading"
                heading_level = 1
            elif _paragraph_has_numbering(item) or "list" in lower_style:
                kind = "list_item"
            elif is_mono:
                kind = "code"

            blocks.append(
                ParsedBlock(
                    text=text,
                    kind=kind,
                    heading_level=heading_level,
                    page_number=None,
                    paragraph_index=idx,
                    is_monospace=is_mono,
                )
            )
            idx += 1
        elif isinstance(item, Table):
            for row in item.rows:
                cells = [c.text.strip().replace("\n", " ") for c in row.cells]
                row_text = " | ".join(c for c in cells if c)
                if row_text:
                    blocks.append(
                        ParsedBlock(
                            text=row_text,
                            kind="table_row",
                            paragraph_index=idx,
                        )
                    )
                    idx += 1

    full_text = "\n".join(b.text for b in blocks)
    return ParsedPaperDocument(
        document_type="docx",
        blocks=blocks,
        full_text=full_text,
        page_count=1,
        extraction_method="docx_xml",
    )


def parse_pdf_paper(data: bytes, ocr_min_chars_per_page: int = 25) -> ParsedPaperDocument:
    """Extract text from selectable PDF pages and fall back to OCR on scanned pages."""
    import fitz  # PyMuPDF

    try:
        pdf = fitz.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise DocumentProcessingError(f"Malformed or unreadable PDF file: {exc}") from exc

    blocks: list[ParsedBlock] = []
    errors: list[str] = []
    text_pages = 0
    ocr_pages = 0
    idx = 0

    try:
        page_count = pdf.page_count
        for page_num in range(page_count):
            page = pdf.load_page(page_num)
            raw_text = (page.get_text("text") or "").strip()
            non_ws = len("".join(raw_text.split()))
            if non_ws >= ocr_min_chars_per_page:
                text_pages += 1
                for line in raw_text.splitlines():
                    cleaned = line.strip()
                    if cleaned:
                        blocks.append(
                            ParsedBlock(
                                text=cleaned,
                                kind="paragraph",
                                page_number=page_num + 1,
                                paragraph_index=idx,
                            )
                        )
                        idx += 1
            else:
                # Render scanned page to PNG and run offline OCR
                pix = page.get_pixmap(dpi=200)
                ocr_res = ocr_image_bytes(pix.tobytes("png"))
                if ocr_res.status == "OK" and ocr_res.text:
                    ocr_pages += 1
                    for line in ocr_res.text.splitlines():
                        cleaned = line.strip()
                        if cleaned:
                            blocks.append(
                                ParsedBlock(
                                    text=cleaned,
                                    kind="paragraph",
                                    page_number=page_num + 1,
                                    paragraph_index=idx,
                                )
                            )
                            idx += 1
                elif ocr_res.status == "ERROR":
                    errors.append(
                        f"Page {page_num + 1} OCR failed ({ocr_res.engine}): {ocr_res.error}"
                    )
                else:
                    errors.append(f"Page {page_num + 1} contained no selectable or OCR text")
    finally:
        pdf.close()

    if text_pages > 0 and ocr_pages > 0:
        method = "hybrid"
    elif ocr_pages > 0:
        method = "ocr"
    else:
        method = "pdf_text"

    return ParsedPaperDocument(
        document_type="pdf",
        blocks=blocks,
        full_text="\n".join(b.text for b in blocks),
        page_count=page_count,
        extraction_method=method,
        errors=errors,
    )


def parse_exam_paper_bytes(filename: str, data: bytes) -> ParsedPaperDocument:
    """Dispatch DOCX or PDF exam paper parsing based on filename extension."""
    lower = filename.lower()
    if lower.endswith(".docx"):
        return parse_docx_paper(data)
    if lower.endswith(".pdf"):
        return parse_pdf_paper(data)
    raise DocumentProcessingError(
        f"Unsupported examination paper format for '{filename}'. Supported: .docx, .pdf"
    )

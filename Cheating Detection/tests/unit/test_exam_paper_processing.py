"""Tests for DOCX, selectable PDF, scanned PDF (OCR), nested questions, and malformed docs."""

from __future__ import annotations

import io

import fitz
import pytest
from docx import Document
from PIL import Image, ImageDraw

from app.core.exceptions import DocumentProcessingError
from app.examination.document_parser import parse_exam_paper_bytes
from app.examination.question_extractor import extract_questions_from_parsed_paper


def _make_docx_bytes(build_fn) -> bytes:
    doc = Document()
    build_fn(doc)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_docx_headings_and_nested_subquestions() -> None:
    def _build(doc: Document) -> None:
        doc.add_heading("Question 1: Sorting Algorithms", level=1)
        doc.add_paragraph("Write a Python program to sort an array.")
        doc.add_paragraph("Question 1(a) Implement merge sort in Python.")
        doc.add_paragraph("Question 1(b) Analyze time complexity.")
        doc.add_heading("Question 2: Binary Search", level=1)
        doc.add_paragraph("Implement binary search in C++ using iostream.")

    parsed = parse_exam_paper_bytes("midterm.docx", _make_docx_bytes(_build))
    items, warnings = extract_questions_from_parsed_paper(parsed)
    nums = [q.question_number for q in items]
    assert nums == ["1", "1(a)", "1(b)", "2"]
    assert items[1].parent_question_number == "1"
    assert items[3].expected_language == "cc"
    assert not warnings


def test_docx_numbered_and_table_formats() -> None:
    def _build(doc: Document) -> None:
        doc.add_paragraph("1. Write a Java program to reverse a linked list.")
        table = doc.add_table(rows=2, cols=2)
        table.cell(0, 0).text = "Problem 2"
        table.cell(0, 1).text = "Write a C function using printf to compute factorial."
        table.cell(1, 0).text = "Task 3"
        table.cell(1, 1).text = "Implement stack push and pop in Python."

    parsed = parse_exam_paper_bytes("lab.docx", _make_docx_bytes(_build))
    items, _ = extract_questions_from_parsed_paper(parsed)
    assert len(items) >= 2
    assert items[0].question_number == "1"
    assert items[0].expected_language == "java"


def test_selectable_pdf_extraction() -> None:
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_text(
        (50, 72),
        "Q1: Write a Python function to compute Fibonacci numbers.\n"
        "Q2: Write a C++ program using std::vector to find duplicates.",
    )
    pdf_bytes = pdf.tobytes()
    pdf.close()

    parsed = parse_exam_paper_bytes("exam.pdf", pdf_bytes)
    items, warnings = extract_questions_from_parsed_paper(parsed)
    assert [q.question_number for q in items] == ["1", "2"]
    assert items[0].page_reference == "page 1"
    assert not warnings


def test_scanned_pdf_ocr_extraction() -> None:
    # Create high-contrast synthetic scanned page image
    img = Image.new("RGB", (1000, 350), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.text((40, 50), "Question 1: Write a Python program to add two numbers", fill=(0, 0, 0))
    draw.text((40, 140), "Question 2: Implement binary search in C++", fill=(0, 0, 0))
    img_buf = io.BytesIO()
    img.save(img_buf, format="PNG")

    pdf = fitz.open()
    page = pdf.new_page(width=1000, height=350)
    page.insert_image(page.rect, stream=img_buf.getvalue())
    pdf_bytes = pdf.tobytes()
    pdf.close()

    parsed = parse_exam_paper_bytes("scanned.pdf", pdf_bytes)
    assert parsed.extraction_method == "ocr"
    assert "Question 1" in parsed.full_text or "Python" in parsed.full_text
    items, _ = extract_questions_from_parsed_paper(parsed)
    assert len(items) >= 1


def test_malformed_documents_raise_clear_error() -> None:
    with pytest.raises(DocumentProcessingError):
        parse_exam_paper_bytes("broken.docx", b"not a valid docx")
    with pytest.raises(DocumentProcessingError):
        parse_exam_paper_bytes("broken.pdf", b"not a valid pdf")


def test_menu_items_inside_question_prompt_not_split() -> None:
    def _build(doc: Document) -> None:
        doc.add_heading("Question 1: Pattern Printing", level=1)
        doc.add_paragraph("Write a C++ program to print a star triangle.")
        doc.add_heading("Question 2: Banking Management System", level=1)
        doc.add_paragraph("Develop a menu-driven Banking system in C++:")
        doc.add_paragraph("1. Create Account")
        doc.add_paragraph("2. Deposit Money")
        doc.add_paragraph("3. Withdraw Money")
        doc.add_paragraph("4. Check Balance")

    parsed = parse_exam_paper_bytes("menu_exam.docx", _make_docx_bytes(_build))
    items, _ = extract_questions_from_parsed_paper(parsed)
    assert [q.question_number for q in items] == ["1", "2"]
    assert "3. Withdraw Money" in items[1].prompt_text

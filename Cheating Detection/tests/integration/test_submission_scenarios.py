"""Integration tests covering all 6 student submission scenarios (A-F) and uncertain mapping."""

from __future__ import annotations

import io
import zipfile

import fitz
from docx import Document
from PIL import Image, ImageDraw


def _docx_bytes(lines: list[tuple[str, str]]) -> bytes:
    """lines: list of (kind: heading|mono|normal, text)."""
    doc = Document()
    for kind, text in lines:
        if kind == "heading":
            doc.add_heading(text, level=1)
        elif kind == "mono":
            p = doc.add_paragraph()
            r = p.add_run(text)
            r.font.name = "Consolas"
        else:
            doc.add_paragraph(text)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _zip_bytes(entries: list[tuple[str, bytes]]) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for path, data in entries:
            zf.writestr(path, data)
    return buf.getvalue()


def _pdf_bytes(text: str) -> bytes:
    pdf = fitz.open()
    page = pdf.new_page()
    page.insert_text((50, 72), text)
    b = pdf.tobytes()
    pdf.close()
    return b


def _screenshot_bytes(text: str) -> bytes:
    img = Image.new("RGB", (800, 180), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.text((30, 60), text, fill=(0, 0, 0))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _setup_three_question_exam(api_client):
    ex = api_client.post(
        "/api/v1/examinations",
        json={"title": "CS201 Lab Final", "supported_languages": ["cc", "python"]},
    ).json()
    q_resp = api_client.put(
        f"/api/v1/examinations/{ex['id']}/questions/confirm",
        json={
            "activate_exam": True,
            "questions": [
                {
                    "question_number": "1",
                    "title": "Sum of Array Elements",
                    "prompt_text": "Write a program to sum array elements.",
                    "order_index": 1,
                    "is_programming": True,
                    "expected_language": "cc",
                },
                {
                    "question_number": "2",
                    "title": "Binary Search",
                    "prompt_text": "Implement binary search on a sorted array.",
                    "order_index": 2,
                    "is_programming": True,
                    "expected_language": "cc",
                },
                {
                    "question_number": "3",
                    "title": "Palindrome Check",
                    "prompt_text": "Check whether a string is palindrome.",
                    "order_index": 3,
                    "is_programming": True,
                    "expected_language": "python",
                },
            ],
        },
    ).json()
    q_by_num = {q["question_number"]: q["id"] for q in q_resp}
    students = api_client.post(
        f"/api/v1/examinations/{ex['id']}/participants",
        json={
            "participants": [
                {"student_identifier": f"STU-{i}", "full_name": f"Student {i}"}
                for i in range(1, 8)
            ]
        },
    ).json()
    return ex["id"], q_by_num, students


def test_scenario_a_single_docx_everything(api_client) -> None:
    exam_id, q_map, students = _setup_three_question_exam(api_client)
    doc = _docx_bytes(
        [
            ("heading", "Question 1"),
            ("mono", "#include <iostream>\nusing namespace std;\nint main(){ cout << 15; return 0; }"),
            ("normal", "Output:"),
            ("normal", "15"),
            ("heading", "Question 2"),
            ("mono", "#include <iostream>\nint binarySearch(int a[], int n){ return 0; }"),
            ("normal", "Output:"),
            ("normal", "Found at index 0"),
            ("heading", "Question 3"),
            ("mono", "def is_pal(s):\n    return s == s[::-1]\nprint(is_pal('aba'))"),
            ("normal", "Output:"),
            ("normal", "True"),
        ]
    )
    resp = api_client.post(
        f"/api/v1/examinations/{exam_id}/submissions",
        data={"student_id": students[0]["id"]},
        files=[("files", ("Submission.docx", doc, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"))],
    )
    assert resp.status_code == 201
    man = resp.json()["manifest"]
    assert man["summary"]["total_code_blocks"] == 3
    assert man["summary"]["extracted_outputs_count"] == 3
    mapped_qs = {c["mapped_question_id"] for c in man["extracted_code_blocks"]}
    assert mapped_qs == {q_map["1"], q_map["2"], q_map["3"]}


def test_scenario_b_separate_docx_per_question(api_client) -> None:
    exam_id, q_map, students = _setup_three_question_exam(api_client)
    q1 = _docx_bytes([("mono", "#include <iostream>\nint main(){ std::cout << 1; }")])
    q2 = _docx_bytes([("mono", "#include <iostream>\nint main(){ std::cout << 2; }")])
    q3 = _docx_bytes([("mono", "def solve():\n    return True\nprint(solve())")])

    resp = api_client.post(
        f"/api/v1/examinations/{exam_id}/submissions",
        data={"student_id": students[1]["id"]},
        files=[
            ("files", ("Q1.docx", q1, "application/octet-stream")),
            ("files", ("Q2.docx", q2, "application/octet-stream")),
            ("files", ("Q3.docx", q3, "application/octet-stream")),
        ],
    )
    assert resp.status_code == 201
    man = resp.json()["manifest"]
    assert man["summary"]["total_code_blocks"] == 3
    mapped_qs = {c["mapped_question_id"] for c in man["extracted_code_blocks"]}
    assert mapped_qs == {q_map["1"], q_map["2"], q_map["3"]}


def test_scenario_c_outputs_docx_plus_code_files(api_client) -> None:
    exam_id, q_map, students = _setup_three_question_exam(api_client)
    outputs_doc = _docx_bytes(
        [
            ("heading", "Question 1"),
            ("normal", "Sum = 10"),
            ("heading", "Question 2"),
            ("normal", "Target found at 3"),
            ("heading", "Question 3"),
            ("normal", "Palindrome: Yes"),
        ]
    )
    resp = api_client.post(
        f"/api/v1/examinations/{exam_id}/submissions",
        data={"student_id": students[2]["id"]},
        files=[
            ("files", ("Outputs.docx", outputs_doc, "application/octet-stream")),
            ("files", ("Q1.cpp", b"#include <iostream>\nint main(){ return 0; }", "text/plain")),
            ("files", ("Q2.cpp", b"#include <iostream>\nint search(){ return 1; }", "text/plain")),
            ("files", ("Q3.py", b"def pal(s):\n    return s == s[::-1]", "text/plain")),
        ],
    )
    assert resp.status_code == 201
    man = resp.json()["manifest"]
    assert man["summary"]["moss_eligible_code_blocks"] == 3
    assert man["summary"]["extracted_outputs_count"] == 3
    assert {c["mapped_question_id"] for c in man["extracted_code_blocks"]} == {
        q_map["1"],
        q_map["2"],
        q_map["3"],
    }


def test_scenario_d_zip_with_question_folders(api_client) -> None:
    exam_id, q_map, students = _setup_three_question_exam(api_client)
    z = _zip_bytes(
        [
            ("Question1/main.cpp", b"#include <iostream>\nint main(){ return 0; }"),
            ("Question1/output.txt", b"Result: 10"),
            ("Question2/solution.cpp", b"#include <iostream>\nint bsearch(){ return 2; }"),
            ("Question2/output.txt", b"Found at 2"),
            ("Question3/program.py", b"print('aba' == 'aba'[::-1])"),
        ]
    )
    resp = api_client.post(
        f"/api/v1/examinations/{exam_id}/submissions",
        data={"student_id": students[3]["id"]},
        files=[("files", ("Submission.zip", z, "application/zip"))],
    )
    assert resp.status_code == 201, resp.text
    man = resp.json()["manifest"]
    assert man["summary"]["moss_eligible_code_blocks"] == 3
    assert {c["mapped_question_id"] for c in man["extracted_code_blocks"]} == {
        q_map["1"],
        q_map["2"],
        q_map["3"],
    }


def test_scenario_e_zip_with_docs_code_screenshots_and_pdf(api_client) -> None:
    exam_id, q_map, students = _setup_three_question_exam(api_client)
    ans_doc = _docx_bytes([("heading", "Question 1"), ("normal", "Approach explained.")])
    out_pdf = _pdf_bytes("Question 2\nOutput: Found index 4\n")
    shot = _screenshot_bytes("Question 1 Output: 42")
    z = _zip_bytes(
        [
            ("Answers.docx", ans_doc),
            ("Q1.cpp", b"#include <iostream>\nint main(){ std::cout << 42; }"),
            ("Q2.cpp", b"#include <iostream>\nint findVal(){ return 4; }"),
            ("Q3.py", b"def check(s): return s == s[::-1]"),
            ("Screenshots/q1_out.png", shot),
            ("Output.pdf", out_pdf),
        ]
    )
    resp = api_client.post(
        f"/api/v1/examinations/{exam_id}/submissions",
        data={"student_id": students[4]["id"]},
        files=[("files", ("Submission.zip", z, "application/zip"))],
    )
    assert resp.status_code == 201, resp.text
    man = resp.json()["manifest"]
    assert man["summary"]["moss_eligible_code_blocks"] == 3
    assert man["summary"]["screenshots_count"] == 1
    assert {c["mapped_question_id"] for c in man["extracted_code_blocks"]} == {
        q_map["1"],
        q_map["2"],
        q_map["3"],
    }


def test_scenario_f_mixed_irregular_and_uncertain_mapping_resolution(api_client) -> None:
    exam_id, q_map, students = _setup_three_question_exam(api_client)
    ans_pdf = _pdf_bytes("Question 1\n```cpp\n#include <iostream>\nint sumArr(){ return 5; }\n```\n")
    z = _zip_bytes([("Question2/bin.cpp", b"#include <iostream>\nint bs(){ return 1; }")])
    shot = _screenshot_bytes("Question 3 Output: True")

    # Upload an unidentifiable root file `mystery.py` alongside structured items
    resp = api_client.post(
        f"/api/v1/examinations/{exam_id}/submissions",
        data={"student_id": students[5]["id"]},
        files=[
            ("files", ("part1.pdf", ans_pdf, "application/pdf")),
            ("files", ("code.zip", z, "application/zip")),
            ("files", ("mystery.py", b"x = 123\nprint(x)", "text/plain")),
            ("files", ("q3_screen.png", shot, "image/png")),
        ],
    )
    assert resp.status_code == 201
    body = resp.json()
    man = body["manifest"]
    assert body["requires_review"] is True
    mystery_item = next(
        c for c in man["extracted_code_blocks"] if "mystery.py" in c["original_path"]
    )
    assert mystery_item["mapped_question_id"] is None
    assert mystery_item["mapping_confidence"] == "UNIDENTIFIED"

    # Teacher resolves the uncertain mapping manually
    res = api_client.patch(
        f"/api/v1/examinations/{exam_id}/mappings/{mystery_item['mapping_id']}",
        json={
            "question_id": q_map["3"],
            "teacher_note": "Verified with student; belongs to Q3",
            "resolved_by": "prof_khan",
        },
    )
    assert res.status_code == 200
    assert res.json()["question_id"] == q_map["3"]
    assert res.json()["status"] == "TEACHER_CONFIRMED"

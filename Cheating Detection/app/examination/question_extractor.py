"""Automatic hierarchical question and subquestion extractor for exam papers."""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from app.examination.document_parser import ParsedBlock, ParsedPaperDocument

# Top-level question markers: Question 1, Q1, Q.1, Problem 1, Task 1, 1., Section 1, Part A
TOP_QUESTION_PATTERNS: list[re.Pattern[str]] = [
    re.compile(
        r"^(?:question|problem|task|exercise)\s*#?\s*(\d+[A-Za-z]?)\s*(?:[:.\-–—|]\s*(.*)|(?:\s+(.*)))?$",
        re.IGNORECASE,
    ),
    re.compile(r"^Q\s*\.?\s*(\d+[A-Za-z]?)\s*(?:[:.\-–—)\]|]\s*(.*))?$", re.IGNORECASE),
    re.compile(r"^(?:part|section)\s+([A-Z]|\d+)\s*(?:[:.\-–—|]\s*(.*))?$", re.IGNORECASE),
    re.compile(r"^(\d{1,2})\s*[.)]\s+([A-Z].*)$"),
]

# Nested subquestion markers: Question 1(a), Q1(b), 1(a), 1.a, (a), a)
SUB_QUESTION_INLINE_RE = re.compile(
    r"^(?:(?:question|q)\s*\.?\s*)?(\d+)\s*\(\s*([a-z]|[ivx]{1,4})\s*\)\s*(?:[:.\-–—|]?\s*(.*))?$",
    re.IGNORECASE,
)
SUB_QUESTION_DOT_RE = re.compile(
    r"^(\d+)\s*\.\s*([a-z]|\d+)\s*(?:[:.\-–—)]\s*(.*))?$",
    re.IGNORECASE,
)
SUB_QUESTION_PAREN_RE = re.compile(
    r"^\(\s*([a-z]|[ivx]{1,4})\s*\)\s*(.+)$",
    re.IGNORECASE,
)
SUB_QUESTION_LETTER_RE = re.compile(
    r"^([a-z])\s*[.)]\s+([A-Z].+)$",
)

PROGRAMMING_KEYWORDS = (
    "program",
    "code",
    "function",
    "implement",
    "algorithm",
    "class",
    "method",
    "compile",
    "output",
    "input",
    "array",
    "linked list",
    "binary",
    "sort",
    "loop",
    "recursion",
    "c++",
    "python",
    "java",
    "javascript",
    "c#",
    "sql",
)

LANGUAGE_HINTS: dict[str, tuple[str, ...]] = {
    "cc": ("c++", "cpp", "std::", "iostream", "cout"),
    "c": ("c language", "printf", "scanf", "stdio.h", "malloc"),
    "python": ("python", "def ", "pandas", "numpy", ".py"),
    "java": ("java", "public static void main", "system.out"),
    "javascript": ("javascript", "node.js", "console.log", "async function"),
    "csharp": ("c#", "csharp", "console.writeline", ".net"),
}


@dataclass
class ExtractedQuestionItem:
    question_number: str
    title: str
    prompt_text: str
    order_index: int
    parent_question_number: str | None = None
    is_programming: bool = True
    expected_language: str | None = None
    page_reference: str | None = None
    location_metadata: dict = field(default_factory=dict)
    extraction_confidence: str = "HIGH"


def _infer_programming_and_lang(text: str) -> tuple[bool, str | None]:
    lower = text.lower()
    is_prog = any(kw in lower for kw in PROGRAMMING_KEYWORDS)
    detected_lang: str | None = None
    for moss_lang, hints in LANGUAGE_HINTS.items():
        if any(h in lower for h in hints):
            detected_lang = moss_lang
            is_prog = True
            break
    return is_prog, detected_lang


def _match_top_question(text: str) -> tuple[str, str] | None:
    stripped = text.strip()
    for pat in TOP_QUESTION_PATTERNS:
        m = pat.match(stripped)
        if m:
            qnum = m.group(1).strip()
            rest = ""
            for g in m.groups()[1:]:
                if g:
                    rest = g.strip()
                    break
            # Guard against matching plain years or marks like "10. marks"
            if pat is TOP_QUESTION_PATTERNS[-1] and len(rest) < 8:
                continue
            return qnum, rest
    return None


def _match_sub_question(
    text: str, current_parent_num: str | None
) -> tuple[str, str, str] | None:
    """Return (sub_number, parent_number, rest_text) when text starts a subquestion."""
    stripped = text.strip()
    m = SUB_QUESTION_INLINE_RE.match(stripped)
    if m:
        parent = m.group(1)
        sub = m.group(2).lower()
        rest = (m.group(3) or "").strip()
        return f"{parent}({sub})", parent, rest

    m = SUB_QUESTION_DOT_RE.match(stripped)
    if m:
        parent = m.group(1)
        sub = m.group(2).lower()
        rest = (m.group(3) or "").strip()
        return f"{parent}.{sub}", parent, rest

    if current_parent_num:
        m = SUB_QUESTION_PAREN_RE.match(stripped)
        if m:
            sub = m.group(1).lower()
            rest = m.group(2).strip()
            return f"{current_parent_num}({sub})", current_parent_num, rest

        m = SUB_QUESTION_LETTER_RE.match(stripped)
        if m:
            sub = m.group(1).lower()
            rest = m.group(2).strip()
            return f"{current_parent_num}({sub})", current_parent_num, rest

    return None


def extract_questions_from_parsed_paper(
    parsed: ParsedPaperDocument,
) -> tuple[list[ExtractedQuestionItem], list[str]]:
    """Segment parsed paper blocks into ordered questions and nested subquestions."""
    items: list[ExtractedQuestionItem] = []
    warnings: list[str] = list(parsed.errors)

    current_parent: str | None = None
    active_item: ExtractedQuestionItem | None = None
    seen_numbers: set[str] = set()

    def _flush_active() -> None:
        nonlocal active_item
        if active_item is None:
            return
        combined = f"{active_item.title}\n{active_item.prompt_text}".strip()
        is_prog, lang = _infer_programming_and_lang(combined)
        active_item.is_programming = is_prog
        active_item.expected_language = lang
        items.append(active_item)
        active_item = None

    # Determine whether document uses explicit Question/Q/Problem/Task headings
    has_explicit_markers = any(
        any(p.match(b.text.strip()) for p in TOP_QUESTION_PATTERNS[:-1])
        for b in parsed.blocks
        if b.text.strip()
    )

    for block in parsed.blocks:
        line = block.text.strip()
        if not line:
            continue

        # Check subquestion first so "Question 1(a)" isn't swallowed as "Question 1"
        sub_match = _match_sub_question(line, current_parent)
        if sub_match:
            sub_num, parent_num, rest = sub_match
            if sub_num not in seen_numbers:
                _flush_active()
                seen_numbers.add(sub_num)
                current_parent = parent_num
                title = rest[:140] if rest else f"Question {sub_num}"
                active_item = ExtractedQuestionItem(
                    question_number=sub_num,
                    title=title,
                    prompt_text=rest,
                    order_index=len(items) + 1,
                    parent_question_number=parent_num,
                    page_reference=f"page {block.page_number}" if block.page_number else None,
                    location_metadata={
                        "paragraph_index": block.paragraph_index,
                        "page_number": block.page_number,
                        "block_kind": block.kind,
                    },
                    extraction_confidence="HIGH" if block.kind == "heading" else "MEDIUM",
                )
                continue

        # Avoid splitting numbered menu items (e.g. "3. Withdraw Money") inside an active question
        # when the document already uses explicit Question/Problem/Task/Q headings.
        if (
            has_explicit_markers
            and active_item is not None
            and TOP_QUESTION_PATTERNS[-1].match(line)
            and not any(p.match(line) for p in TOP_QUESTION_PATTERNS[:-1])
        ):
            active_item.prompt_text = (
                f"{active_item.prompt_text}\n{line}".strip()
                if active_item.prompt_text
                else line
            )
            continue

        top_match = _match_top_question(line)
        if top_match:
            qnum, rest = top_match
            if qnum not in seen_numbers:
                _flush_active()
                seen_numbers.add(qnum)
                current_parent = qnum
                title = rest[:140] if rest else f"Question {qnum}"
                active_item = ExtractedQuestionItem(
                    question_number=qnum,
                    title=title,
                    prompt_text=rest,
                    order_index=len(items) + 1,
                    parent_question_number=None,
                    page_reference=f"page {block.page_number}" if block.page_number else None,
                    location_metadata={
                        "paragraph_index": block.paragraph_index,
                        "page_number": block.page_number,
                        "block_kind": block.kind,
                    },
                    extraction_confidence="HIGH"
                    if block.kind == "heading" or "question" in line.lower() or line.upper().startswith("Q")
                    else "MEDIUM",
                )
                continue

        if active_item is not None:
            active_item.prompt_text = (
                f"{active_item.prompt_text}\n{line}".strip()
                if active_item.prompt_text
                else line
            )
            if active_item.title == f"Question {active_item.question_number}" and line:
                active_item.title = line[:140]

    _flush_active()

    if not items:
        warnings.append(
            "No structured questions could be automatically identified in this document. "
            "Please review the extracted text and add questions manually."
        )

    return items, warnings

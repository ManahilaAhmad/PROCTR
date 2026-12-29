"""Multi-signal deterministic question mapper with explicit confidence and evidence."""

from __future__ import annotations

import os
import re
from dataclasses import dataclass, field
from typing import Protocol

from app.database.models.enums import MappingConfidence, MappingStatus
from app.database.models.exam import Question

STOPWORDS: frozenset[str] = frozenset(
    {
        "write",
        "program",
        "function",
        "class",
        "using",
        "input",
        "output",
        "given",
        "print",
        "return",
        "value",
        "values",
        "number",
        "numbers",
        "implement",
        "create",
        "question",
        "problem",
        "task",
        "solution",
        "that",
        "this",
        "with",
        "from",
        "into",
        "your",
        "their",
        "following",
        "should",
    }
)

PATH_TOKEN_PATTERNS: list[re.Pattern[str]] = [
    re.compile(r"(?:question|problem|task|exercise|q)[_\-\s.#]*(\d+\([a-z0-9]+\)|\d+[a-z]?)", re.IGNORECASE),
    re.compile(r"(?:part|section)[_\-\s.#]*([A-Z]|\d+)", re.IGNORECASE),
    re.compile(r"(?:sol|solution|ans|answer|prob|ex)[_\-\s.#]*(\d+)", re.IGNORECASE),
]

CONTENT_MARKER_RE = re.compile(
    r"(?:question|problem|task|exercise|q\.?)\s*#?\s*(\d+(?:\([a-z0-9]+\)|\.[a-z0-9]+|[a-z])?)",
    re.IGNORECASE,
)


class OptionalAIMapperProtocol(Protocol):
    """Modular, disabled-by-default interface for optional AI assistance on ambiguous items."""

    def suggest_mapping(
        self, *, item_text: str, original_path: str, questions: list[Question]
    ) -> tuple[str | None, list[dict]]:
        ...


@dataclass
class MappingSignal:
    signal: str
    matched_question_id: str
    matched_question_number: str
    value: str
    weight: float

    def to_dict(self) -> dict:
        return {
            "signal": self.signal,
            "matched_question_id": self.matched_question_id,
            "matched_question_number": self.matched_question_number,
            "value": self.value,
            "weight": round(self.weight, 3),
        }


@dataclass
class MappingDecision:
    question_id: str | None
    confidence: MappingConfidence
    status: MappingStatus
    evidence: list[dict] = field(default_factory=list)


def _normalize_qnum(qnum: str) -> str:
    return re.sub(r"\s+", "", qnum).lower()


def _extract_tokens(text: str) -> set[str]:
    words = re.findall(r"[A-Za-z][A-Za-z0-9_]{3,}", text.lower())
    return {w for w in words if w not in STOPWORDS}


def _match_question_by_token(token: str, questions: list[Question]) -> Question | None:
    norm = _normalize_qnum(token)
    for q in questions:
        if _normalize_qnum(q.question_number) == norm:
            return q
    return None


def map_artifact_to_question(
    *,
    original_path: str,
    context_heading: str | None,
    content_text: str,
    questions: list[Question],
    cross_ref_map: dict[str, str] | None = None,
    ai_mapper: OptionalAIMapperProtocol | None = None,
) -> MappingDecision:
    """Determine question association using deterministic weighted multi-signal evidence."""
    if not questions:
        return MappingDecision(
            question_id=None,
            confidence=MappingConfidence.UNIDENTIFIED,
            status=MappingStatus.UNRESOLVED,
            evidence=[{"signal": "no_exam_questions", "value": "Exam has no registered questions", "weight": 0.0}],
        )

    signals: list[MappingSignal] = []

    # Split path into folder segments and basename
    unix_path = original_path.replace("\\", "/")
    folder_part, filename_part = (
        unix_path.rsplit("/", 1) if "/" in unix_path else ("", unix_path)
    )
    stem, _ext = os.path.splitext(filename_part)

    # Signal 1: Folder names (e.g. Question1/main.cpp, Q2/output.txt)
    if folder_part:
        for seg in folder_part.split("/"):
            for pat in PATH_TOKEN_PATTERNS:
                for m in pat.finditer(seg):
                    q = _match_question_by_token(m.group(1), questions)
                    if q:
                        signals.append(
                            MappingSignal(
                                signal="folder_name",
                                matched_question_id=q.id,
                                matched_question_number=q.question_number,
                                value=seg,
                                weight=0.90,
                            )
                        )

    # Signal 2: Filename pattern (e.g. Q1.cpp, solution2.py, Q1(a).docx)
    # Note: if a container document filename references MULTIPLE questions (e.g. Q1_Q2_Answers.docx)
    # and the current block has a specific context heading, don't let the container filename conflict.
    filename_signals: list[MappingSignal] = []
    for pat in PATH_TOKEN_PATTERNS:
        for m in pat.finditer(stem):
            q = _match_question_by_token(m.group(1), questions)
            if q:
                filename_signals.append(
                    MappingSignal(
                        signal="filename",
                        matched_question_id=q.id,
                        matched_question_number=q.question_number,
                        value=filename_part,
                        weight=0.85,
                    )
                )

    distinct_filename_qids = {s.matched_question_id for s in filename_signals}
    if len(distinct_filename_qids) >= 2 and context_heading:
        for s in filename_signals:
            s.weight = 0.15
    signals.extend(filename_signals)

    # Bare numeric filename like "1.cpp" or "2.py"
    bare_num = re.match(r"^(\d+[a-z]?)$", stem, re.IGNORECASE)
    if bare_num:
        q = _match_question_by_token(bare_num.group(1), questions)
        if q:
            signals.append(
                MappingSignal(
                    signal="filename_numeric",
                    matched_question_id=q.id,
                    matched_question_number=q.question_number,
                    value=filename_part,
                    weight=0.70,
                )
            )

    # Signal 3: Document structural heading context (from DOCX/PDF/TXT)
    if context_heading:
        matched_heading = False
        for m in CONTENT_MARKER_RE.finditer(context_heading):
            q = _match_question_by_token(m.group(1), questions)
            if q:
                matched_heading = True
                signals.append(
                    MappingSignal(
                        signal="document_heading",
                        matched_question_id=q.id,
                        matched_question_number=q.question_number,
                        value=context_heading[:120],
                        weight=0.92,
                    )
                )
        # Support numbered headings like "1) Sorting solution" or "2. Searching"
        if not matched_heading:
            m_num = re.match(r"^\s*(\d{1,2})\s*[.):\-]\s+", context_heading)
            if m_num:
                q = _match_question_by_token(m_num.group(1), questions)
                if q:
                    matched_heading = True
                    signals.append(
                        MappingSignal(
                            signal="document_heading",
                            matched_question_id=q.id,
                            matched_question_number=q.question_number,
                            value=context_heading[:120],
                            weight=0.88,
                        )
                    )
        # Support "Part A / Part B / Part C" mapped to questions 1, 2, 3 when numeric
        if not matched_heading:
            m_part = re.match(r"^\s*(?:part|section)\s+([A-Z])\b", context_heading, re.IGNORECASE)
            if m_part:
                letter_idx = ord(m_part.group(1).upper()) - ord("A") + 1
                q = _match_question_by_token(m_part.group(1), questions) or _match_question_by_token(
                    str(letter_idx), questions
                )
                if q:
                    signals.append(
                        MappingSignal(
                            signal="document_heading_part",
                            matched_question_id=q.id,
                            matched_question_number=q.question_number,
                            value=context_heading[:120],
                            weight=0.82,
                        )
                    )

    # Signal 4: Explicit question marker inside first ~15 lines of code/output/OCR text
    head_lines = "\n".join(content_text.splitlines()[:15])
    for m in CONTENT_MARKER_RE.finditer(head_lines):
        q = _match_question_by_token(m.group(1), questions)
        if q:
            signals.append(
                MappingSignal(
                    signal="content_marker",
                    matched_question_id=q.id,
                    matched_question_number=q.question_number,
                    value=m.group(0),
                    weight=0.75,
                )
            )

    # Signal 5: Cross-file reference (e.g., output text mentions Q1.cpp which maps to Q1)
    if cross_ref_map and content_text:
        lower_content = content_text.lower()
        for ref_name, mapped_qid in cross_ref_map.items():
            if ref_name.lower() in lower_content:
                q = next((x for x in questions if x.id == mapped_qid), None)
                if q:
                    signals.append(
                        MappingSignal(
                            signal="cross_file_reference",
                            matched_question_id=q.id,
                            matched_question_number=q.question_number,
                            value=ref_name,
                            weight=0.65,
                        )
                    )

    # Signal 6: Content keyword overlap against question prompt/title
    content_tokens = _extract_tokens(content_text)
    if content_tokens:
        for q in questions:
            q_tokens = _extract_tokens(f"{q.title} {q.prompt_text}")
            if not q_tokens:
                continue
            overlap = content_tokens & q_tokens
            if len(overlap) >= 2:
                ratio = min(0.50, 0.15 * len(overlap))
                signals.append(
                    MappingSignal(
                        signal="question_keyword_overlap",
                        matched_question_id=q.id,
                        matched_question_number=q.question_number,
                        value=", ".join(sorted(overlap)[:5]),
                        weight=ratio,
                    )
                )

    # Aggregate max + bonus per question (without letting weak overlaps override strong structure)
    scores_by_qid: dict[str, float] = {}
    for sig in signals:
        prev = scores_by_qid.get(sig.matched_question_id, 0.0)
        # Diminishing returns combination: 1 - (1 - a)*(1 - b)
        scores_by_qid[sig.matched_question_id] = 1.0 - (1.0 - prev) * (1.0 - sig.weight)

    if not scores_by_qid:
        # Optional AI-assisted fallback only if explicitly enabled and provided
        if ai_mapper is not None:
            suggested_qid, ai_evidence = ai_mapper.suggest_mapping(
                item_text=content_text[:2000],
                original_path=original_path,
                questions=questions,
            )
            if suggested_qid:
                return MappingDecision(
                    question_id=suggested_qid,
                    confidence=MappingConfidence.UNCERTAIN,
                    status=MappingStatus.NEEDS_REVIEW,
                    evidence=ai_evidence,
                )
        return MappingDecision(
            question_id=None,
            confidence=MappingConfidence.UNIDENTIFIED,
            status=MappingStatus.UNRESOLVED,
            evidence=[
                {
                    "signal": "none",
                    "value": f"No reliable question indicators found in '{original_path}'",
                    "weight": 0.0,
                }
            ],
        )

    ranked = sorted(scores_by_qid.items(), key=lambda kv: kv[1], reverse=True)
    top_qid, top_score = ranked[0]
    evidence_dicts = [s.to_dict() for s in signals]

    # Check for conflicting signals between different questions
    if len(ranked) > 1:
        second_qid, second_score = ranked[1]
        if second_score >= 0.45 and (top_score - second_score) < 0.25:
            evidence_dicts.append(
                {
                    "signal": "conflict_detected",
                    "value": f"Competing signals between questions ({top_qid}: {top_score:.2f} vs {second_qid}: {second_score:.2f})",
                    "weight": 0.0,
                }
            )
            return MappingDecision(
                question_id=None,
                confidence=MappingConfidence.UNCERTAIN,
                status=MappingStatus.NEEDS_REVIEW,
                evidence=evidence_dicts,
            )

    if top_score >= 0.75:
        return MappingDecision(
            question_id=top_qid,
            confidence=MappingConfidence.HIGH,
            status=MappingStatus.AUTO_MAPPED,
            evidence=evidence_dicts,
        )
    if top_score >= 0.45:
        return MappingDecision(
            question_id=top_qid,
            confidence=MappingConfidence.MEDIUM,
            status=MappingStatus.AUTO_MAPPED,
            evidence=evidence_dicts,
        )

    # Weak clue only -> do not guess
    return MappingDecision(
        question_id=None,
        confidence=MappingConfidence.UNCERTAIN,
        status=MappingStatus.NEEDS_REVIEW,
        evidence=evidence_dicts,
    )

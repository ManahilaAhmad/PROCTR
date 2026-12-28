"""Parses archived Stanford MOSS HTML index and side-by-side match frames."""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from bs4 import BeautifulSoup

LABEL_PCT_RE = re.compile(r"^(.*?)\s*\(\s*(\d+(?:\.\d+)?)\s*%\s*\)\s*$")
LINE_RANGE_RE = re.compile(r"(\d+)\s*-\s*(\d+)")


@dataclass
class ParsedMatchBlock:
    file_a_label: str
    file_b_label: str
    line_start_a: int
    line_end_a: int
    line_start_b: int
    line_end_b: int
    matched_lines_count: int
    snippet_a: str
    snippet_b: str


@dataclass
class ParsedMossPair:
    match_index: int
    raw_label_a: str
    raw_label_b: str
    alias_a: str
    alias_b: str
    pct_a: float
    pct_b: float
    lines_matched: int
    match_href: str | None = None
    blocks: list[ParsedMatchBlock] = field(default_factory=list)


def _extract_alias_from_label(label: str) -> str:
    cleaned = label.strip().rstrip("/")
    if "/" in cleaned:
        return cleaned.split("/")[0].strip()
    return cleaned


def _parse_label_and_pct(text: str) -> tuple[str, float]:
    m = LABEL_PCT_RE.match(text.strip())
    if not m:
        return text.strip(), 0.0
    return m.group(1).strip(), float(m.group(2))


def parse_moss_index_html(index_html: str) -> list[ParsedMossPair]:
    """Parse Stanford MOSS index.html summary table into directional pair metrics."""
    # html5lib is required because Stanford MOSS omits closing </TD> and </TR> tags
    soup = BeautifulSoup(index_html, "html5lib")
    pairs: list[ParsedMossPair] = []

    table = soup.find("table")
    if not table:
        return pairs

    rows = table.find_all("tr")
    match_idx = 0
    for row in rows[1:]:  # skip header row
        cols = row.find_all("td")
        if len(cols) < 3:
            continue
        col_a_text = cols[0].get_text(" ", strip=True)
        col_b_text = cols[1].get_text(" ", strip=True)
        lines_text = cols[2].get_text(" ", strip=True)

        label_a, pct_a = _parse_label_and_pct(col_a_text)
        label_b, pct_b = _parse_label_and_pct(col_b_text)
        try:
            lines_matched = int(re.sub(r"[^\d]", "", lines_text) or "0")
        except ValueError:
            lines_matched = 0

        link = cols[0].find("a", href=True) or cols[1].find("a", href=True)
        href = str(link["href"]).strip() if link else None

        pairs.append(
            ParsedMossPair(
                match_index=match_idx,
                raw_label_a=label_a,
                raw_label_b=label_b,
                alias_a=_extract_alias_from_label(label_a),
                alias_b=_extract_alias_from_label(label_b),
                pct_a=pct_a,
                pct_b=pct_b,
                lines_matched=lines_matched,
                match_href=href,
            )
        )
        match_idx += 1

    return pairs


def _extract_anchor_snippets(code_html: str) -> dict[str, str]:
    """Extract code snippets keyed by anchor name (`0`, `1`, ...) from matchX-0/1.html."""
    if not code_html:
        return {}
    soup = BeautifulSoup(code_html, "html5lib")
    snippets: dict[str, str] = {}

    for a in soup.find_all("a", attrs={"name": True}):
        anchor = str(a["name"]).strip()
        # MOSS wraps matched blocks inside <font color="..."> following <a name="N">
        font = a.find_next_sibling("font") or a.find("font")
        if font:
            snippets[anchor] = font.get_text("\n", strip=False).strip()
        else:
            # Fallback: collect text until next anchor
            parent_text = a.parent.get_text("\n", strip=False) if a.parent else ""
            if parent_text:
                snippets[anchor] = parent_text.strip()[:2000]
    return snippets


def parse_moss_match_frames(
    *,
    top_html: str,
    left_html: str,
    right_html: str,
    fallback_label_a: str,
    fallback_label_b: str,
) -> list[ParsedMatchBlock]:
    """Parse matchX-top.html line ranges and pair them with code snippets from -0/-1 frames."""
    if not top_html:
        return []

    top_soup = BeautifulSoup(top_html, "html5lib")
    left_snippets = _extract_anchor_snippets(left_html)
    right_snippets = _extract_anchor_snippets(right_html)

    blocks: list[ParsedMatchBlock] = []
    table = top_soup.find("table")
    if not table:
        return blocks

    rows = table.find_all("tr")
    header_cells = rows[0].find_all(["th", "td"]) if rows else []
    file_a_label = (
        header_cells[0].get_text(" ", strip=True) if len(header_cells) >= 1 else fallback_label_a
    )
    file_b_label = (
        header_cells[2].get_text(" ", strip=True) if len(header_cells) >= 3 else fallback_label_b
    )

    for idx, row in enumerate(rows[1:]):
        cols = row.find_all("td")
        if len(cols) < 3:
            continue

        # MOSS top table columns: [File A range, color-dot, File B range, color-dot]
        a_cell = cols[0]
        b_cell = cols[2] if len(cols) >= 3 else cols[1]
        a_text = a_cell.get_text(" ", strip=True)
        b_text = b_cell.get_text(" ", strip=True)

        m_a = LINE_RANGE_RE.search(a_text)
        m_b = LINE_RANGE_RE.search(b_text)
        if not m_a or not m_b:
            continue

        la_start, la_end = int(m_a.group(1)), int(m_a.group(2))
        lb_start, lb_end = int(m_b.group(1)), int(m_b.group(2))

        a_link = a_cell.find("a", href=True)
        b_link = b_cell.find("a", href=True)
        anchor_a = str(a_link["href"]).split("#")[-1] if a_link and "#" in str(a_link["href"]) else str(idx)
        anchor_b = str(b_link["href"]).split("#")[-1] if b_link and "#" in str(b_link["href"]) else str(idx)

        matched_lines = max(la_end - la_start + 1, lb_end - lb_start + 1, 0)
        blocks.append(
            ParsedMatchBlock(
                file_a_label=file_a_label,
                file_b_label=file_b_label,
                line_start_a=la_start,
                line_end_a=la_end,
                line_start_b=lb_start,
                line_end_b=lb_end,
                matched_lines_count=matched_lines,
                snippet_a=left_snippets.get(anchor_a, ""),
                snippet_b=right_snippets.get(anchor_b, ""),
            )
        )

    return blocks

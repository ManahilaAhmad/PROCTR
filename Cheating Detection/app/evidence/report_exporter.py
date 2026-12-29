"""Builds teacher-ready cheating detection reports with factual reasoning in HTML, DOCX, and PDF."""

from __future__ import annotations

import html
import io
from datetime import datetime, timezone

from docx import Document
from docx.shared import Pt
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.detection.latest_run import latest_run
from app.core.exceptions import ValidationError
from app.database.models.submission import ExtractedCodeBlock, Student
from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository


def _build_pair_reasoning(
    *,
    stu_a_name: str,
    stu_b_name: str,
    pair,
    q_items: list[dict],
    evidence_items: list[dict],
    base_files_count: int,
) -> list[str]:
    """Synthesize plain-English reasoning strictly from observed MOSS & provenance records."""
    reasons: list[str] = []

    if pair.exam_wide_pct_a is not None and pair.exam_wide_pct_b is not None:
        reasons.append(
            f"Entire-exam Stanford MOSS comparison found {pair.exam_wide_pct_a:.1f}% of "
            f"{stu_a_name}'s submitted code and {pair.exam_wide_pct_b:.1f}% of {stu_b_name}'s "
            f"submitted code matched ({pair.total_matched_lines} total matched lines)."
        )

    if q_items:
        q_desc = ", ".join(
            f"Q{q['question_number'] or '?'}: {stu_a_name} {q['student_a_pct']:.1f}% / "
            f"{stu_b_name} {q['student_b_pct']:.1f}% ({q['lines_matched']} lines)"
            for q in q_items
        )
        reasons.append(f"Question-wise MOSS breakdown: {q_desc}.")

    if evidence_items:
        cross_q = any(ev["cross_question_match"] for ev in evidence_items)
        top_ev = evidence_items[0]
        reasons.append(
            f"{len(evidence_items)} matching code section(s) extracted; largest block spans "
            f"{top_ev['matched_lines_count']} lines between '{top_ev['original_path_a']}' "
            f"(lines {top_ev['line_start_a']}–{top_ev['line_end_a']}) and "
            f"'{top_ev['original_path_b']}' (lines {top_ev['line_start_b']}–{top_ev['line_end_b']})."
        )
        if cross_q:
            reasons.append(
                "Cross-question code similarity was observed (matched sections mapped to different questions)."
            )

    if base_files_count > 0:
        reasons.append(
            f"Instructor-supplied starter/base code ({base_files_count} file(s)) was excluded by MOSS (-b)."
        )

    if not reasons:
        reasons.append("MOSS reported structural token overlap between these submissions.")

    return reasons


def build_teacher_report_data(db: Session, exam_id: str) -> dict:
    """Assemble complete factual report payload for JSON, HTML, DOCX, and PDF exports."""
    exam_repo = ExamRepository(db)
    sub_repo = SubmissionRepository(db)
    det_repo = DetectionRepository(db)

    exam = exam_repo.get_exam(exam_id)
    questions = {q.id: q for q in exam_repo.list_questions(exam_id)}
    participants = sub_repo.list_participants(exam_id)
    submissions = sub_repo.list_submissions(exam_id)
    base_files = exam_repo.list_base_files(exam_id)
    submitted_student_ids = {s.student_id for s in submissions}

    pairs = det_repo.list_pair_comparisons(exam_id)
    q_comps = det_repo.list_question_comparisons(exam_id)
    latest = latest_run(db, exam_id)
    # Current pairs first; pairs not found in the latest run are kept, clearly labelled, after them.
    pairs = sorted(pairs, key=lambda p: not latest.is_current_pair(p.id))
    runs = det_repo.list_moss_runs(exam_id)
    jobs = det_repo.list_jobs(exam_id)
    errors = det_repo.list_errors(exam_id)

    moss_run_map = {r.id: r for r in runs}
    q_by_pair: dict[str, list[dict]] = {}
    for qc in q_comps:
        q = questions.get(qc.question_id)
        q_by_pair.setdefault(qc.pair_comparison_id, []).append(
            {
                "question_id": qc.question_id,
                "question_number": q.question_number if q else None,
                "question_title": q.title if q else None,
                "student_a_id": qc.student_a_id,
                "student_b_id": qc.student_b_id,
                "student_a_pct": qc.student_a_pct,
                "student_b_pct": qc.student_b_pct,
                "lines_matched": qc.lines_matched,
                "moss_report_url": qc.moss_report_url,
            }
        )

    students_by_id = {s.id: s for s in participants}
    per_student_matches: dict[str, list[dict]] = {sid: [] for sid in submitted_student_ids}
    pair_rows: list[dict] = []

    for p in pairs:
        sa = students_by_id.get(p.student_a_id) or db.get(Student, p.student_a_id)
        sb = students_by_id.get(p.student_b_id) or db.get(Student, p.student_b_id)
        stu_a_name = sa.full_name if sa else p.student_a_id
        stu_b_name = sb.full_name if sb else p.student_b_id
        q_items = q_by_pair.get(p.id, [])

        # Load line-level evidence & original file paths
        code_cache: dict[str, ExtractedCodeBlock] = {}
        for cb in sub_repo.list_version_code_blocks(p.submission_version_a_id):
            code_cache[cb.id] = cb
        for cb in sub_repo.list_version_code_blocks(p.submission_version_b_id):
            code_cache[cb.id] = cb

        ev_rows = det_repo.list_evidence_for_pair(exam_id, p.id)
        evidence_items: list[dict] = []
        for ev in ev_rows:
            cb_a = code_cache.get(ev.code_block_a_id) if ev.code_block_a_id else None
            cb_b = code_cache.get(ev.code_block_b_id) if ev.code_block_b_id else None
            qa = questions.get(ev.question_a_id) if ev.question_a_id else None
            qb = questions.get(ev.question_b_id) if ev.question_b_id else None
            run = moss_run_map.get(ev.moss_run_id)
            evidence_items.append(
                {
                    "mode": run.mode.value if run else None,
                    "moss_language": run.moss_language if run else None,
                    "moss_report_url": run.moss_report_url if run else None,
                    "question_a_number": qa.question_number if qa else None,
                    "question_b_number": qb.question_number if qb else None,
                    "cross_question_match": bool(
                        ev.question_a_id and ev.question_b_id and ev.question_a_id != ev.question_b_id
                    ),
                    "original_path_a": cb_a.original_path if cb_a else ev.file_a_label,
                    "original_path_b": cb_b.original_path if cb_b else ev.file_b_label,
                    "line_start_a": ev.line_start_a,
                    "line_end_a": ev.line_end_a,
                    "line_start_b": ev.line_start_b,
                    "line_end_b": ev.line_end_b,
                    "matched_lines_count": ev.matched_lines_count,
                    "snippet_a": ev.snippet_a,
                    "snippet_b": ev.snippet_b,
                }
            )

        is_current = latest.is_current_pair(p.id)
        reasoning = _build_pair_reasoning(
            stu_a_name=stu_a_name,
            stu_b_name=stu_b_name,
            pair=p,
            q_items=q_items,
            evidence_items=evidence_items,
            base_files_count=len(base_files),
        )

        if not is_current:
            reasoning = [
                "HISTORICAL RESULT: this pair was not found in the latest detection run. "
                "It is shown for the record only and is not a current match."
            ] + list(reasoning)
        review_info = (
            {
                "status": p.review.status.value,
                "reviewer_id": p.review.reviewer_id,
                "teacher_notes": p.review.teacher_notes,
                "final_decision": p.review.final_decision,
                "decision_timestamp": p.review.decision_timestamp,
            }
            if p.review
            else {
                "status": "PENDING",
                "reviewer_id": None,
                "teacher_notes": None,
                "final_decision": None,
                "decision_timestamp": None,
            }
        )

        pair_rows.append(
            {
                "pair_comparison_id": p.id,
                "student_a": {
                    "id": p.student_a_id,
                    "identifier": sa.student_identifier if sa else "",
                    "name": stu_a_name,
                },
                "student_b": {
                    "id": p.student_b_id,
                    "identifier": sb.student_identifier if sb else "",
                    "name": stu_b_name,
                },
                "overall_similarity_pct": p.overall_similarity_pct,
                "is_system_derived_aggregate": p.is_system_derived_aggregate,
                "aggregate_method": p.aggregate_method,
                "max_reported_moss_pct": p.max_reported_moss_pct,
                "exam_wide_pct_a": p.exam_wide_pct_a,
                "exam_wide_pct_b": p.exam_wide_pct_b,
                "total_matched_lines": p.total_matched_lines,
                "matched_questions_count": p.matched_questions_count,
                "question_breakdown": q_items,
                "is_current": is_current,
                "reasoning": reasoning,
                "evidence_blocks": evidence_items,
                "review": review_info,
                "review_status": review_info["status"],
                "final_decision": review_info["final_decision"],
            }
        )

        pct_a = (
            p.exam_wide_pct_a
            if p.exam_wide_pct_a is not None
            else max((q["student_a_pct"] for q in q_items), default=0.0)
        )
        pct_b = (
            p.exam_wide_pct_b
            if p.exam_wide_pct_b is not None
            else max((q["student_b_pct"] for q in q_items), default=0.0)
        )
        if not is_current:
            continue  # student summaries reflect the latest run only
        per_student_matches.setdefault(p.student_a_id, []).append(
            {
                "pair_comparison_id": p.id,
                "other_student_id": p.student_b_id,
                "other_student_identifier": sb.student_identifier if sb else "",
                "other_student_name": stu_b_name,
                "this_student_pct": pct_a,
                "other_student_pct": pct_b,
                "overall_aggregate_pct": p.overall_similarity_pct,
                "lines_matched": p.total_matched_lines,
                "question_breakdown": q_items,
                "review_status": review_info["status"],
                "final_decision": review_info["final_decision"],
            }
        )
        per_student_matches.setdefault(p.student_b_id, []).append(
            {
                "pair_comparison_id": p.id,
                "other_student_id": p.student_a_id,
                "other_student_identifier": sa.student_identifier if sa else "",
                "other_student_name": stu_a_name,
                "this_student_pct": pct_b,
                "other_student_pct": pct_a,
                "overall_aggregate_pct": p.overall_similarity_pct,
                "lines_matched": p.total_matched_lines,
                "question_breakdown": q_items,
                "review_status": review_info["status"],
                "final_decision": review_info["final_decision"],
            }
        )

    student_summaries = []
    for sid in sorted(submitted_student_ids):
        stu = students_by_id.get(sid) or db.get(Student, sid)
        matches = sorted(
            per_student_matches.get(sid, []),
            key=lambda m: max(m["this_student_pct"], m["other_student_pct"]),
            reverse=True,
        )
        highest_pct = max(
            (max(m["this_student_pct"], m["other_student_pct"]) for m in matches),
            default=0.0,
        )
        student_summaries.append(
            {
                "student_id": sid,
                "student_identifier": stu.student_identifier if stu else "",
                "full_name": stu.full_name if stu else "",
                "highest_similarity_pct": highest_pct,
                "matched_peers_count": len(matches),
                "matches": matches,
            }
        )

    student_summaries.sort(key=lambda s: s["highest_similarity_pct"], reverse=True)

    # Check unresolved submission mappings for appendix
    unresolved_items: list[dict] = []
    for sub in submissions:
        finalized = [v for v in sub.versions if v.is_finalized]
        if not finalized:
            continue
        latest_v = max(finalized, key=lambda v: v.version_number)
        manifest = sub_repo.get_manifest(exam_id, latest_v.id)
        if manifest and manifest.requires_review:
            stu = students_by_id.get(sub.student_id)
            unresolved_items.append(
                {
                    "student_name": stu.full_name if stu else sub.student_id,
                    "student_identifier": stu.student_identifier if stu else "",
                    "version": latest_v.version_number,
                    "note": "One or more items had uncertain/unidentified question mapping.",
                }
            )

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "exam": {
            "id": exam.id,
            "title": exam.title,
            "status": exam.status.value,
            "closed_at": exam.closed_at.isoformat() if exam.closed_at else None,
            "question_count": len(questions),
            "enrolled_count": len(participants),
            "submitted_count": len(submitted_student_ids),
            "supported_languages": exam.supported_languages or [],
        },
        "disclaimer": (
            "Similarity percentages are reported directly by Stanford MOSS (directional % per submission) "
            "and system-derived aggregates where explicitly labeled. Similarity alone is not proof of "
            "misconduct; final academic judgment belongs exclusively to the teacher."
        ),
        "student_summaries": student_summaries,
        "pair_comparisons": pair_rows,
        "unresolved_mappings": unresolved_items,
        "moss_runs": [
            {
                "id": r.id,
                "mode": r.mode.value,
                "question_id": r.question_id,
                "question_number": questions[r.question_id].question_number
                if r.question_id and r.question_id in questions
                else None,
                "moss_language": r.moss_language,
                "status": r.status.value,
                "moss_report_url": r.moss_report_url,
                "archived_report_path": (
                    f"/api/v1/examinations/{exam.id}/detection/moss-runs/{r.id}/archived-report"
                    if r.archived_index_key
                    else None
                ),
                "error_message": r.error_message,
            }
            for r in runs
        ],
        "latest_job": (
            {
                "id": jobs[0].id,
                "status": jobs[0].status.value,
                "error_details": jobs[0].error_details,
                "result_summary": jobs[0].result_summary,
            }
            if jobs
            else None
        ),
        "errors": [
            {"stage": e.stage, "error_code": e.error_code, "message": e.message}
            for e in errors[:15]
        ],
    }


def export_report_html(report: dict) -> bytes:
    """Render a clean, self-contained print-ready HTML record for teachers."""
    ex = report["exam"]
    esc = html.escape

    student_rows_html = "".join(
        f"""<tr>
          <td><strong>{esc(s['full_name'])}</strong><br/><span class="muted">{esc(s['student_identifier'])}</span></td>
          <td><strong>{s['highest_similarity_pct']:.1f}%</strong></td>
          <td>{
            '<br/>'.join(
                f"{esc(m['other_student_name'])} ({esc(m['other_student_identifier'])}): "
                f"{m['this_student_pct']:.1f}% / {m['other_student_pct']:.1f}% ({m['lines_matched']} lines)"
                for m in s['matches']
            ) if s['matches'] else '<span class="muted">0% – No match reported by MOSS</span>'
          }</td>
        </tr>"""
        for s in report["student_summaries"]
    )

    pairs_html = ""
    for idx, p in enumerate(report["pair_comparisons"], start=1):
        sa, sb = p["student_a"], p["student_b"]
        reasons_li = "".join(f"<li>{esc(r)}</li>" for r in p["reasoning"])
        ev_blocks = ""
        for ev in p["evidence_blocks"][:5]:
            ev_blocks += f"""
            <div class="ev-box">
              <div class="muted"><strong>{esc(ev['mode'] or '')}</strong> ({esc(ev['moss_language'] or '')}) · {ev['matched_lines_count']} matched lines</div>
              <div class="grid-2">
                <div><strong>{esc(sa['name'])}</strong> ({esc(ev['original_path_a'])}, lines {ev['line_start_a']}-{ev['line_end_a']})<pre>{esc((ev['snippet_a'] or '')[:1500])}</pre></div>
                <div><strong>{esc(sb['name'])}</strong> ({esc(ev['original_path_b'])}, lines {ev['line_start_b']}-{ev['line_end_b']})<pre>{esc((ev['snippet_b'] or '')[:1500])}</pre></div>
              </div>
            </div>"""
        rev = p["review"]
        agg_str = (
            f"{p['overall_similarity_pct']:.1f}% (System-derived aggregate)"
            if p["overall_similarity_pct"] is not None
            else "UNAVAILABLE"
        )
        pairs_html += f"""
        <div class="card">
          <h3>Pair #{idx}: {esc(sa['name'])} ({esc(sa['identifier'])}) vs {esc(sb['name'])} ({esc(sb['identifier'])})</h3>
          <p><strong>Overall Aggregate:</strong> {esc(agg_str)} · <strong>Max MOSS %:</strong> {p['max_reported_moss_pct'] or 0:.1f}% · <strong>Total Matched Lines:</strong> {p['total_matched_lines']}</p>
          <h4>Evidence &amp; Reasoning</h4>
          <ul>{reasons_li}</ul>
          <h4>Teacher Review Record</h4>
          <p><strong>Status:</strong> {esc(rev['status'])} · <strong>Reviewer:</strong> {esc(rev['reviewer_id'] or 'Not assigned')} · <strong>Final Decision:</strong> {esc(rev['final_decision'] or 'Pending teacher decision')}</p>
          {f"<p><strong>Teacher Notes:</strong> {esc(rev['teacher_notes'])}</p>" if rev.get('teacher_notes') else ""}
          {ev_blocks}
        </div>"""

    doc_html = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><title>PROCTR MOSS Report – {esc(ex['title'])}</title>
<style>
  body {{ font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #0f172a; margin: 32px auto; max-width: 980px; line-height: 1.5; }}
  h1, h2, h3, h4 {{ margin: 0 0 8px; }}
  .muted {{ color: #64748b; font-size: 12px; }}
  .notice {{ background: #eff6ff; border-left: 4px solid #2563eb; padding: 10px 14px; margin: 14px 0; font-size: 13px; }}
  .card {{ border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px; margin-bottom: 18px; page-break-inside: avoid; }}
  table {{ width: 100%; border-collapse: collapse; margin: 12px 0 22px; font-size: 13px; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }}
  th {{ background: #f1f5f9; }}
  .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }}
  pre {{ background: #f8fafc; border: 1px solid #e2e8f0; padding: 8px; font-size: 11px; white-space: pre-wrap; overflow-x: auto; }}
  .ev-box {{ margin-top: 10px; padding-top: 8px; border-top: 1px dashed #cbd5e1; }}
  @media print {{ body {{ margin: 12px; }} }}
</style></head><body>
  <h1>PROCTR – Stanford MOSS Similarity Report</h1>
  <div class="muted">Exam: <strong>{esc(ex['title'])}</strong> ({esc(ex['id'])}) · Status: {esc(ex['status'])} · Generated: {esc(report['generated_at'])}</div>
  <div class="notice">{esc(report['disclaimer'])}</div>
  <h2>1. Student Similarity Overview ({ex['submitted_count']} Submitted / {ex['enrolled_count']} Enrolled)</h2>
  <table><thead><tr><th>Student</th><th>Highest MOSS %</th><th>Matched Peers &amp; Percentages</th></tr></thead><tbody>{student_rows_html}</tbody></table>
  <h2>2. Pairwise Evidence, Reasoning &amp; Teacher Decision Records</h2>
  {pairs_html or '<p class="muted">No matching pairs reported by Stanford MOSS.</p>'}
</body></html>"""
    return doc_html.encode("utf-8")


def export_report_docx(report: dict) -> bytes:
    """Render a structured Word (.docx) teacher record with summary, reasoning, and code snippets."""
    ex = report["exam"]
    doc = Document()
    doc.add_heading(f"PROCTR MOSS Similarity Report – {ex['title']}", level=0)
    doc.add_paragraph(
        f"Exam ID: {ex['id']} | Status: {ex['status']} | "
        f"Submitted Students: {ex['submitted_count']}/{ex['enrolled_count']} | "
        f"Generated: {report['generated_at']}"
    )
    doc.add_paragraph(f"Notice: {report['disclaimer']}")

    doc.add_heading("1. Student Similarity Overview", level=1)
    tbl = doc.add_table(rows=1, cols=3)
    tbl.style = "Table Grid"
    hdr = tbl.rows[0].cells
    hdr[0].text = "Student"
    hdr[1].text = "Highest MOSS %"
    hdr[2].text = "Peer Comparisons"
    for s in report["student_summaries"]:
        row = tbl.add_row().cells
        row[0].text = f"{s['full_name']} ({s['student_identifier']})"
        row[1].text = f"{s['highest_similarity_pct']:.1f}%"
        row[2].text = (
            "\n".join(
                f"{m['other_student_name']} ({m['other_student_identifier']}): "
                f"{m['this_student_pct']:.1f}% / {m['other_student_pct']:.1f}% ({m['lines_matched']} lines)"
                for m in s["matches"]
            )
            if s["matches"]
            else "0% – No match reported by MOSS"
        )

    doc.add_heading("2. Detailed Pairwise Reasoning, Evidence & Decisions", level=1)
    if not report["pair_comparisons"]:
        doc.add_paragraph("No matching pairs reported by Stanford MOSS.")
    for idx, p in enumerate(report["pair_comparisons"], start=1):
        sa, sb = p["student_a"], p["student_b"]
        doc.add_heading(
            f"Pair #{idx}: {sa['name']} ({sa['identifier']}) vs {sb['name']} ({sb['identifier']})",
            level=2,
        )
        agg_str = (
            f"{p['overall_similarity_pct']:.1f}% (System-derived aggregate)"
            if p["overall_similarity_pct"] is not None
            else "UNAVAILABLE"
        )
        doc.add_paragraph(
            f"Overall Aggregate: {agg_str} | Max MOSS %: {p['max_reported_moss_pct'] or 0:.1f}% | "
            f"Total Matched Lines: {p['total_matched_lines']}"
        )
        doc.add_paragraph("Evidence & Reasoning:", style="Heading 3")
        for r in p["reasoning"]:
            doc.add_paragraph(r, style="List Bullet")

        rev = p["review"]
        doc.add_paragraph("Teacher Review Record:", style="Heading 3")
        doc.add_paragraph(
            f"Status: {rev['status']} | Reviewer: {rev['reviewer_id'] or 'Unassigned'} | "
            f"Final Decision: {rev['final_decision'] or 'Pending'}"
        )
        if rev.get("teacher_notes"):
            doc.add_paragraph(f"Teacher Notes: {rev['teacher_notes']}")

        for ev in p["evidence_blocks"][:3]:
            doc.add_paragraph(
                f"Matched Block ({ev['mode']}, {ev['matched_lines_count']} lines): "
                f"{ev['original_path_a']} [{ev['line_start_a']}-{ev['line_end_a']}] vs "
                f"{ev['original_path_b']} [{ev['line_start_b']}-{ev['line_end_b']}]"
            )
            p_code = doc.add_paragraph()
            run = p_code.add_run(
                f"[{sa['name']}]\n{(ev['snippet_a'] or '')[:800]}\n\n"
                f"[{sb['name']}]\n{(ev['snippet_b'] or '')[:800]}"
            )
            run.font.name = "Consolas"
            run.font.size = Pt(8.5)

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def export_report_pdf(report: dict) -> bytes:
    """Render a clean PDF teacher record report using ReportLab."""
    ex = report["exam"]
    buf = io.BytesIO()
    pdf = SimpleDocTemplate(buf, pagesize=A4, title=f"PROCTR MOSS Report - {ex['title']}")
    styles = getSampleStyleSheet()
    code_style = ParagraphStyle(
        "CodeBlock",
        parent=styles["Code"],
        fontName="Courier",
        fontSize=7.5,
        leading=9.5,
        backColor=colors.HexColor("#f8fafc"),
    )

    story: list = [
        Paragraph(f"PROCTR – Stanford MOSS Similarity Report: {html.escape(ex['title'])}", styles["Title"]),
        Paragraph(
            f"Exam ID: {html.escape(ex['id'])} | Status: {html.escape(ex['status'])} | "
            f"Submitted: {ex['submitted_count']}/{ex['enrolled_count']} | Generated: {html.escape(report['generated_at'])}",
            styles["Normal"],
        ),
        Spacer(1, 8),
        Paragraph(f"<b>Notice:</b> {html.escape(report['disclaimer'])}", styles["BodyText"]),
        Spacer(1, 12),
        Paragraph("1. Student Similarity Overview", styles["Heading2"]),
    ]

    table_data = [["Student", "Highest %", "Peer Matches & Percentages"]]
    for s in report["student_summaries"]:
        peers = (
            "; ".join(
                f"{m['other_student_name']}: {m['this_student_pct']:.1f}% / {m['other_student_pct']:.1f}% ({m['lines_matched']} lines)"
                for m in s["matches"]
            )
            if s["matches"]
            else "0% – No match reported by MOSS"
        )
        table_data.append(
            [
                Paragraph(html.escape(f"{s['full_name']} ({s['student_identifier']})"), styles["BodyText"]),
                f"{s['highest_similarity_pct']:.1f}%",
                Paragraph(html.escape(peers), styles["BodyText"]),
            ]
        )
    tbl = Table(table_data, colWidths=[150, 70, 290])
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e2e8f0")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    story.extend([tbl, Spacer(1, 14), Paragraph("2. Pairwise Reasoning, Evidence & Decisions", styles["Heading2"])])

    if not report["pair_comparisons"]:
        story.append(Paragraph("No matching pairs reported by Stanford MOSS.", styles["Normal"]))

    for idx, p in enumerate(report["pair_comparisons"], start=1):
        sa, sb = p["student_a"], p["student_b"]
        story.append(
            Paragraph(
                html.escape(f"Pair #{idx}: {sa['name']} ({sa['identifier']}) vs {sb['name']} ({sb['identifier']})"),
                styles["Heading3"],
            )
        )
        agg_str = (
            f"{p['overall_similarity_pct']:.1f}% (System-derived aggregate)"
            if p["overall_similarity_pct"] is not None
            else "UNAVAILABLE"
        )
        story.append(
            Paragraph(
                html.escape(
                    f"Overall Aggregate: {agg_str} | Max MOSS %: {p['max_reported_moss_pct'] or 0:.1f}% | "
                    f"Total Matched Lines: {p['total_matched_lines']}"
                ),
                styles["BodyText"],
            )
        )
        for r in p["reasoning"]:
            story.append(Paragraph(f"• {html.escape(r)}", styles["BodyText"]))
        rev = p["review"]
        story.append(
            Paragraph(
                html.escape(
                    f"Teacher Review: Status={rev['status']} | Reviewer={rev['reviewer_id'] or 'Unassigned'} | "
                    f"Decision={rev['final_decision'] or 'Pending'}"
                ),
                styles["BodyText"],
            )
        )
        if rev.get("teacher_notes"):
            story.append(Paragraph(html.escape(f"Notes: {rev['teacher_notes']}"), styles["BodyText"]))

        for ev in p["evidence_blocks"][:2]:
            snippet_preview = (
                f"[{sa['name']} - {ev['original_path_a']} L{ev['line_start_a']}-{ev['line_end_a']}]\n"
                f"{(ev['snippet_a'] or '')[:500]}\n"
                f"[{sb['name']} - {ev['original_path_b']} L{ev['line_start_b']}-{ev['line_end_b']}]\n"
                f"{(ev['snippet_b'] or '')[:500]}"
            )
            story.append(
                Paragraph(html.escape(snippet_preview).replace("\n", "<br/>"), code_style)
            )
        story.append(Spacer(1, 10))

    pdf.build(story)
    return buf.getvalue()


def export_teacher_report(db: Session, *, exam_id: str, fmt: str) -> tuple[bytes, str, str]:
    """Generate downloadable report bytes, media_type, and file extension."""
    report = build_teacher_report_data(db, exam_id)
    normalized = fmt.strip().lower()
    if normalized == "html":
        return export_report_html(report), "text/html; charset=utf-8", "html"
    if normalized == "docx":
        return (
            export_report_docx(report),
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "docx",
        )
    if normalized == "pdf":
        return export_report_pdf(report), "application/pdf", "pdf"
    raise ValidationError(f"Unsupported report format '{fmt}'. Choose 'pdf', 'docx', or 'html'.")

"""Assembles complete traceable evidence payloads for student-pair comparisons."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.detection.latest_run import latest_run
from app.database.models.submission import ExtractedCodeBlock, Student
from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository


class EvidenceManager:
    """Builds traceable side-by-side comparison views without fabricating evidence."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.det_repo = DetectionRepository(db)
        self.exam_repo = ExamRepository(db)
        self.sub_repo = SubmissionRepository(db)

    def get_pair_evidence_detail(self, exam_id: str, pair_id: str) -> dict:
        pair = self.det_repo.get_pair_comparison(exam_id, pair_id)
        stu_a = self.db.get(Student, pair.student_a_id)
        stu_b = self.db.get(Student, pair.student_b_id)
        questions = {q.id: q for q in self.exam_repo.list_questions(exam_id)}

        q_comparisons = [
            qc
            for qc in self.det_repo.list_question_comparisons(exam_id)
            if qc.pair_comparison_id == pair.id
        ]
        evidence_records = self.det_repo.list_evidence_for_pair(exam_id, pair.id)
        latest = latest_run(self.db, exam_id)
        moss_runs = {r.id: r for r in self.det_repo.list_moss_runs(exam_id)}

        code_cache: dict[str, ExtractedCodeBlock] = {}
        for cb in self.sub_repo.list_version_code_blocks(pair.submission_version_a_id):
            code_cache[cb.id] = cb
        for cb in self.sub_repo.list_version_code_blocks(pair.submission_version_b_id):
            code_cache[cb.id] = cb

        evidence_items = []
        for ev in evidence_records:
            cb_a = code_cache.get(ev.code_block_a_id) if ev.code_block_a_id else None
            cb_b = code_cache.get(ev.code_block_b_id) if ev.code_block_b_id else None
            qa = questions.get(ev.question_a_id) if ev.question_a_id else None
            qb = questions.get(ev.question_b_id) if ev.question_b_id else None
            run = moss_runs.get(ev.moss_run_id)
            evidence_items.append(
                {
                    "evidence_id": ev.id,
                    "moss_run_id": ev.moss_run_id,
                    "mode": run.mode.value if run else None,
                    "moss_language": run.moss_language if run else None,
                    "moss_report_url": run.moss_report_url if run else None,
                    "question_a": (
                        {"id": qa.id, "question_number": qa.question_number, "title": qa.title}
                        if qa
                        else None
                    ),
                    "question_b": (
                        {"id": qb.id, "question_number": qb.question_number, "title": qb.title}
                        if qb
                        else None
                    ),
                    "cross_question_match": bool(
                        ev.question_a_id and ev.question_b_id and ev.question_a_id != ev.question_b_id
                    ),
                    "file_a_label": ev.file_a_label,
                    "file_b_label": ev.file_b_label,
                    "original_path_a": cb_a.original_path if cb_a else ev.file_a_label,
                    "original_path_b": cb_b.original_path if cb_b else ev.file_b_label,
                    "line_start_a": ev.line_start_a,
                    "line_end_a": ev.line_end_a,
                    "line_start_b": ev.line_start_b,
                    "line_end_b": ev.line_end_b,
                    "matched_lines_count": ev.matched_lines_count,
                    # False = from an earlier run (history), not the latest completed run.
                    "is_current": latest.is_current_run(ev.moss_run_id),
                    "snippet_a": ev.snippet_a,
                    "snippet_b": ev.snippet_b,
                }
            )

        return {
            "pair_comparison_id": pair.id,
            "exam_id": exam_id,
            "student_a": {
                "id": stu_a.id if stu_a else pair.student_a_id,
                "student_identifier": stu_a.student_identifier if stu_a else "",
                "full_name": stu_a.full_name if stu_a else "",
                "submission_version_id": pair.submission_version_a_id,
            },
            "student_b": {
                "id": stu_b.id if stu_b else pair.student_b_id,
                "student_identifier": stu_b.student_identifier if stu_b else "",
                "full_name": stu_b.full_name if stu_b else "",
                "submission_version_id": pair.submission_version_b_id,
            },
            "overall_similarity_pct": pair.overall_similarity_pct,
            "is_system_derived_aggregate": pair.is_system_derived_aggregate,
            "aggregate_method": pair.aggregate_method,
            "aggregate_status": pair.aggregate_status,
            "max_reported_moss_pct": pair.max_reported_moss_pct,
            "exam_wide_pct_a": pair.exam_wide_pct_a,
            "exam_wide_pct_b": pair.exam_wide_pct_b,
            "exam_wide_moss_report_url": (
                moss_runs[pair.exam_wide_moss_run_id].moss_report_url
                if pair.exam_wide_moss_run_id and pair.exam_wide_moss_run_id in moss_runs
                else None
            ),
            "total_matched_lines": pair.total_matched_lines,
            "matched_questions_count": pair.matched_questions_count,
            "summary_notes": pair.summary_notes,
            # False = this pair was not found in the latest completed detection run.
            "is_current": latest.is_current_pair(pair.id),
            "latest_completed_job_id": latest.job.id if latest.job else None,
            "question_wise_comparisons": [
                {
                    "id": qc.id,
                    "question_id": qc.question_id,
                    "question_number": (
                        questions[qc.question_id].question_number
                        if qc.question_id in questions
                        else None
                    ),
                    "student_a_pct": qc.student_a_pct,
                    "student_b_pct": qc.student_b_pct,
                    "lines_matched": qc.lines_matched,
                    "moss_report_url": qc.moss_report_url,
                    "is_current": latest.is_current_run(qc.moss_run_id),
                }
                for qc in q_comparisons
            ],
            "evidence_blocks": evidence_items,
            "review": (
                {
                    "id": pair.review.id,
                    "status": pair.review.status.value,
                    "reviewer_id": pair.review.reviewer_id,
                    "teacher_notes": pair.review.teacher_notes,
                    "final_decision": pair.review.final_decision,
                    "decision_timestamp": pair.review.decision_timestamp,
                }
                if pair.review
                else None
            ),
        }

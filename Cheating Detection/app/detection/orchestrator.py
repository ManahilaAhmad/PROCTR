"""Main detection orchestrator coordinating question-wise and exam-wide MOSS pipelines."""

from __future__ import annotations

import hashlib
import logging
from datetime import datetime, timezone

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.exceptions import MossIntegrationError, ValidationError
from app.database.models.detection import (
    EvidenceRecord,
    MossResult,
    MossRun,
    ProcessingError,
    ProcessingJob,
    QuestionWiseComparison,
    ReviewHistory,
    StudentPairComparison,
    TeacherReview,
)
from app.database.models.enums import (
    ExamStatus,
    JobStatus,
    MossRunMode,
    MossRunStatus,
    ReviewStatus,
)
from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository, is_question_archived
from app.database.repositories.submission_repo import SubmissionRepository
from app.detection.exam_wide import collect_exam_wide_batches
from app.detection.latest_run import latest_successful_job
from app.detection.question_wise import collect_question_wise_batches
from app.detection.similarity_aggregator import compute_overall_pair_similarity
from app.moss.client import MossClientProtocol, OfficialMossScriptClient
from app.moss.run_manager import MossRunManager
from app.moss.submission_builder import StagedMossJob
from app.storage.interfaces import StorageBackend

logger = logging.getLogger(__name__)


def _canonical_pair(
    stu_a: str, ver_a: str, stu_b: str, ver_b: str
) -> tuple[str, str, str, str, bool]:
    """Order student IDs deterministically so (A, B) and (B, A) share one pair record."""
    if stu_a <= stu_b:
        return stu_a, ver_a, stu_b, ver_b, False
    return stu_b, ver_b, stu_a, ver_a, True


def _resolve_file_ref_from_label(
    label: str, staged: StagedMossJob | None
) -> tuple[str | None, str | None]:
    """Resolve (question_id, code_block_id) from a MOSS file/dir label using staged refs."""
    if not staged:
        return None, None
    clean = label.strip().rstrip("/")
    if clean in staged.path_to_file_ref:
        ref = staged.path_to_file_ref[clean]
        return ref.question_id, ref.code_block_id
    # Directory mode may show just alias or alias/subpath; match suffix or alias prefix
    for rel_path, ref in staged.path_to_file_ref.items():
        if rel_path == clean or rel_path.endswith(clean) or clean.endswith(rel_path):
            return ref.question_id, ref.code_block_id
    # If only one file for that alias, resolve to it
    alias = clean.split("/")[0]
    info = staged.alias_to_student.get(alias)
    if info and len(info.get("files", [])) == 1:
        f = info["files"][0]
        return f.get("question_id"), f.get("code_block_id")
    return None, None


class DetectionOrchestrator:
    """Runs persistent automatic cheating detection workflows for closed examinations."""

    def __init__(
        self,
        db: Session,
        storage: StorageBackend,
        *,
        moss_client: MossClientProtocol | None = None,
        http_client: httpx.Client | None = None,
        settings: Settings | None = None,
    ) -> None:
        self.db = db
        self.storage = storage
        self.settings = settings or get_settings()
        self.moss_client = moss_client or OfficialMossScriptClient(self.settings)
        self.http_client = http_client
        self.exam_repo = ExamRepository(db)
        self.sub_repo = SubmissionRepository(db)
        self.det_repo = DetectionRepository(db)

    def close_exam_and_run_detection(
        self,
        *,
        exam_id: str,
        force_new_run: bool = False,
    ) -> ProcessingJob:
        """Close an examination and automatically trigger the persistent detection job."""
        exam = self.exam_repo.get_exam(exam_id)
        if exam.status != ExamStatus.CLOSED and exam.status not in {
            ExamStatus.DETECTING,
            ExamStatus.COMPLETED,
            ExamStatus.COMPLETED_WITH_ERRORS,
        }:
            exam.status = ExamStatus.CLOSED
            exam.closed_at = datetime.now(timezone.utc)
            self.db.flush()

        return self.run_detection_for_exam(exam_id=exam_id, force_new_run=force_new_run)

    def _idempotency_key(self, exam_id: str, finalized_versions: list) -> str:
        """Same MOSS input -> same key, so the same work is never run twice.

        The input is: the students' latest submission versions, the exam's current
        (non-archived) questions, and its starter/base files. Renaming or renumbering a
        question does not change what MOSS compares, so it does not change the key.
        """
        version_sig = ",".join(sorted(f"{v.student_id}:{v.id}" for v in finalized_versions))
        sig_hash = hashlib.sha256(version_sig.encode("utf-8")).hexdigest()[:16]
        question_ids = sorted(q.id for q in self.exam_repo.list_questions(exam_id, include_archived=False))
        base_files = sorted(
            f"{bf.question_id or '*'}:{bf.moss_language or '*'}:{bf.sha256}"
            for bf in self.exam_repo.list_base_files(exam_id)
        )
        config_sig = "|".join(question_ids) + "#" + "|".join(base_files)
        config_hash = hashlib.sha256(config_sig.encode("utf-8")).hexdigest()[:16]
        return f"detect:{exam_id}:{sig_hash}:{config_hash}"

    def _reusable(self, exam_id: str, prior: ProcessingJob) -> bool:
        """A successful job can stand for the current results only if it is the latest
        successful run. (After A -> B -> back to A's inputs, A's job is not what is shown.)"""
        latest = latest_successful_job(self.db, exam_id)
        return prior.status == JobStatus.SUCCEEDED and latest is not None and latest.id == prior.id

    def start_detection_job(
        self,
        *,
        exam_id: str,
        force_new_run: bool = False,
    ) -> tuple[ProcessingJob, bool]:
        """Close the exam and prepare its detection job WITHOUT running it.

        The caller runs the returned job in the background, so the HTTP request that
        started it can return at once. Returns ``(job, is_new)``; never creates duplicate work:
        - a detection job still queued/running for this exam is returned (is_new=False);
        - a successful job for exactly the same submissions is returned (is_new=False);
        - a failed job for the same submissions is queued again (is_new=True).
        """
        exam = self.exam_repo.get_exam(exam_id)
        if exam.status != ExamStatus.CLOSED and exam.status not in {
            ExamStatus.DETECTING,
            ExamStatus.COMPLETED,
            ExamStatus.COMPLETED_WITH_ERRORS,
        }:
            exam.status = ExamStatus.CLOSED
            exam.closed_at = datetime.now(timezone.utc)

        active = self.db.scalar(
            select(ProcessingJob)
            .where(
                ProcessingJob.exam_id == exam_id,
                ProcessingJob.job_type == "DETECTION_PIPELINE",
                ProcessingJob.status.in_([JobStatus.QUEUED, JobStatus.RUNNING, JobStatus.RETRYING]),
            )
            .order_by(ProcessingJob.created_at.desc())
        )
        if active:
            self.db.commit()
            return active, False

        finalized_versions = self.sub_repo.get_latest_finalized_versions(exam_id)
        idem_key = None if force_new_run else self._idempotency_key(exam_id, finalized_versions)
        if idem_key:
            prior = self.det_repo.get_job_by_idempotency(idem_key)
            if prior and self._reusable(exam_id, prior):
                self.db.commit()
                return prior, False
            if prior:
                # Same inputs, but that attempt failed or is no longer the latest result:
                # run that job again (the idempotency key is unique, so a second row cannot exist).
                prior.status = JobStatus.QUEUED
                prior.error_details = None
                prior.completed_at = None
                prior.retry_count = (prior.retry_count or 0) + 1
                self.db.commit()
                return prior, True

        job = ProcessingJob(
            exam_id=exam_id,
            job_type="DETECTION_PIPELINE",
            idempotency_key=idem_key,
            status=JobStatus.QUEUED,
            payload={"finalized_version_ids": [v.id for v in finalized_versions]},
        )
        self.db.add(job)
        self.db.commit()
        return job, True

    def run_detection_for_exam(
        self,
        *,
        exam_id: str,
        force_new_run: bool = False,
        existing_job: ProcessingJob | None = None,
    ) -> ProcessingJob:
        """Execute question-wise and exam-wide MOSS runs and build evidence + reviews."""
        exam = self.exam_repo.get_exam(exam_id)
        finalized_versions = self.sub_repo.get_latest_finalized_versions(exam_id)

        idem_key = None if force_new_run else self._idempotency_key(exam_id, finalized_versions)

        if existing_job is None and idem_key:
            prior = self.det_repo.get_job_by_idempotency(idem_key)
            if prior and self._reusable(exam_id, prior):
                return prior
            if prior:
                existing_job = prior  # re-run that job row (unique key); see start_detection_job

        job = existing_job
        if job is None:
            job = ProcessingJob(
                exam_id=exam_id,
                job_type="DETECTION_PIPELINE",
                idempotency_key=idem_key,
                status=JobStatus.RUNNING,
                started_at=datetime.now(timezone.utc),
                payload={"finalized_version_ids": [v.id for v in finalized_versions]},
            )
            self.db.add(job)
            self.db.flush()
        else:
            job.status = JobStatus.RUNNING
            job.started_at = datetime.now(timezone.utc)
            job.completed_at = None
            job.error_details = None  # an error from an earlier attempt of this job no longer applies
            self.db.flush()

        exam.status = ExamStatus.DETECTING
        self.db.commit()

        if len(finalized_versions) < 2:
            job.status = JobStatus.SUCCEEDED
            job.completed_at = datetime.now(timezone.utc)
            job.result_summary = {
                "message": "Fewer than 2 finalized student submissions; no inter-student comparison executed.",
                "moss_runs": 0,
            }
            exam.status = ExamStatus.COMPLETED
            self.db.commit()
            return job

        run_mgr = MossRunManager(
            self.db,
            self.storage,
            moss_client=self.moss_client,
            http_client=self.http_client,
            settings=self.settings,
        )

        executed_runs: list[tuple[MossRun, dict[str, list], StagedMossJob | None]] = []
        run_errors: list[str] = []

        try:
            # 1. Question-wise MOSS runs
            q_batches = collect_question_wise_batches(
                self.db, exam_id=exam_id, finalized_versions=finalized_versions
            )
            for question, moss_lang, student_blocks, base_files in q_batches:
                try:
                    run, blocks_by_res, staged = run_mgr.execute_run(
                        exam_id=exam_id,
                        job_id=job.id,
                        mode=MossRunMode.QUESTION_WISE,
                        moss_language=moss_lang,
                        question_id=question.id,
                        student_blocks=student_blocks,
                        base_files=base_files,
                        comment=f"Exam {exam.title} Q{question.question_number} {moss_lang}",
                    )
                    executed_runs.append((run, blocks_by_res, staged))
                except MossIntegrationError as exc:
                    run_errors.append(
                        f"Question {question.question_number} ({moss_lang}): {exc.message}"
                    )

            # 2. Entire-exam MOSS runs
            exam_batches = collect_exam_wide_batches(
                self.db, exam_id=exam_id, finalized_versions=finalized_versions
            )
            for moss_lang, student_blocks, base_files in exam_batches:
                try:
                    run, blocks_by_res, staged = run_mgr.execute_run(
                        exam_id=exam_id,
                        job_id=job.id,
                        mode=MossRunMode.EXAM_WIDE,
                        moss_language=moss_lang,
                        question_id=None,
                        student_blocks=student_blocks,
                        base_files=base_files,
                        comment=f"Exam {exam.title} Full {moss_lang}",
                    )
                    executed_runs.append((run, blocks_by_res, staged))
                except MossIntegrationError as exc:
                    run_errors.append(f"Exam-wide ({moss_lang}): {exc.message}")

            # Persist comparisons & evidence from any successful/parsed runs
            # (never destroy prior successful results if only part of a retry failed)
            parsed_runs = [
                (r, bmap, st) for r, bmap, st in executed_runs if r.status == MossRunStatus.PARSED
            ]
            if parsed_runs:
                self._materialize_comparisons_and_reviews(exam_id=exam_id, parsed_runs=parsed_runs)

            job.completed_at = datetime.now(timezone.utc)
            job.result_summary = {
                "question_wise_batches": len(q_batches),
                "exam_wide_batches": len(exam_batches),
                "parsed_runs": len(parsed_runs),
                "errors": run_errors,
            }

            if run_errors and not parsed_runs:
                job.status = JobStatus.FAILED
                job.error_details = "; ".join(run_errors)
                exam.status = ExamStatus.FAILED
            elif run_errors:
                job.status = JobStatus.SUCCEEDED
                job.error_details = "; ".join(run_errors)
                exam.status = ExamStatus.COMPLETED_WITH_ERRORS
            else:
                job.status = JobStatus.SUCCEEDED
                exam.status = ExamStatus.COMPLETED

            self.db.commit()
            return job
        except Exception as exc:
            logger.exception("Unexpected failure in detection pipeline for exam %s", exam_id)
            self.db.rollback()
            job = self.db.get(ProcessingJob, job.id) or job
            exam = self.exam_repo.get_exam(exam_id)
            job.status = JobStatus.FAILED
            job.error_details = f"Unexpected detection error: {exc}"
            job.completed_at = datetime.now(timezone.utc)
            exam.status = ExamStatus.FAILED
            self.db.add(
                ProcessingError(
                    exam_id=exam_id,
                    job_id=job.id,
                    stage="detection_orchestrator",
                    error_code="UNEXPECTED_DETECTION_ERROR",
                    message=str(exc),
                )
            )
            self.db.commit()
            return job

    def _materialize_comparisons_and_reviews(
        self,
        *,
        exam_id: str,
        parsed_runs: list[tuple[MossRun, dict[str, list], StagedMossJob | None]],
    ) -> None:
        """Build StudentPairComparison, QuestionWiseComparison, EvidenceRecord, and TeacherReview."""
        archived_question_ids = {
            q.id for q in self.exam_repo.list_questions(exam_id) if is_question_archived(q)
        }
        archived_question_run_ids = {
            r.id
            for r in self.det_repo.list_moss_runs(exam_id)
            if r.mode == MossRunMode.QUESTION_WISE and r.question_id in archived_question_ids
        }
        # Gather metrics per canonical student pair
        pair_data: dict[tuple[str, str], dict] = {}

        for run, blocks_by_res, staged in parsed_runs:
            results = self.det_repo.list_moss_results_for_run(run.id)
            for mres in results:
                sa, va, sb, vb, swapped = _canonical_pair(
                    mres.student_a_id,
                    mres.submission_version_a_id,
                    mres.student_b_id,
                    mres.submission_version_b_id,
                )
                pa = mres.student_b_pct if swapped else mres.student_a_pct
                pb = mres.student_a_pct if swapped else mres.student_b_pct

                key = (sa, sb)
                if key not in pair_data:
                    pair_data[key] = {
                        "va": va,
                        "vb": vb,
                        "exam_wide": [],
                        "question_wise": [],
                        "results": [],
                    }
                entry = pair_data[key]
                entry["results"].append((run, mres, swapped, blocks_by_res.get(mres.id, []), staged))
                if run.mode == MossRunMode.EXAM_WIDE:
                    entry["exam_wide"].append((run.moss_language, pa, pb, mres.lines_matched, run.id))
                else:
                    entry["question_wise"].append((run, mres, pa, pb))

        for (sa, sb), pdata in pair_data.items():
            agg = compute_overall_pair_similarity(
                exam_wide_results=[(l, pa, pb, ln) for l, pa, pb, ln, _rid in pdata["exam_wide"]],
                question_wise_results=[
                    (r.moss_language, pa, pb, mr.lines_matched)
                    for r, mr, pa, pb in pdata["question_wise"]
                ],
            )
            matched_qids = {
                r.question_id for r, _mr, _pa, _pb in pdata["question_wise"] if r.question_id
            }
            total_lines = (
                sum(ln for _l, _pa, _pb, ln, _rid in pdata["exam_wide"])
                if pdata["exam_wide"]
                else sum(mr.lines_matched for _r, mr, _pa, _pb in pdata["question_wise"])
            )

            pair_comp = self.db.scalar(
                select(StudentPairComparison).where(
                    StudentPairComparison.exam_id == exam_id,
                    StudentPairComparison.student_a_id == sa,
                    StudentPairComparison.student_b_id == sb,
                )
            )
            if not pair_comp:
                pair_comp = StudentPairComparison(
                    exam_id=exam_id,
                    student_a_id=sa,
                    student_b_id=sb,
                    submission_version_a_id=pdata["va"],
                    submission_version_b_id=pdata["vb"],
                )
                self.db.add(pair_comp)
                self.db.flush()

            pair_comp.submission_version_a_id = pdata["va"]
            pair_comp.submission_version_b_id = pdata["vb"]
            pair_comp.overall_similarity_pct = agg.overall_similarity_pct
            pair_comp.is_system_derived_aggregate = agg.is_system_derived_aggregate
            pair_comp.aggregate_method = agg.aggregate_method
            pair_comp.aggregate_status = agg.aggregate_status
            pair_comp.max_reported_moss_pct = agg.max_reported_moss_pct
            pair_comp.total_matched_lines = total_lines
            pair_comp.matched_questions_count = len(matched_qids)
            pair_comp.summary_notes = agg.summary_notes
            if pdata["exam_wide"]:
                _l, epa, epb, _ln, erid = pdata["exam_wide"][0]
                pair_comp.exam_wide_pct_a = epa
                pair_comp.exam_wide_pct_b = epb
                pair_comp.exam_wide_moss_run_id = erid
            self.db.flush()

            # Replace stale QuestionWiseComparison / EvidenceRecord for this pair on re-run
            # while preserving TeacherReview & ReviewHistory audit trail.
            # Results of questions removed in PROCTR (archived) are kept as history: those
            # questions get no new question-wise run, so nothing would replace them.
            for old_ev in self.db.scalars(
                select(EvidenceRecord).where(EvidenceRecord.pair_comparison_id == pair_comp.id)
            ).all():
                if old_ev.moss_run_id in archived_question_run_ids:
                    continue
                self.db.delete(old_ev)
            for old_qc in self.db.scalars(
                select(QuestionWiseComparison).where(
                    QuestionWiseComparison.pair_comparison_id == pair_comp.id
                )
            ).all():
                if old_qc.question_id in archived_question_ids:
                    continue
                self.db.delete(old_qc)
            self.db.flush()

            # Create QuestionWiseComparison records
            qcmp_by_result_id: dict[str, str] = {}
            for run, mres, pa, pb in pdata["question_wise"]:
                if not run.question_id:
                    continue
                qcmp = QuestionWiseComparison(
                    exam_id=exam_id,
                    question_id=run.question_id,
                    moss_run_id=run.id,
                    moss_result_id=mres.id,
                    pair_comparison_id=pair_comp.id,
                    student_a_id=sa,
                    student_b_id=sb,
                    submission_version_a_id=pdata["va"],
                    submission_version_b_id=pdata["vb"],
                    student_a_pct=pa,
                    student_b_pct=pb,
                    lines_matched=mres.lines_matched,
                    moss_report_url=run.moss_report_url,
                )
                self.db.add(qcmp)
                self.db.flush()
                qcmp_by_result_id[mres.id] = qcmp.id

            # Create EvidenceRecord entries preserving cross-question provenance
            for run, mres, swapped, blocks, staged in pdata["results"]:
                for blk in blocks:
                    label_a = blk.file_b_label if swapped else blk.file_a_label
                    label_b = blk.file_a_label if swapped else blk.file_b_label
                    ls_a = blk.line_start_b if swapped else blk.line_start_a
                    le_a = blk.line_end_b if swapped else blk.line_end_a
                    ls_b = blk.line_start_a if swapped else blk.line_start_b
                    le_b = blk.line_end_a if swapped else blk.line_end_b
                    snip_a = blk.snippet_b if swapped else blk.snippet_a
                    snip_b = blk.snippet_a if swapped else blk.snippet_b

                    qa_id, cb_a_id = _resolve_file_ref_from_label(label_a, staged)
                    qb_id, cb_b_id = _resolve_file_ref_from_label(label_b, staged)
                    if not qa_id and run.question_id:
                        qa_id = run.question_id
                    if not qb_id and run.question_id:
                        qb_id = run.question_id

                    ev = EvidenceRecord(
                        exam_id=exam_id,
                        moss_run_id=run.id,
                        moss_result_id=mres.id,
                        pair_comparison_id=pair_comp.id,
                        question_wise_comparison_id=qcmp_by_result_id.get(mres.id),
                        question_a_id=qa_id,
                        question_b_id=qb_id,
                        code_block_a_id=cb_a_id,
                        code_block_b_id=cb_b_id,
                        file_a_label=label_a,
                        file_b_label=label_b,
                        line_start_a=ls_a,
                        line_end_a=le_a,
                        line_start_b=ls_b,
                        line_end_b=le_b,
                        matched_lines_count=blk.matched_lines_count,
                        snippet_a=snip_a,
                        snippet_b=snip_b,
                    )
                    self.db.add(ev)

            # Ensure TeacherReview record exists (human-in-the-loop)
            existing_rev = self.db.scalar(
                select(TeacherReview).where(
                    TeacherReview.pair_comparison_id == pair_comp.id
                )
            )
            if not existing_rev:
                rev = TeacherReview(
                    exam_id=exam_id,
                    pair_comparison_id=pair_comp.id,
                    status=ReviewStatus.PENDING,
                )
                self.db.add(rev)
                self.db.flush()
                self.db.add(
                    ReviewHistory(
                        review_id=rev.id,
                        exam_id=exam_id,
                        actor_id="system",
                        previous_status=None,
                        new_status=ReviewStatus.PENDING.value,
                        notes="Comparison evidence generated for teacher review",
                    )
                )
        self.db.flush()

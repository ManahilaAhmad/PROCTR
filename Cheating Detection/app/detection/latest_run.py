"""Which stored results belong to the latest completed detection run.

Re-runs update only the student pairs that MOSS matched in that run; pairs that no longer
match keep their earlier numbers (history is never deleted). So every result is labelled:
a pair is *current* only if the latest successful detection run produced it.

No schema change: this is derived from existing links — each pair/question comparison and
evidence record points at the MOSS run that produced it, and each run belongs to a job.
A job row can run more than once (re-queued after a failure or an exam change), so only
runs created during the job's latest execution (``run.created_at >= job.started_at``) count.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.models.detection import MossRun, ProcessingJob, QuestionWiseComparison, StudentPairComparison
from app.database.models.enums import JobStatus

DETECTION_JOB_TYPE = "DETECTION_PIPELINE"


def _utc(value: datetime | None) -> datetime | None:
    """Comparable UTC timestamps (SQLite returns naive values, Postgres aware ones)."""
    if value is None:
        return None
    return value.replace(tzinfo=None) if value.tzinfo is None else value.astimezone(timezone.utc).replace(tzinfo=None)


@dataclass
class LatestRun:
    job: ProcessingJob | None
    run_ids: set[str] = field(default_factory=set)
    pair_ids: set[str] = field(default_factory=set)

    def is_current_pair(self, pair_id: str) -> bool:
        return pair_id in self.pair_ids

    def is_current_run(self, moss_run_id: str | None) -> bool:
        return moss_run_id is not None and moss_run_id in self.run_ids


def latest_successful_job(db: Session, exam_id: str) -> ProcessingJob | None:
    """The detection job that most recently finished successfully for this exam."""
    jobs = db.scalars(
        select(ProcessingJob).where(
            ProcessingJob.exam_id == exam_id,
            ProcessingJob.job_type == DETECTION_JOB_TYPE,
            ProcessingJob.status == JobStatus.SUCCEEDED,
        )
    ).all()
    if not jobs:
        return None
    return max(jobs, key=lambda j: (_utc(j.completed_at) or datetime.min, _utc(j.created_at) or datetime.min))


def latest_run(db: Session, exam_id: str) -> LatestRun:
    job = latest_successful_job(db, exam_id)
    if job is None:
        return LatestRun(job=None)
    started = _utc(job.started_at)
    runs = db.scalars(select(MossRun).where(MossRun.exam_id == exam_id, MossRun.job_id == job.id)).all()
    run_ids = {r.id for r in runs if started is None or (_utc(r.created_at) or datetime.min) >= started}
    if not run_ids:
        return LatestRun(job=job)
    pair_ids = set(
        db.scalars(
            select(StudentPairComparison.id).where(
                StudentPairComparison.exam_id == exam_id,
                StudentPairComparison.exam_wide_moss_run_id.in_(run_ids),
            )
        ).all()
    )
    pair_ids |= set(
        db.scalars(
            select(QuestionWiseComparison.pair_comparison_id).where(
                QuestionWiseComparison.exam_id == exam_id,
                QuestionWiseComparison.moss_run_id.in_(run_ids),
            )
        ).all()
    )
    return LatestRun(job=job, run_ids=run_ids, pair_ids=pair_ids)

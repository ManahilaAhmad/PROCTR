"""Persistent job retry and server-restart recovery manager."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, ValidationError
from app.database.models.detection import ProcessingJob
from app.database.models.enums import JobStatus
from app.database.repositories.detection_repo import DetectionRepository
from app.detection.orchestrator import DetectionOrchestrator
from app.storage.interfaces import StorageBackend


class PersistentJobManager:
    """Handles retries of failed jobs and recovery of interrupted RUNNING jobs after restart."""

    def __init__(self, db: Session, storage: StorageBackend) -> None:
        self.db = db
        self.storage = storage
        self.det_repo = DetectionRepository(db)

    def recover_interrupted_jobs(self) -> int:
        """Mark jobs left in RUNNING after a hard restart as RETRYING so they are visible/retryable."""
        interrupted = list(
            self.db.scalars(
                # QUEUED too: background jobs that were prepared but never ran before a restart.
                select(ProcessingJob).where(ProcessingJob.status.in_([JobStatus.RUNNING, JobStatus.QUEUED]))
            ).all()
        )
        for job in interrupted:
            job.status = JobStatus.FAILED
            job.error_details = (
                "Job was interrupted by an application restart before it finished. "
                "Use retry to re-run safely."
            )
        if interrupted:
            self.db.commit()
        return len(interrupted)

    def retry_job(self, exam_id: str, job_id: str) -> ProcessingJob:
        job = self.det_repo.get_job(exam_id, job_id)
        if job.status not in {JobStatus.FAILED, JobStatus.RETRYING}:
            raise ConflictError(
                f"Job '{job_id}' is in status '{job.status.value}' and cannot be retried"
            )
        if job.retry_count >= job.max_retries:
            raise ValidationError(
                f"Job '{job_id}' has reached maximum retry limit ({job.max_retries})"
            )

        job.retry_count += 1
        job.status = JobStatus.RETRYING
        self.db.commit()

        orchestrator = DetectionOrchestrator(self.db, self.storage)
        return orchestrator.run_detection_for_exam(
            exam_id=exam_id, force_new_run=True, existing_job=job
        )

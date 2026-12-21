"""Runs a prepared detection job in a background thread.

Starting detection used to be one HTTP request that stayed open for the whole MOSS run.
HTTP clients give up on long waits (Node's fetch stops waiting for response headers after
300 s), so a slow but successful run looked failed. Now the request only prepares the job
(``DetectionOrchestrator.start_detection_job``) and returns; the job runs here, and callers
follow it through the existing job/status endpoints.
"""

from __future__ import annotations

import logging
import threading
from datetime import datetime, timezone
from typing import Callable

from sqlalchemy.orm import Session

from app.database.models.detection import ProcessingJob
from app.database.models.enums import JobStatus
from app.detection.orchestrator import DetectionOrchestrator
from app.storage.interfaces import StorageBackend

logger = logging.getLogger(__name__)


def run_detection_job(
    session_factory: Callable[[], Session],
    storage: StorageBackend,
    *,
    exam_id: str,
    job_id: str,
    orchestrator_factory: Callable[[Session, StorageBackend], DetectionOrchestrator] = DetectionOrchestrator,
) -> None:
    """Run one prepared job to completion with its own database session."""
    db = session_factory()
    try:
        job = db.get(ProcessingJob, job_id)
        if job is None:
            logger.error("Detection job %s no longer exists; nothing to run", job_id)
            return
        orchestrator_factory(db, storage).run_detection_for_exam(exam_id=exam_id, existing_job=job)
    except Exception as exc:  # the orchestrator records its own failures; this is a last resort
        logger.exception("Background detection job %s crashed", job_id)
        try:
            db.rollback()
            job = db.get(ProcessingJob, job_id)
            if job is not None and job.status in {JobStatus.QUEUED, JobStatus.RUNNING}:
                job.status = JobStatus.FAILED
                job.error_details = f"Background detection error: {exc}"
                job.completed_at = datetime.now(timezone.utc)
                db.commit()
        except Exception:  # pragma: no cover
            logger.exception("Could not record failure of detection job %s", job_id)
    finally:
        db.close()


def launch_detection_job(
    session_factory: Callable[[], Session],
    storage: StorageBackend,
    *,
    exam_id: str,
    job_id: str,
) -> threading.Thread:
    """Start ``run_detection_job`` in a daemon thread and return the thread."""
    thread = threading.Thread(
        target=run_detection_job,
        args=(session_factory, storage),
        kwargs={"exam_id": exam_id, "job_id": job_id},
        name=f"detection-{job_id}",
        daemon=True,
    )
    thread.start()
    return thread

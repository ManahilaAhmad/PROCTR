"""Repository layer abstracting database operations behind clean domain interfaces."""

from app.database.repositories.detection_repo import DetectionRepository
from app.database.repositories.exam_repo import ExamRepository
from app.database.repositories.submission_repo import SubmissionRepository

__all__ = ["ExamRepository", "SubmissionRepository", "DetectionRepository"]

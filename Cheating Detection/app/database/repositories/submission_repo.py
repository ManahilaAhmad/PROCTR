"""Repository for students, participants, submissions, extracted artifacts, and manifests."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ExamIsolationError, NotFoundError
from app.database.models.submission import (
    ExamParticipant,
    ExtractedArchiveFile,
    ExtractedCodeBlock,
    ExtractedOutput,
    ParsedDocument,
    QuestionMapping,
    ScreenshotReference,
    Student,
    Submission,
    SubmissionManifest,
    SubmissionVersion,
    UploadedFile,
)


class SubmissionRepository:
    """Data-access operations for student submissions with strict exam isolation."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_or_create_student(
        self,
        *,
        student_identifier: str,
        full_name: str,
        email: str | None = None,
        proctr_student_id: str | None = None,
    ) -> Student:
        student = None
        if proctr_student_id:
            student = self.db.scalar(
                select(Student).where(Student.proctr_student_id == proctr_student_id)
            )
        if not student:
            student = self.db.scalar(
                select(Student).where(Student.student_identifier == student_identifier)
            )
        if student:
            if proctr_student_id and not student.proctr_student_id:
                student.proctr_student_id = proctr_student_id
            return student
        student = Student(
            student_identifier=student_identifier,
            full_name=full_name,
            email=email,
            proctr_student_id=proctr_student_id,
        )
        self.db.add(student)
        self.db.flush()
        return student

    def ensure_participant(self, exam_id: str, student_id: str) -> ExamParticipant:
        participant = self.db.scalar(
            select(ExamParticipant).where(
                ExamParticipant.exam_id == exam_id,
                ExamParticipant.student_id == student_id,
            )
        )
        if participant:
            return participant
        participant = ExamParticipant(exam_id=exam_id, student_id=student_id)
        self.db.add(participant)
        self.db.flush()
        return participant

    def is_participant(self, exam_id: str, student_id: str) -> bool:
        return (
            self.db.scalar(
                select(ExamParticipant).where(
                    ExamParticipant.exam_id == exam_id,
                    ExamParticipant.student_id == student_id,
                )
            )
            is not None
        )

    def list_participants(self, exam_id: str) -> list[Student]:
        stmt = (
            select(Student)
            .join(ExamParticipant, ExamParticipant.student_id == Student.id)
            .where(ExamParticipant.exam_id == exam_id)
            .order_by(Student.student_identifier)
        )
        return list(self.db.scalars(stmt).all())

    def get_or_create_submission(
        self,
        exam_id: str,
        student_id: str,
        proctr_submission_id: str | None = None,
    ) -> Submission:
        if not self.is_participant(exam_id, student_id):
            raise ExamIsolationError(
                f"Student '{student_id}' is not enrolled as a participant of exam '{exam_id}'"
            )
        sub = self.db.scalar(
            select(Submission).where(
                Submission.exam_id == exam_id, Submission.student_id == student_id
            )
        )
        if sub:
            if proctr_submission_id and not sub.proctr_submission_id:
                sub.proctr_submission_id = proctr_submission_id
            return sub
        sub = Submission(
            exam_id=exam_id,
            student_id=student_id,
            proctr_submission_id=proctr_submission_id,
            latest_version_number=0,
        )
        self.db.add(sub)
        self.db.flush()
        return sub

    def create_submission_version(
        self,
        *,
        submission: Submission,
        is_finalized: bool = True,
        proctr_submission_id: str | None = None,
    ) -> SubmissionVersion:
        from datetime import datetime, timezone

        next_version = submission.latest_version_number + 1
        submission.latest_version_number = next_version
        version = SubmissionVersion(
            submission_id=submission.id,
            exam_id=submission.exam_id,
            student_id=submission.student_id,
            proctr_submission_id=proctr_submission_id or submission.proctr_submission_id,
            version_number=next_version,
            is_finalized=is_finalized,
            processing_status="PROCESSING",
            finalized_at=datetime.now(timezone.utc) if is_finalized else None,
        )
        self.db.add(version)
        self.db.flush()
        return version

    def get_submission(self, exam_id: str, submission_id: str) -> Submission:
        stmt = (
            select(Submission)
            .where(Submission.id == submission_id, Submission.exam_id == exam_id)
            .options(selectinload(Submission.versions))
        )
        sub = self.db.scalar(stmt)
        if not sub:
            raise NotFoundError(
                f"Submission '{submission_id}' not found in examination '{exam_id}'"
            )
        return sub

    def list_submissions(self, exam_id: str) -> list[Submission]:
        stmt = (
            select(Submission)
            .where(Submission.exam_id == exam_id)
            .options(selectinload(Submission.versions))
            .order_by(Submission.created_at.asc())
        )
        return list(self.db.scalars(stmt).all())

    def get_latest_finalized_versions(self, exam_id: str) -> list[SubmissionVersion]:
        submissions = self.list_submissions(exam_id)
        latest: list[SubmissionVersion] = []
        for sub in submissions:
            finalized = [v for v in sub.versions if v.is_finalized]
            if finalized:
                latest.append(max(finalized, key=lambda v: v.version_number))
        return latest

    def list_version_code_blocks(self, submission_version_id: str) -> list[ExtractedCodeBlock]:
        stmt = select(ExtractedCodeBlock).where(
            ExtractedCodeBlock.submission_version_id == submission_version_id
        )
        return list(self.db.scalars(stmt).all())

    def list_version_outputs(self, submission_version_id: str) -> list[ExtractedOutput]:
        stmt = select(ExtractedOutput).where(
            ExtractedOutput.submission_version_id == submission_version_id
        )
        return list(self.db.scalars(stmt).all())

    def list_version_screenshots(self, submission_version_id: str) -> list[ScreenshotReference]:
        stmt = select(ScreenshotReference).where(
            ScreenshotReference.submission_version_id == submission_version_id
        )
        return list(self.db.scalars(stmt).all())

    def list_version_mappings(self, submission_version_id: str) -> list[QuestionMapping]:
        stmt = select(QuestionMapping).where(
            QuestionMapping.submission_version_id == submission_version_id
        )
        return list(self.db.scalars(stmt).all())

    def list_version_uploads(self, submission_version_id: str) -> list[UploadedFile]:
        stmt = select(UploadedFile).where(
            UploadedFile.submission_version_id == submission_version_id
        )
        return list(self.db.scalars(stmt).all())

    def list_version_archive_files(
        self, submission_version_id: str
    ) -> list[ExtractedArchiveFile]:
        stmt = select(ExtractedArchiveFile).where(
            ExtractedArchiveFile.submission_version_id == submission_version_id
        )
        return list(self.db.scalars(stmt).all())

    def list_version_parsed_docs(self, submission_version_id: str) -> list[ParsedDocument]:
        stmt = select(ParsedDocument).where(
            ParsedDocument.submission_version_id == submission_version_id
        )
        return list(self.db.scalars(stmt).all())

    def get_manifest(self, exam_id: str, submission_version_id: str) -> SubmissionManifest | None:
        return self.db.scalar(
            select(SubmissionManifest).where(
                SubmissionManifest.exam_id == exam_id,
                SubmissionManifest.submission_version_id == submission_version_id,
            )
        )

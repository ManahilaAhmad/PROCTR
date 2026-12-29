"""Domain exceptions with HTTP status code mappings."""

from __future__ import annotations


class ProctrMossError(Exception):
    """Base exception for all module domain errors."""

    status_code: int = 400
    error_code: str = "PROCTR_MOSS_ERROR"

    def __init__(self, message: str, *, details: dict | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.details = details or {}


class NotFoundError(ProctrMossError):
    status_code = 404
    error_code = "NOT_FOUND"


class ConflictError(ProctrMossError):
    status_code = 409
    error_code = "CONFLICT"


class ValidationError(ProctrMossError):
    status_code = 422
    error_code = "VALIDATION_ERROR"


class SecurityViolationError(ProctrMossError):
    status_code = 400
    error_code = "SECURITY_VIOLATION"


class StorageError(ProctrMossError):
    status_code = 500
    error_code = "STORAGE_ERROR"


class DocumentProcessingError(ProctrMossError):
    status_code = 422
    error_code = "DOCUMENT_PROCESSING_ERROR"


class MossIntegrationError(ProctrMossError):
    status_code = 502
    error_code = "MOSS_INTEGRATION_ERROR"


class ExamIsolationError(ProctrMossError):
    status_code = 403
    error_code = "EXAM_ISOLATION_VIOLATION"

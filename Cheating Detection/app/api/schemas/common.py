"""Common response and health check schemas."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class ErrorResponse(BaseModel):
    error_code: str
    message: str
    details: dict[str, Any] = Field(default_factory=dict)


class HealthResponse(BaseModel):
    status: str
    app_name: str
    environment: str
    database: str
    storage: str
    ocr_engine: str
    moss_script_present: bool
    perl_available: bool

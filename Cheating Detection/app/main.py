"""FastAPI application entry point for the PROCTR MOSS Cheating Detection Module."""

from __future__ import annotations

import hmac
import os
import sys
import threading
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.routes import dashboard, detection, examinations, integration, reviews, submissions
from app.api.schemas.common import HealthResponse
from app.core.config import get_settings
from app.core.exceptions import ProctrMossError
from app.core.logging import configure_logging
from app.database.session import get_engine, get_session_factory, init_db
from app.jobs.queue import PersistentJobManager
from app.api.deps import build_storage


def _exit_when_parent_exits() -> None:
    """When PROCTR's backend runs this service, stop as soon as the backend is gone.

    The backend keeps our stdin open; it closes when the backend exits for any reason
    (even a hard kill), so reading stdin to EOF means the backend has stopped.
    """
    if os.environ.get("PROCTR_SUPERVISED") != "1":
        return

    def watch() -> None:
        try:
            while sys.stdin.buffer.read(1024):
                pass
        except Exception:  # pragma: no cover
            pass
        os._exit(0)

    threading.Thread(target=watch, name="proctr-parent-watch", daemon=True).start()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _exit_when_parent_exits()
    settings = get_settings()
    configure_logging(settings.log_level)
    settings.resolved_storage_root()  # temp/staging folder is still used for MOSS runs
    init_db()
    # Recover any jobs interrupted in RUNNING state during an unexpected restart
    db = get_session_factory()()
    try:
        PersistentJobManager(db, build_storage()).recover_interrupted_jobs()
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description=(
            "Standalone, integration-ready MOSS-Based Cheating Detection Module for "
            "PROCTR: Secure Lab Exam Management System."
        ),
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def require_service_token(request: Request, call_next):
        # When integrated with PROCTR, only PROCTR's backend (holding the shared token) may call in.
        expected = settings.service_token.strip()
        if expected and request.url.path != "/health":
            supplied = request.headers.get("x-proctr-service-token", "")
            if not hmac.compare_digest(supplied.encode(), expected.encode()):
                return JSONResponse(
                    status_code=401,
                    content={"error_code": "UNAUTHORIZED", "message": "Missing or invalid service token."},
                )
        return await call_next(request)

    @app.exception_handler(ProctrMossError)
    async def domain_error_handler(_request: Request, exc: ProctrMossError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error_code": exc.error_code,
                "message": exc.message,
                "details": exc.details,
            },
        )

    @app.get("/health", response_model=HealthResponse, tags=["Health"])
    def health_check() -> HealthResponse:
        db_ok = "ok"
        try:
            with get_engine().connect() as conn:
                conn.execute(text("SELECT 1"))
        except Exception as exc:  # pragma: no cover
            db_ok = f"error: {exc}"

        storage_ok = "ok"
        try:
            if settings.storage_backend == "supabase":
                build_storage()
            elif not settings.resolved_storage_root().exists():
                storage_ok = "missing"
        except Exception as exc:  # pragma: no cover
            storage_ok = f"error: {exc}"

        perl_path = settings.resolved_perl_executable()
        perl_ok = Path(perl_path).exists() or perl_path == "perl"

        return HealthResponse(
            status="healthy" if db_ok == "ok" and storage_ok == "ok" else "degraded",
            app_name=settings.app_name,
            environment=settings.app_env,
            database=db_ok,
            storage=storage_ok,
            ocr_engine=settings.ocr_engine,
            moss_script_present=settings.resolved_moss_script().is_file(),
            perl_available=perl_ok,
        )

    app.include_router(dashboard.router)
    app.include_router(examinations.router)
    app.include_router(submissions.router)
    app.include_router(detection.router)
    app.include_router(reviews.router)
    app.include_router(integration.router)

    return app


app = create_app()

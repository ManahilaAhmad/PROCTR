"""Serves the lightweight standalone test dashboard UI."""

from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import HTMLResponse

router = APIRouter(tags=["Standalone Dashboard"])

TEMPLATE_PATH = Path(__file__).resolve().parent.parent.parent / "ui" / "templates" / "dashboard.html"


@router.get("/", response_class=HTMLResponse, include_in_schema=False)
@router.get("/dashboard", response_class=HTMLResponse, include_in_schema=False)
def serve_dashboard() -> HTMLResponse:
    return HTMLResponse(content=TEMPLATE_PATH.read_text(encoding="utf-8"))

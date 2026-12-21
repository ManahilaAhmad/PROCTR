"""Shared pytest fixtures for isolated DB and local storage per test."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

import app.database.models  # noqa: F401
import app.database.session as session_module
from app.api.deps import build_storage, get_db_session, get_storage
from app.core.config import get_settings
from app.database.session import Base, _configure_sqlite_pragmas
from app.main import create_app
from app.storage.local_storage import LocalStorageBackend


@pytest.fixture()
def tmp_storage(tmp_path: Path) -> LocalStorageBackend:
    return LocalStorageBackend(tmp_path / "storage")


@pytest.fixture()
def db_session(tmp_path: Path) -> Session:
    db_file = tmp_path / "test.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
        future=True,
    )
    _configure_sqlite_pragmas(engine)
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture(autouse=True)
def isolated_settings(tmp_path: Path):
    """Never let tests reach the real (PROCTR/Supabase) database or storage from backend/.env."""
    settings = get_settings()
    settings.database_url = f"sqlite:///{(tmp_path / 'app.db').as_posix()}"
    settings.database_schema = ""
    settings.storage_backend = "local"
    settings.local_storage_root = str(tmp_path / "app_storage")
    settings.service_token = ""  # tests call the API directly, without PROCTR's service token
    session_module._default_engine = None
    session_module._default_session_factory = None
    build_storage.cache_clear()
    yield
    if session_module._default_engine is not None:
        session_module._default_engine.dispose()
    session_module._default_engine = None
    session_module._default_session_factory = None
    build_storage.cache_clear()


@pytest.fixture()
def api_client(db_session: Session, tmp_storage: LocalStorageBackend) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_db_session] = lambda: db_session
    app.dependency_overrides[get_storage] = lambda: tmp_storage
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()

"""Database session management and SQLAlchemy declarative base."""

from __future__ import annotations

import re
from collections.abc import Generator
from pathlib import Path

from sqlalchemy import String, create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Declarative base for all ORM models."""


@compiles(String, "postgresql")
def _unbounded_varchar(type_, compiler, **kw) -> str:  # type: ignore[no-untyped-def]
    """On Postgres, create String columns without a length limit.

    The module was built on SQLite, which never enforces VARCHAR lengths, and some columns
    hold generated text or student file paths that can exceed the declared sizes.
    """
    return "VARCHAR"


def _configure_sqlite_pragmas(engine: Engine) -> None:
    if not str(engine.url).startswith("sqlite"):
        return

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:  # type: ignore[no-untyped-def]
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.close()


def build_engine(database_url: str | None = None) -> Engine:
    """Create a configured SQLAlchemy Engine (SQLite or PostgreSQL)."""
    url = database_url or get_settings().database_url
    connect_args: dict = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
        # Ensure parent directory exists for file-backed SQLite
        if url.startswith("sqlite:///") and not url.startswith("sqlite:///:memory:"):
            db_path = Path(url.replace("sqlite:///", "", 1))
            db_path.parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine(url, connect_args=connect_args, future=True, pool_pre_ping=True)
    _configure_sqlite_pragmas(engine)
    _configure_postgres_schema(engine, get_settings().database_schema if database_url is None else "")
    return engine


def _configure_postgres_schema(engine: Engine, schema: str) -> None:
    """Keep this module's tables in their own schema when sharing PROCTR's Postgres database."""
    if not schema or not str(engine.url).startswith("postgresql"):
        return
    if not re.fullmatch(r"[a-z_][a-z0-9_]{0,62}", schema):
        raise ValueError("DATABASE_SCHEMA must be a lowercase Postgres identifier.")

    @event.listens_for(engine, "connect")
    def _set_search_path(dbapi_connection, _connection_record) -> None:  # type: ignore[no-untyped-def]
        cursor = dbapi_connection.cursor()
        cursor.execute(f"CREATE SCHEMA IF NOT EXISTS {schema}")
        cursor.execute(f"SET search_path TO {schema}")
        cursor.close()
        dbapi_connection.commit()


_default_engine: Engine | None = None
_default_session_factory: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    global _default_engine
    if _default_engine is None:
        _default_engine = build_engine()
    return _default_engine


def get_session_factory() -> sessionmaker[Session]:
    global _default_session_factory
    if _default_session_factory is None:
        _default_session_factory = sessionmaker(
            bind=get_engine(),
            autocommit=False,
            autoflush=False,
            expire_on_commit=False,
        )
    return _default_session_factory


def init_db(engine: Engine | None = None) -> None:
    """Create all tables for standalone startup (Alembic migrations also supported)."""
    import app.database.models  # noqa: F401 - ensures models are registered

    Base.metadata.create_all(bind=engine or get_engine())


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped DB session."""
    factory = get_session_factory()
    db = factory()
    try:
        yield db
    finally:
        db.close()

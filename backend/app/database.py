from __future__ import annotations

from collections.abc import Generator
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


def _normalize_database_url(url: str) -> str:
    # Support standard postgres:// URLs from managed hosts like Render
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://") and "+psycopg" not in url:
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


DATABASE_URL = _normalize_database_url(settings.database_url)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine_kwargs = {"connect_args": connect_args}
if not DATABASE_URL.startswith("sqlite"):
    engine_kwargs["pool_pre_ping"] = True

engine = create_engine(DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _ensure_column_upgrades() -> None:
    """Safely add new educational columns to existing SQLite/Postgres databases without losing user history."""
    inspector = inspect(engine)
    upgrades: dict[str, list[tuple[str, str]]] = {
        "analysis_reports": [
            ("client_token", "VARCHAR(64)"),
        ],
        "scam_articles": [
            ("attack_channel", "VARCHAR(96) DEFAULT 'SMS / WhatsApp / Web'"),
        ],
        "quiz_questions": [
            ("track", "VARCHAR(64) DEFAULT 'banking_upi'"),
            ("question_type", "VARCHAR(48) DEFAULT 'scenario_assessment'"),
            ("difficulty", "VARCHAR(32) DEFAULT 'Intermediate'"),
        ],
        "scam_scenarios": [
            ("lure_channel", "VARCHAR(64) DEFAULT 'SMS / Call'"),
            ("turning_point", "TEXT DEFAULT ''"),
        ],
    }
    with engine.begin() as conn:
        for table_name, cols in upgrades.items():
            if not inspector.has_table(table_name):
                continue
            existing = {c["name"] for c in inspector.get_columns(table_name)}
            for col_name, col_def in cols:
                if col_name not in existing:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}"))


def init_db() -> None:
    from app import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    _ensure_column_upgrades()

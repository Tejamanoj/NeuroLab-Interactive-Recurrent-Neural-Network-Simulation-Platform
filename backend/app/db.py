from datetime import datetime, timezone
import os
from typing import Generator, Optional
from sqlalchemy import inspect, text
from sqlmodel import Field, Session, SQLModel, create_engine


def _resolve_database_url() -> str:
    raw = os.getenv("DATABASE_URL", "sqlite:///./data.db").strip()
    if raw.startswith("postgres://"):
        raw = "postgresql://" + raw[len("postgres://") :]
    return raw


DATABASE_URL = _resolve_database_url()
_connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=_connect_args, pool_pre_ping=True)

_db_initialized = False


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True, min_length=3, max_length=32)
    email: Optional[str] = Field(default=None, index=True, unique=True, max_length=120)
    display_name: str = Field(default="", max_length=64)
    password_hash: str
    created_at: str = Field(default_factory=utc_now_iso)


class UserProgress(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", unique=True, index=True)
    simulations_run: int = Field(default=0)
    problems_solved: int = Field(default=0)
    problems_attempted: int = Field(default=0)
    completed_topics_json: str = Field(default="[]")
    recent_simulations_json: str = Field(default="[]")
    updated_at: str = Field(default_factory=utc_now_iso)


class PracticeProblem(SQLModel, table=True):
    problem_id: str = Field(primary_key=True, max_length=32)
    payload_json: str
    created_at: str = Field(default_factory=utc_now_iso)


class AppConfig(SQLModel, table=True):
    key: str = Field(primary_key=True, max_length=64)
    value: str


def _migrate_user_email_column() -> None:
    inspector = inspect(engine)
    if "user" not in inspector.get_table_names():
        return
    cols = {c["name"] for c in inspector.get_columns("user")}
    if "email" not in cols:
        with engine.begin() as conn:
            conn.execute(text('ALTER TABLE "user" ADD COLUMN email VARCHAR(120)'))
            conn.execute(text('CREATE UNIQUE INDEX IF NOT EXISTS ix_user_email ON "user" (email)'))


def init_db() -> None:
    global _db_initialized
    SQLModel.metadata.create_all(engine)
    _migrate_user_email_column()
    _db_initialized = True


def ensure_db() -> None:
    if not _db_initialized:
        init_db()


def get_session() -> Generator[Session, None, None]:
    ensure_db()
    with Session(engine) as session:
        yield session

from datetime import datetime, timezone
import os
from sqlmodel import Field, SQLModel, create_engine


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


class PracticeProblem(SQLModel, table=True):
    problem_id: str = Field(primary_key=True, max_length=32)
    payload_json: str
    created_at: str = Field(default_factory=utc_now_iso)


def init_db() -> None:
    global _db_initialized
    SQLModel.metadata.create_all(engine)
    _db_initialized = True


def ensure_db() -> None:
    if not _db_initialized:
        init_db()

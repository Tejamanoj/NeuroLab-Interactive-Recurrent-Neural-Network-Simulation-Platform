import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from ..db import AppConfig, User, UserProgress, get_session, utc_now_iso

router = APIRouter(tags=["Auth & Progress"])

USERNAME_RE = re.compile(r"^[a-z0-9_-]{3,32}$")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60  # 30 days


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(text: str) -> bytes:
    padding = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + padding)


def _get_auth_secret(session: Session) -> str:
    env_secret = os.getenv("AUTH_SECRET", "").strip()
    if env_secret:
        return env_secret
    cfg = session.get(AppConfig, "auth_secret")
    if cfg and cfg.value:
        return cfg.value
    generated = secrets.token_hex(32)
    session.add(AppConfig(key="auth_secret", value=generated))
    session.commit()
    return generated


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("ascii"),
        120_000,
    ).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt, expected = stored_hash.split("$", 1)
    except ValueError:
        return False
    actual = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("ascii"),
        120_000,
    ).hex()
    return hmac.compare_digest(actual, expected)


def create_access_token(user_id: int, username: str, secret: str) -> str:
    payload = {
        "uid": user_id,
        "sub": username,
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    encoded = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(secret.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256).digest()
    return f"{encoded}.{_b64url_encode(sig)}"


def verify_access_token(token: str, secret: str) -> Optional[Dict[str, Any]]:
    try:
        encoded, sig_b64 = token.split(".", 1)
        expected_sig = hmac.new(
            secret.encode("utf-8"),
            encoded.encode("ascii"),
            hashlib.sha256,
        ).digest()
        actual_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
        payload = json.loads(_b64url_decode(encoded).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=32)
    email: str = Field(..., min_length=5, max_length=120)
    password: str = Field(..., min_length=4, max_length=128)
    display_name: Optional[str] = Field(default=None, max_length=64)


class LoginRequest(BaseModel):
    identifier: Optional[str] = Field(default=None, max_length=120)
    username: Optional[str] = Field(default=None, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)


class RecentSimulationItem(BaseModel):
    id: str
    arch: str
    title: str
    summary: str
    timestamp: str


class ProgressPayload(BaseModel):
    simulationsRun: int = Field(default=0, ge=0)
    problemsSolved: int = Field(default=0, ge=0)
    problemsAttempted: int = Field(default=0, ge=0)
    completedTopics: List[str] = Field(default_factory=list)
    recentSimulations: List[RecentSimulationItem] = Field(default_factory=list)


def _serialize_user(user: User) -> Dict[str, Any]:
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "displayName": user.display_name or user.username,
    }


def _serialize_progress(prog: UserProgress) -> Dict[str, Any]:
    try:
        topics = json.loads(prog.completed_topics_json or "[]")
    except Exception:
        topics = []
    try:
        recent = json.loads(prog.recent_simulations_json or "[]")
    except Exception:
        recent = []
    return {
        "simulationsRun": prog.simulations_run,
        "problemsSolved": prog.problems_solved,
        "problemsAttempted": prog.problems_attempted,
        "completedTopics": topics,
        "recentSimulations": recent,
    }


def _get_or_create_progress(session: Session, user_id: int) -> UserProgress:
    prog = session.exec(select(UserProgress).where(UserProgress.user_id == user_id)).first()
    if prog is None:
        prog = UserProgress(user_id=user_id)
        session.add(prog)
        session.commit()
        session.refresh(prog)
    return prog


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    session: Session = Depends(get_session),
) -> User:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    token = authorization.split(" ", 1)[1].strip()
    secret = _get_auth_secret(session)
    payload = verify_access_token(token, secret)
    if not payload or "uid" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token",
        )
    user = session.get(User, int(payload["uid"]))
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user


@router.post("/register")
def register(req: RegisterRequest, session: Session = Depends(get_session)):
    username = req.username.strip().lower()
    email = req.email.strip().lower()
    if not USERNAME_RE.match(username):
        raise HTTPException(
            status_code=400,
            detail="Username must be 3-32 characters (letters, numbers, _ or -).",
        )
    if not EMAIL_RE.match(email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address.",
        )

    existing_username = session.exec(select(User).where(User.username == username)).first()
    if existing_username:
        raise HTTPException(status_code=409, detail="Username is already taken.")

    existing_email = session.exec(select(User).where(User.email == email)).first()
    if existing_email:
        raise HTTPException(status_code=409, detail="Email is already registered.")

    display_name = (req.display_name or "").strip() or req.username.strip()
    user = User(
        username=username,
        email=email,
        display_name=display_name,
        password_hash=hash_password(req.password),
    )
    session.add(user)
    session.commit()
    session.refresh(user)

    prog = _get_or_create_progress(session, user.id)  # type: ignore[arg-type]
    secret = _get_auth_secret(session)
    token = create_access_token(user.id, user.username, secret)  # type: ignore[arg-type]

    return {
        "token": token,
        "user": _serialize_user(user),
        "progress": _serialize_progress(prog),
    }


@router.post("/login")
def login(req: LoginRequest, session: Session = Depends(get_session)):
    ident = (req.identifier or req.username or "").strip().lower()
    if not ident:
        raise HTTPException(status_code=400, detail="Please enter your email or username.")

    if "@" in ident:
        user = session.exec(select(User).where(User.email == ident)).first()
    else:
        user = session.exec(select(User).where(User.username == ident)).first()

    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email/username or password.")

    prog = _get_or_create_progress(session, user.id)  # type: ignore[arg-type]
    secret = _get_auth_secret(session)
    token = create_access_token(user.id, user.username, secret)  # type: ignore[arg-type]

    return {
        "token": token,
        "user": _serialize_user(user),
        "progress": _serialize_progress(prog),
    }


@router.get("/me")
def get_me(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    prog = _get_or_create_progress(session, user.id)  # type: ignore[arg-type]
    return {
        "user": _serialize_user(user),
        "progress": _serialize_progress(prog),
    }


@router.get("/progress")
def get_progress(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    prog = _get_or_create_progress(session, user.id)  # type: ignore[arg-type]
    return _serialize_progress(prog)


@router.put("/progress")
def update_progress(
    payload: ProgressPayload,
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    prog = _get_or_create_progress(session, user.id)  # type: ignore[arg-type]
    prog.simulations_run = payload.simulationsRun
    prog.problems_solved = payload.problemsSolved
    prog.problems_attempted = payload.problemsAttempted
    prog.completed_topics_json = json.dumps(list(dict.fromkeys(payload.completedTopics)))
    prog.recent_simulations_json = json.dumps(
        [item.model_dump() for item in payload.recentSimulations[:8]]
    )
    prog.updated_at = utc_now_iso()
    session.add(prog)
    session.commit()
    session.refresh(prog)
    return _serialize_progress(prog)


@router.post("/progress/reset")
def reset_progress(
    user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    prog = _get_or_create_progress(session, user.id)  # type: ignore[arg-type]
    prog.simulations_run = 0
    prog.problems_solved = 0
    prog.problems_attempted = 0
    prog.completed_topics_json = "[]"
    prog.recent_simulations_json = "[]"
    prog.updated_at = utc_now_iso()
    session.add(prog)
    session.commit()
    session.refresh(prog)
    return _serialize_progress(prog)

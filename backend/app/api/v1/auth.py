import secrets
import uuid
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.api.deps import (ACCESS_COOKIE, CSRF_COOKIE, REFRESH_COOKIE, Current, check_csrf,
                          check_origin, current_admin)
from app.core import security
from app.core.config import settings
from app.db.session import get_db
from app.models import Admin, AuthSession
from app.schemas.auth import AdminOut, LoginIn
from app.services import audit
from app.utils.rate_limit import limit

router = APIRouter(prefix="/auth", tags=["auth"])
REFRESH_PATH = "/api/v1/auth"


def _start_session(db: Session, admin: Admin, expires_at: datetime) -> tuple[AuthSession, str]:
    refresh = secrets.token_urlsafe(48)
    session = AuthSession(id=uuid.uuid4(), admin_id=admin.id, expires_at=expires_at,
                          refresh_token_hash=security.token_hash(refresh))
    db.add(session)
    return session, refresh


def _set_cookies(response: Response, session: AuthSession, refresh: str):
    secure = settings.environment == "production"
    remaining = int((session.expires_at - datetime.now(UTC)).total_seconds())
    common = {"secure": secure, "samesite": "strict"}
    response.set_cookie(ACCESS_COOKIE, security.access_token(session.id), httponly=True,
                        path="/api/v1", max_age=settings.access_minutes * 60, **common)
    response.set_cookie(REFRESH_COOKIE, refresh, httponly=True, path=REFRESH_PATH,
                        max_age=remaining, **common)
    # Readable by the page on purpose: it is echoed back in the X-CSRF-Token header.
    response.set_cookie(CSRF_COOKIE, security.csrf_token(session.id), path="/",
                        max_age=remaining, **common)


def _clear_cookies(response: Response):
    response.delete_cookie(ACCESS_COOKIE, path="/api/v1")
    response.delete_cookie(REFRESH_COOKIE, path=REFRESH_PATH)
    response.delete_cookie(CSRF_COOKIE, path="/")


@router.post("/login", response_model=AdminOut,
             dependencies=[Depends(check_origin), Depends(limit("login", 10, 900))])
def login(body: LoginIn, response: Response, db: Session = Depends(get_db)):
    admin = db.scalar(select(Admin).where(func.lower(Admin.email) == body.email.strip().lower()))
    valid = security.verify_password(body.password, admin.password_hash if admin else None)
    if not (valid and admin.is_active):
        audit.record(db, "login_failed", "admin", admin_id=admin.id if admin else None)
        db.commit()
        raise HTTPException(401, "Email or password is incorrect")
    session, refresh = _start_session(
        db, admin, datetime.now(UTC) + timedelta(days=settings.session_days))
    admin.last_login = datetime.now(UTC)
    audit.record(db, "login_succeeded", "admin", admin_id=admin.id, entity_id=admin.id)
    db.commit()
    _set_cookies(response, session, refresh)
    return admin


@router.post("/refresh", response_model=AdminOut, dependencies=[Depends(check_origin)])
def refresh(request: Request, response: Response, db: Session = Depends(get_db)):
    token = request.cookies.get(REFRESH_COOKIE, "")
    # Row lock: two simultaneous refreshes cannot both rotate the same token.
    old = db.scalar(select(AuthSession).where(
        AuthSession.refresh_token_hash == security.token_hash(token)).with_for_update())
    if old is None:
        raise HTTPException(401, "Please sign in")
    check_csrf(request, old.id)
    now = datetime.now(UTC)
    if old.revoked_at is not None:
        # A used token came back, so it may have been copied: end every session.
        db.execute(update(AuthSession).where(AuthSession.admin_id == old.admin_id,
                                             AuthSession.revoked_at.is_(None))
                   .values(revoked_at=now))
        audit.record(db, "refresh_token_reused", "admin", admin_id=old.admin_id)
        db.commit()
        raise HTTPException(401, "Please sign in")
    admin = db.get(Admin, old.admin_id)
    if old.expires_at <= now or not admin.is_active:
        raise HTTPException(401, "Please sign in")
    old.revoked_at = now
    session, new_refresh = _start_session(db, admin, old.expires_at)  # lifetime is not extended
    db.commit()
    _set_cookies(response, session, new_refresh)
    return admin


@router.post("/logout", status_code=204)
def logout(response: Response, current: Current = Depends(current_admin),
           db: Session = Depends(get_db)):
    current.session.revoked_at = datetime.now(UTC)
    audit.record(db, "logout", "admin", admin_id=current.admin.id, entity_id=current.admin.id)
    db.commit()
    _clear_cookies(response)


@router.get("/me", response_model=AdminOut)
def me(current: Current = Depends(current_admin)):
    return current.admin

import hmac
from dataclasses import dataclass
from datetime import UTC, datetime

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import csrf_token, read_access_token
from app.db.session import get_db
from app.models import Admin, AuthSession

ACCESS_COOKIE, REFRESH_COOKIE, CSRF_COOKIE = "uuk_access", "uuk_refresh", "uuk_csrf"


@dataclass
class Current:
    admin: Admin
    session: AuthSession


def check_origin(request: Request):
    origin = request.headers.get("origin")
    if origin and origin not in settings.cors_list:
        raise HTTPException(403, "Request from this site is not allowed")


def check_csrf(request: Request, session_id):
    sent = request.headers.get("x-csrf-token", "")
    if not hmac.compare_digest(sent.encode(), csrf_token(session_id).encode()):
        raise HTTPException(403, "Security check failed. Please reload and try again.")


def current_admin(request: Request, db: Session = Depends(get_db)) -> Current:
    """Guard for every admin route. Also enforces CSRF on anything that changes data."""
    session_id = read_access_token(request.cookies.get(ACCESS_COOKIE, ""))
    session = db.get(AuthSession, session_id) if session_id else None
    if session and session.revoked_at is None and session.expires_at > datetime.now(UTC):
        admin = db.get(Admin, session.admin_id)
        if admin and admin.is_active:
            if request.method not in ("GET", "HEAD", "OPTIONS"):
                check_origin(request)
                check_csrf(request, session.id)
            return Current(admin, session)
    raise HTTPException(401, "Please sign in")

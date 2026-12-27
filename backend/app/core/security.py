import hashlib
import hmac
import secrets
import uuid
from datetime import UTC, datetime, timedelta

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError

from app.core.config import settings

_hasher = PasswordHasher()  # Argon2id
# Checked when an email is unknown, so response time does not reveal which emails exist.
_DUMMY_HASH = _hasher.hash(secrets.token_urlsafe(16))
MIN_PASSWORD = 12


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, stored: str | None) -> bool:
    try:
        return _hasher.verify(stored or _DUMMY_HASH, password) and stored is not None
    except (VerificationError, InvalidHashError):
        return False


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def access_token(session_id: uuid.UUID) -> str:
    expires = datetime.now(UTC) + timedelta(minutes=settings.access_minutes)
    return jwt.encode({"sid": str(session_id), "exp": expires}, settings.jwt_secret, "HS256")


def read_access_token(token: str) -> uuid.UUID | None:
    try:
        claims = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"],
                            options={"require": ["exp", "sid"]})
        return uuid.UUID(claims["sid"])
    except (jwt.InvalidTokenError, ValueError):
        return None


def csrf_token(session_id: uuid.UUID) -> str:
    """Bound to the session, so a planted cookie value is useless."""
    return hmac.new(settings.jwt_secret.encode(), f"csrf:{session_id}".encode(),
                    hashlib.sha256).hexdigest()

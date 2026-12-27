import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlalchemy import select

from app.core.config import settings
from app.models import AuditLog
from app.utils import rate_limit
from scripts.create_admin import save_admin

EMAIL, PASSWORD = "admin@example.test", "correct-horse-battery"


@pytest.fixture
def admin(db):
    rate_limit.reset()
    return save_admin(db, EMAIL, PASSWORD, "Test Admin")


def login(client, password=PASSWORD, email=EMAIL):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})


def csrf(client):
    return {"X-CSRF-Token": client.cookies.get("uuk_csrf")}


def test_admin_routes_need_sign_in(client):
    for path in ("/api/v1/admin/dashboard", "/api/v1/auth/me"):
        assert client.get(path).status_code == 401


def test_login_cookies_and_dashboard(client, admin):
    response = login(client)
    assert response.status_code == 200 and "password" not in response.text
    cookies = response.headers.get_list("set-cookie")
    for name, readable in (("uuk_access", False), ("uuk_refresh", False), ("uuk_csrf", True)):
        cookie = next(c for c in cookies if c.startswith(name)).lower()
        assert ("httponly" not in cookie) == readable and "samesite=strict" in cookie
    board = client.get("/api/v1/admin/dashboard")
    assert board.status_code == 200 and board.headers["cache-control"] == "no-store"
    assert board.json()["summary"]["available_balance_paise"] == 0


def test_wrong_password_and_unknown_email_look_the_same(client, admin, db):
    a, b = login(client, "wrong-password"), login(client, email="nobody@example.test")
    assert a.status_code == b.status_code == 401 and a.json() == b.json()
    assert db.scalars(select(AuditLog.action).where(AuditLog.action == "login_failed")).all() == [
        "login_failed"] * 2


def test_login_rate_limit_and_foreign_origin(client, admin):
    body = {"email": EMAIL, "password": PASSWORD}
    assert client.post("/api/v1/auth/login", json=body,
                       headers={"Origin": "https://evil.example"}).status_code == 403
    codes = [login(client, "nope").status_code for _ in range(11)]
    assert codes[-1] == 429
    rate_limit.reset()


def test_logout_needs_csrf_and_kills_the_token(client, admin):
    login(client)
    token = client.cookies.get("uuk_access")
    assert client.post("/api/v1/auth/logout").status_code == 403
    assert client.post("/api/v1/auth/logout", headers=csrf(client)).status_code == 204
    client.cookies.set("uuk_access", token)  # a copied token must not work afterwards
    assert client.get("/api/v1/auth/me").status_code == 401


def test_refresh_rotates_and_reuse_ends_all_sessions(client, admin):
    login(client)
    old_refresh, old_csrf = client.cookies.get("uuk_refresh"), client.cookies.get("uuk_csrf")
    assert client.post("/api/v1/auth/refresh", headers=csrf(client)).status_code == 200
    assert client.cookies.get("uuk_refresh") != old_refresh
    assert client.get("/api/v1/auth/me").status_code == 200
    current_access = client.cookies.get("uuk_access")
    client.cookies.clear()
    client.cookies.set("uuk_refresh", old_refresh)
    assert client.post("/api/v1/auth/refresh",
                       headers={"X-CSRF-Token": old_csrf}).status_code == 401
    client.cookies.set("uuk_access", current_access)
    assert client.get("/api/v1/auth/me").status_code == 401


def test_expired_and_forged_tokens(client, admin):
    past = datetime.now(UTC) - timedelta(minutes=1)
    for secret, expiry in ((settings.jwt_secret, past), ("y" * 40, past + timedelta(hours=1))):
        client.cookies.set("uuk_access", jwt.encode(
            {"sid": str(uuid.uuid4()), "exp": expiry}, secret, "HS256"))
        assert client.get("/api/v1/auth/me").status_code == 401


def test_password_reset_and_weak_password(client, admin, db):
    login(client)
    save_admin(db, EMAIL, "another-long-password", reset=True)
    assert client.get("/api/v1/auth/me").status_code == 401
    assert login(client).status_code == 401
    assert login(client, "another-long-password").status_code == 200
    with pytest.raises(ValueError):
        save_admin(db, "b@example.test", "short", "B")

import os

# Tests wipe their database, so they use a separate one and refuse anything else.
os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://uuk:change-me@localhost:5432/uuk_test")
assert os.environ["DATABASE_URL"].endswith("_test"), "Use a database whose name ends in _test"

os.environ["JWT_SECRET"] = "test-only-secret-" + "x" * 32
os.environ["ENVIRONMENT"] = "development"
os.environ["CORS_ORIGINS"] = "http://localhost:5173"

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.db.session import SessionLocal
from app.main import app
from scripts.seed_data import seed


@pytest.fixture
def db():
    config = Config("alembic.ini")
    command.downgrade(config, "base")
    command.upgrade(config, "head")
    with SessionLocal() as session:
        seed(session)
        yield session


@pytest.fixture
def client(db):
    return TestClient(app)

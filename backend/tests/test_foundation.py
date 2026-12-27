import uuid
from datetime import date

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import DBAPIError, IntegrityError

from app.models import LedgerEntry, Organization
from app.services.finance import get_summary


def post(db, entry_type, rupees, direction, key=None, reverses=None):
    entry = LedgerEntry(
        organization_id=db.scalar(select(Organization.id)), entry_type=entry_type,
        reference_type="test", amount_paise=rupees * 100, direction=direction,
        transaction_date=date(2026, 1, 15), description="test", reversal_of_id=reverses,
        idempotency_key=key or str(uuid.uuid4()))
    db.add(entry)
    db.commit()
    return entry


def test_empty_ledger_is_all_zero(client):
    body = client.get("/api/v1/finance/summary").json()
    assert body["available_balance_paise"] == 0
    assert body["utilization_percent"] == 0
    assert body["last_updated"] is None


def test_spec_example(db):
    post(db, "donation", 50_000, "credit")
    for amount in (10_000, 8_000, 5_000):
        post(db, "expense", amount, "debit")
    post(db, "payment_fee", 500, "debit")
    s = get_summary(db)
    assert s.total_donations_paise == 50_000_00
    assert s.total_expenses_paise == 23_500_00
    assert s.available_balance_paise == 26_500_00
    assert s.utilization_percent == 47


def test_refund_adjustment_and_reversal(db):
    post(db, "donation", 1000, "credit")
    post(db, "refund", 100, "debit")
    post(db, "adjustment", 50, "credit")
    spent = post(db, "expense", 300, "debit")
    post(db, "reversal", 300, "credit", reverses=spent.id)
    s = get_summary(db)
    assert (s.net_donations_paise, s.total_expenses_paise, s.available_balance_paise) == (900_00, 0, 950_00)


def test_duplicate_key_is_rejected(db):
    post(db, "donation", 100, "credit", key="donation:pay_1")
    with pytest.raises(IntegrityError):
        post(db, "donation", 100, "credit", key="donation:pay_1")


@pytest.mark.parametrize("sql", ["UPDATE financial_ledger SET amount_paise = 1",
                                 "DELETE FROM financial_ledger", "TRUNCATE financial_ledger"])
def test_ledger_cannot_be_changed(db, sql):
    post(db, "donation", 100, "credit")
    with pytest.raises(DBAPIError, match="append-only"):
        db.execute(text(sql))


def test_wrong_direction_is_rejected(db):
    with pytest.raises(IntegrityError):
        post(db, "expense", 100, "credit")


def test_public_endpoints(client):
    assert client.get("/api/v1/health").json() == {"status": "ok"}
    assert client.get("/api/v1/organization").json()["email"] is None
    names = [c["name"] for c in client.get("/api/v1/categories").json()]
    assert len(names) == 7 and "Administrative Expenses" not in names
    assert client.get("/api/v1/statistics").json()["total_donors"] == 0
    missing = client.get("/api/v1/nope")
    assert missing.status_code == 404 and "error" in missing.json()

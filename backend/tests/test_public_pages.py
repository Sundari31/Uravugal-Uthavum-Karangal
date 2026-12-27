from datetime import date

from sqlalchemy import func, select

from app.models import (Activity, Admin, Category, ContactEnquiry, Donation, Donor, Expense,
                        LedgerEntry, Organization)
from app.utils import rate_limit


def make(db):
    """Test-only records. Never seeded into a real database."""
    org = db.scalar(select(Organization.id))
    food = db.scalar(select(Category.id).where(Category.name == "Food Assistance"))
    admin = Admin(organization_id=org, full_name="Test", email="t@example.test", password_hash="x")
    donor = Donor(organization_id=org, full_name="Private Person", email="p@example.test")
    db.add_all([admin, donor])
    db.flush()
    for ref, shown, status in (("D-1", False, "verified"), ("D-2", True, "verified"),
                               ("D-3", True, "pending")):
        db.add(Donation(organization_id=org, donor_id=donor.id, donation_reference=ref,
                        category_id=food, amount_paise=1000_00, payment_method="cash",
                        payment_status="paid", verification_status=status,
                        show_name_publicly=shown, donation_date=date(2026, 1, 5)))
    activity = Activity(organization_id=org, category_id=food, title="Test drive", slug="test-drive",
                        short_description="s", description="d", activity_date=date(2026, 2, 1),
                        publication_status="published", created_by=admin.id)
    db.add(activity)
    db.flush()
    for ref, status, publication, amount in (("E-1", "posted", "published", 300_00),
                                             ("E-2", "draft", "draft", 999_00)):
        expense = Expense(organization_id=org, expense_reference=ref, category_id=food,
                          funding_category_id=food, activity_id=activity.id, title=ref,
                          description="INTERNAL", public_description="Rice", amount_paise=amount,
                          expense_date=date(2026, 2, 1), payment_method="cash", status=status,
                          publication_status=publication, created_by=admin.id)
        db.add(expense)
        db.flush()
        if status == "posted":
            db.add(LedgerEntry(organization_id=org, entry_type="expense", reference_type="expense",
                               reference_id=expense.id, amount_paise=amount, direction="debit",
                               transaction_date=date(2026, 2, 1), description="x",
                               idempotency_key=ref))
    db.add(LedgerEntry(organization_id=org, entry_type="donation", reference_type="test",
                       amount_paise=2000_00, direction="credit", transaction_date=date(2026, 1, 5),
                       description="x", idempotency_key="don"))
    db.commit()


def test_donations_hide_names_and_pending(client, db):
    make(db)
    response = client.get("/api/v1/donations?sort=date")
    assert [d["donor_name"] for d in response.json()["items"]] == ["Anonymous", "Private Person"]
    assert "example.test" not in response.text
    found = client.get("/api/v1/donations?q=Private").json()
    assert [d["reference"] for d in found["items"]] == ["D-2"]
    assert client.get("/api/v1/donations?q=%25").json()["total"] == 0


def test_drafts_and_internal_notes_stay_private(client, db):
    make(db)
    response = client.get("/api/v1/expenses")
    assert [e["reference"] for e in response.json()["items"]] == ["E-1"]
    assert "INTERNAL" not in response.text
    detail = client.get("/api/v1/activities/test-drive").json()
    assert detail["amount_utilized_paise"] == 300_00 and len(detail["expenses"]) == 1
    assert client.get("/api/v1/activities?year=2026&month=2").json()["total"] == 1
    assert client.get("/api/v1/activities?month=3").json()["total"] == 0


def test_chart_series_match_summary(client, db):
    make(db)
    months = client.get("/api/v1/finance/monthly").json()
    assert [m["closing_balance_paise"] for m in months] == [2000_00, 1700_00]
    assert client.get("/api/v1/finance/summary").json()["available_balance_paise"] == 1700_00
    assert client.get("/api/v1/finance/category-wise").json() == [
        {"name": "Food Assistance", "type": "fund", "amount_paise": 300_00}]


def test_contact(client, db):
    rate_limit.reset()
    good = {"name": "Test", "email": "a@example.test", "subject": "Hello",
            "message": "A message long enough."}
    count = lambda: db.scalar(select(func.count(ContactEnquiry.id)))
    assert client.post("/api/v1/contact", json=good).status_code == 201
    assert client.post("/api/v1/contact", json={**good, "website": "spam"}).status_code == 201
    assert count() == 1
    assert client.post("/api/v1/contact", json={**good, "email": "bad"}).status_code == 422
    assert client.post("/api/v1/contact", json={**good, "status": "resolved"}).status_code == 422
    codes = [client.post("/api/v1/contact", json=good).status_code for _ in range(5)]
    assert codes[-1] == 429
    rate_limit.reset()

"""Seeds the organisation and default categories only. No money, donors or contact details.
Run from backend/: python -m scripts.seed_data  (safe to run repeatedly)"""
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models import Category, Organization

CATEGORIES = [
    ("Food Assistance", "fund", "utensils", "#166534"),
    ("Education Support", "fund", "graduation-cap", "#1D4ED8"),
    ("Medical Assistance", "fund", "heart-pulse", "#DC2626"),
    ("Elderly Care", "fund", "hand-heart", "#7C3AED"),
    ("Emergency Relief", "fund", "life-buoy", "#EA580C"),
    ("General Welfare", "fund", "users", "#0F766E"),
    ("General Fund", "fund", "wallet", "#F59E0B"),
    ("Administrative Expenses", "administrative", "briefcase", "#6B7280"),
    ("Payment Processing Fees", "fee", "credit-card", "#4B5563"),
]


def seed(db):
    org = db.scalar(select(Organization))
    if org is None:
        org = Organization(name="Uravugal Uthavum Karangal", tamil_name="உறவுகள் உதவும் கரங்கள்")
        db.add(org)
        db.flush()
    existing = set(db.scalars(select(Category.name)))
    for name, kind, icon, color in CATEGORIES:
        if name not in existing:
            db.add(Category(organization_id=org.id, name=name, category_type=kind,
                            icon=icon, color=color))
    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed(session)
    print("Seed complete")

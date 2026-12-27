from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Activity, Category, Donation, Organization
from app.schemas.public import CategoryOut, FinanceSummaryOut, OrganizationOut, StatisticsOut
from app.services.finance import get_summary

router = APIRouter(tags=["public"])


@router.get("/organization", response_model=OrganizationOut)
def organization(db: Session = Depends(get_db)):
    org = db.scalar(select(Organization))
    if org is None:
        raise HTTPException(404, "Organisation is not set up yet")
    return org


@router.get("/categories", response_model=list[CategoryOut])
def categories(db: Session = Depends(get_db)):
    """Active donation purposes."""
    return db.scalars(select(Category).where(Category.is_active, Category.category_type == "fund")
                      .order_by(Category.name)).all()


@router.get("/finance/summary", response_model=FinanceSummaryOut)
def finance_summary(db: Session = Depends(get_db)):
    return get_summary(db)


@router.get("/statistics", response_model=StatisticsOut)
def statistics(db: Session = Depends(get_db)):
    verified = Donation.verification_status == "verified"
    kept = Donation.payment_status != "refunded"
    donors, contributions = db.execute(
        select(func.count(distinct(Donation.donor_id)), func.count(Donation.id))
        .where(verified, kept)).one()
    activities = db.scalar(select(func.count(Activity.id)).where(
        Activity.publication_status == "published", Activity.activity_date <= func.current_date()))
    return StatisticsOut(total_donors=donors, verified_contributions=contributions,
                         activities_completed=activities)

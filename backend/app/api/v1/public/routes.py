import uuid
from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Activity, Category, ContactEnquiry, Donation, Organization
from app.repositories import public as repo
from app.schemas.public import (ActivityDetailOut, ActivityOut, CategoryOut, CategorySpendOut,
                                ContactIn, DonationOut, ExpenseOut, FinanceSummaryOut, MonthOut,
                                OrganizationOut, Page, StatisticsOut)
from app.services import finance
from app.services.finance import get_summary
from app.utils.rate_limit import limit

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


PageNumber = Annotated[int, Query(ge=1, le=10_000)]
PageSize = Annotated[int, Query(ge=1, le=50)]
Sort = Literal["date", "-date", "amount", "-amount"]
Search = Annotated[str | None, Query(max_length=100)]


@router.get("/donations", response_model=Page[DonationOut])
def donations(q: Search = None, category_id: uuid.UUID | None = None,
              date_from: date | None = None, date_to: date | None = None, sort: Sort = "-date",
              page: PageNumber = 1, page_size: PageSize = 10, db: Session = Depends(get_db)):
    return repo.donations(db, q=q, category_id=category_id, date_from=date_from, date_to=date_to,
                          sort=sort, page=page, page_size=page_size)


@router.get("/expenses", response_model=Page[ExpenseOut])
def expenses(q: Search = None, category_id: uuid.UUID | None = None,
             date_from: date | None = None, date_to: date | None = None, sort: Sort = "-date",
             page: PageNumber = 1, page_size: PageSize = 10, db: Session = Depends(get_db)):
    return repo.expenses(db, q=q, category_id=category_id, date_from=date_from, date_to=date_to,
                         sort=sort, page=page, page_size=page_size)


@router.get("/activities", response_model=Page[ActivityOut])
def activities(category_id: uuid.UUID | None = None,
               year: Annotated[int | None, Query(ge=2000, le=2100)] = None,
               month: Annotated[int | None, Query(ge=1, le=12)] = None,
               page: PageNumber = 1, page_size: PageSize = 9, db: Session = Depends(get_db)):
    return repo.activities(db, category_id=category_id, year=year, month=month,
                           page=page, page_size=page_size)


@router.get("/activities/{slug}", response_model=ActivityDetailOut)
def activity(slug: str, db: Session = Depends(get_db)):
    found = repo.activity(db, slug)
    if found is None:
        raise HTTPException(404, "Activity not found")
    return found


@router.get("/finance/monthly", response_model=list[MonthOut])
def finance_monthly(db: Session = Depends(get_db)):
    return finance.monthly(db)


@router.get("/finance/category-wise", response_model=list[CategorySpendOut])
def finance_category_wise(db: Session = Depends(get_db)):
    return finance.category_wise(db)


@router.post("/contact", status_code=201, dependencies=[Depends(limit("contact", 5, 600))])
def contact(body: ContactIn, db: Session = Depends(get_db)):
    if not body.website:  # bots fill the honeypot; answer the same but store nothing
        db.add(ContactEnquiry(organization_id=db.scalar(select(Organization.id)),
                              **body.model_dump(exclude={"website"})))
        db.commit()
    return {"message": "Thank you. We have received your message."}

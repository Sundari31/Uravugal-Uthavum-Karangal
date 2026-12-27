"""Read queries for public pages. Every query filters to publishable records."""
from datetime import date

from sqlalchemy import case, extract, func, select
from sqlalchemy.orm import Session

from app.models import Activity, Category, Donation, Donor, Expense


def _page(db: Session, query, page: int, page_size: int):
    total = db.scalar(select(func.count()).select_from(query.order_by(None).subquery()))
    rows = db.execute(query.limit(page_size).offset((page - 1) * page_size)).mappings().all()
    return {"items": rows, "total": total, "page": page, "page_size": page_size}


def _sorted(query, sort: str, day, amount, tie):
    column = {"date": day, "amount": amount}[sort.lstrip("-")]
    return query.order_by(column.desc() if sort.startswith("-") else column.asc(), tie)


def donations(db, *, q, category_id, date_from, date_to, sort, page, page_size):
    name = case((Donation.show_name_publicly & ~Donation.is_anonymous, Donor.full_name),
                else_="Anonymous")
    query = (select(Donation.donation_reference.label("reference"), name.label("donor_name"),
                    Donation.donation_date, Donation.amount_paise, Category.name.label("purpose"))
             .join(Donor, Donor.id == Donation.donor_id)
             .join(Category, Category.id == Donation.category_id)
             .where(Donation.verification_status == "verified",
                    Donation.payment_status != "refunded"))
    if q:
        # Search the displayed name, so hidden donor names cannot be probed.
        query = query.where(name.icontains(q, autoescape=True)
                            | Donation.donation_reference.icontains(q, autoescape=True))
    if category_id:
        query = query.where(Donation.category_id == category_id)
    if date_from:
        query = query.where(Donation.donation_date >= date_from)
    if date_to:
        query = query.where(Donation.donation_date <= date_to)
    return _page(db, _sorted(query, sort, Donation.donation_date, Donation.amount_paise,
                             Donation.donation_reference), page, page_size)


def _expense_query():
    published = Activity.publication_status == "published"
    return (select(Expense.expense_reference.label("reference"), Expense.title,
                   Category.name.label("category"), Expense.expense_date, Expense.amount_paise,
                   Expense.public_description.label("description"),
                   case((published, Activity.title)).label("activity_title"),
                   case((published, Activity.slug)).label("activity_slug"))
            .join(Category, Category.id == Expense.category_id)
            .outerjoin(Activity, Activity.id == Expense.activity_id)
            .where(Expense.status == "posted", Expense.publication_status == "published"))


def expenses(db, *, q, category_id, date_from: date | None, date_to, sort, page, page_size):
    query = _expense_query()
    if q:
        query = query.where(Expense.title.icontains(q, autoescape=True)
                            | Expense.expense_reference.icontains(q, autoescape=True))
    if category_id:
        query = query.where(Expense.category_id == category_id)
    if date_from:
        query = query.where(Expense.expense_date >= date_from)
    if date_to:
        query = query.where(Expense.expense_date <= date_to)
    return _page(db, _sorted(query, sort, Expense.expense_date, Expense.amount_paise,
                             Expense.expense_reference), page, page_size)


def _activity_query():
    # Spent amount is always derived from posted expenses, never typed in.
    spent = (select(func.coalesce(func.sum(Expense.amount_paise), 0))
             .where(Expense.activity_id == Activity.id, Expense.status == "posted")
             .correlate(Activity).scalar_subquery())
    return (select(Activity.slug, Activity.title, Category.name.label("category"),
                   Activity.activity_date, Activity.location, Activity.short_description,
                   Activity.beneficiary_count, Activity.description,
                   spent.label("amount_utilized_paise"))
            .join(Category, Category.id == Activity.category_id)
            .where(Activity.publication_status == "published"))


def activities(db, *, category_id, year, month, page, page_size):
    query = _activity_query()
    if category_id:
        query = query.where(Activity.category_id == category_id)
    if year:
        query = query.where(extract("year", Activity.activity_date) == year)
    if month:
        query = query.where(extract("month", Activity.activity_date) == month)
    return _page(db, query.order_by(Activity.activity_date.desc(), Activity.slug), page, page_size)


def activity(db, slug: str):
    row = db.execute(_activity_query().where(Activity.slug == slug)).mappings().first()
    if row is None:
        return None
    linked = db.execute(_expense_query().where(Activity.slug == slug)
                        .order_by(Expense.expense_date)).mappings().all()
    return {**row, "expenses": linked}

from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import current_admin
from app.db.session import get_db
from app.models import Activity, Category, ContactEnquiry, Donation, Donor, Expense
from app.schemas.public import FinanceSummaryOut
from app.services import finance

# The guard is on the router, so no route added here can be left unprotected.
router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(current_admin)])


@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):
    today = datetime.now(ZoneInfo("Asia/Kolkata")).date()
    month = finance.period_totals(db, today.replace(day=1), today)

    def count(model, *where):
        return db.scalar(select(func.count(model.id)).where(*where))

    donations = db.execute(
        select(Donation.donation_reference.label("reference"), Donor.full_name.label("title"),
               Donation.amount_paise, Donation.donation_date.label("date"),
               Donation.verification_status.label("status"))
        .join(Donor, Donor.id == Donation.donor_id)
        .order_by(Donation.created_at.desc()).limit(5)).mappings().all()
    expenses = db.execute(
        select(Expense.expense_reference.label("reference"), Expense.title, Expense.amount_paise,
               Expense.expense_date.label("date"), Expense.status, Category.name.label("category"))
        .join(Category, Category.id == Expense.category_id)
        .order_by(Expense.created_at.desc()).limit(5)).mappings().all()
    return {
        "summary": FinanceSummaryOut.model_validate(finance.get_summary(db)),
        "today_donations_paise": finance.period_totals(db, today, today)["donations_paise"],
        "month_donations_paise": month["donations_paise"],
        "month_expenses_paise": month["expenses_paise"],
        "pending_verifications": count(Donation, Donation.verification_status == "pending",
                                       Donation.payment_method.in_(
                                           ["cash", "bank_transfer", "upi_direct", "cheque", "other"])),
        "draft_expenses": count(Expense, Expense.status == "draft"),
        "published_activities": count(Activity, Activity.publication_status == "published"),
        "unread_enquiries": count(ContactEnquiry, ContactEnquiry.status == "new"),
        "recent_donations": [dict(r) for r in donations],
        "recent_expenses": [dict(r) for r in expenses],
    }

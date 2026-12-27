"""The only place balances are calculated. Public and admin APIs must both use this."""
from dataclasses import dataclass
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, aliased

from app.models import Category, Expense, LedgerEntry


@dataclass(frozen=True)
class Summary:
    opening_balance_paise: int
    total_donations_paise: int
    total_refunds_paise: int
    net_donations_paise: int
    total_expenses_paise: int
    payment_fees_paise: int
    adjustments_paise: int
    available_balance_paise: int
    utilization_percent: Decimal
    last_updated: datetime | None


def get_summary(db: Session) -> Summary:
    # A reversal is counted against the type of the entry it reverses, so a reversed
    # expense lowers "expenses" instead of looking like new income.
    original = aliased(LedgerEntry)
    kind = func.coalesce(original.entry_type, LedgerEntry.entry_type)
    rows = db.execute(
        select(kind, LedgerEntry.direction, func.sum(LedgerEntry.amount_paise),
               func.max(LedgerEntry.created_at))
        .outerjoin(original, LedgerEntry.reversal_of_id == original.id)
        .group_by(kind, LedgerEntry.direction)
    ).all()

    signed: dict[str, int] = {}
    for entry_type, direction, total, _ in rows:
        value = int(total) if direction == "credit" else -int(total)
        signed[entry_type] = signed.get(entry_type, 0) + value

    opening = signed.get("opening_balance", 0)
    donations = signed.get("donation", 0)
    refunds = -signed.get("refund", 0)
    fees = -signed.get("payment_fee", 0)
    expenses = -signed.get("expense", 0) + fees
    adjustments = signed.get("adjustment", 0)
    net = donations - refunds
    base = opening + net + adjustments
    utilization = Decimal(0)
    if base > 0:
        utilization = Decimal(expenses) * 100 / Decimal(base)
    return Summary(opening, donations, refunds, net, expenses, fees, adjustments, base - expenses,
                   utilization.quantize(Decimal("0.01"), ROUND_HALF_UP),
                   max((r[3] for r in rows), default=None))


def _signed_entries():
    """Ledger rows with each reversal reattributed to the entry it reverses."""
    original = aliased(LedgerEntry)
    kind = func.coalesce(original.entry_type, LedgerEntry.entry_type)
    reference = func.coalesce(original.reference_id, LedgerEntry.reference_id)
    value = case((LedgerEntry.direction == "credit", LedgerEntry.amount_paise),
                 else_=-LedgerEntry.amount_paise)
    return select(kind.label("kind"), reference.label("reference_id"), value.label("value"),
                  LedgerEntry.transaction_date.label("day")).outerjoin(
        original, LedgerEntry.reversal_of_id == original.id)


def monthly(db: Session) -> list[dict]:
    e = _signed_entries().subquery()
    month = func.to_char(e.c.day, "YYYY-MM")
    rows = db.execute(select(month, e.c.kind, func.sum(e.c.value))
                      .group_by(month, e.c.kind).order_by(month)).all()
    months: dict[str, dict] = {}
    closing = 0
    for key, kind, total in rows:
        total = int(total)
        m = months.setdefault(key, {"month": key, "donations_paise": 0, "expenses_paise": 0,
                                    "closing_balance_paise": 0})
        if kind == "donation":
            m["donations_paise"] += total
        elif kind in ("expense", "payment_fee"):
            m["expenses_paise"] -= total
        closing += total
        m["closing_balance_paise"] = closing
    return list(months.values())


def category_wise(db: Session) -> list[dict]:
    e = _signed_entries().subquery()
    rows = db.execute(
        select(Category.name, Category.category_type, func.sum(e.c.value))
        .select_from(e)
        .join(Expense, Expense.id == e.c.reference_id)
        .join(Category, Category.id == Expense.category_id)
        .where(e.c.kind == "expense").group_by(Category.name, Category.category_type)).all()
    result = [{"name": n, "type": t, "amount_paise": -int(v)} for n, t, v in rows if v]
    fees = -int(db.scalar(select(func.coalesce(func.sum(e.c.value), 0))
                          .where(e.c.kind == "payment_fee")))
    if fees:
        result.append({"name": "Payment Processing Fees", "type": "fee", "amount_paise": fees})
    return sorted(result, key=lambda r: -r["amount_paise"])


def period_totals(db: Session, start, end) -> dict[str, int]:
    """Donations received and money spent (including fees) between two dates, inclusive."""
    e = _signed_entries().subquery()
    totals = {k: int(v) for k, v in db.execute(
        select(e.c.kind, func.sum(e.c.value)).where(e.c.day.between(start, end))
        .group_by(e.c.kind)).all()}
    return {"donations_paise": totals.get("donation", 0),
            "expenses_paise": -(totals.get("expense", 0) + totals.get("payment_fee", 0))}

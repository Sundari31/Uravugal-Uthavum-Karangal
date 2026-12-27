"""The only place balances are calculated. Public and admin APIs must both use this."""
from dataclasses import dataclass
from datetime import datetime
from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session, aliased

from app.models import LedgerEntry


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

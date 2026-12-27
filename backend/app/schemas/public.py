"""Public response shapes: list every field explicitly so private data cannot leak."""
import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field


class FromModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class OrganizationOut(FromModel):
    name: str
    tamil_name: str | None
    logo_url: str | None
    description: str | None
    email: str | None
    phone: str | None
    address: str | None
    registration_number: str | None


class CategoryOut(FromModel):
    id: uuid.UUID
    name: str
    description: str | None
    icon: str | None
    color: str | None


class FinanceSummaryOut(FromModel):
    opening_balance_paise: int
    total_donations_paise: int
    total_refunds_paise: int
    net_donations_paise: int
    total_expenses_paise: int
    payment_fees_paise: int
    adjustments_paise: int
    available_balance_paise: int
    utilization_percent: float  # display only; computed with Decimal
    last_updated: datetime | None


class StatisticsOut(BaseModel):
    total_donors: int
    verified_contributions: int
    activities_completed: int


class Page[T](BaseModel):
    items: list[T]
    total: int
    page: int
    page_size: int


class DonationOut(BaseModel):
    reference: str
    donor_name: str
    donation_date: date
    amount_paise: int
    purpose: str


class ExpenseOut(BaseModel):
    reference: str
    title: str
    category: str
    expense_date: date
    amount_paise: int
    description: str | None
    activity_title: str | None
    activity_slug: str | None


class ActivityOut(BaseModel):
    slug: str
    title: str
    category: str
    activity_date: date
    location: str | None
    short_description: str
    beneficiary_count: int | None
    amount_utilized_paise: int


class ActivityDetailOut(ActivityOut):
    description: str
    expenses: list[ExpenseOut]


class MonthOut(BaseModel):
    month: str
    donations_paise: int
    expenses_paise: int
    closing_balance_paise: int


class CategorySpendOut(BaseModel):
    name: str
    type: str
    amount_paise: int


class ContactIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    name: str = Field(min_length=2, max_length=150)
    email: str = Field(max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    phone: str | None = Field(default=None, max_length=20, pattern=r"^[0-9+\-\s()]*$")
    subject: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=10, max_length=3000)
    website: str = Field(default="", max_length=200)  # honeypot: people never see it

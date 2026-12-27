"""Public response shapes: list every field explicitly so private data cannot leak."""
import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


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

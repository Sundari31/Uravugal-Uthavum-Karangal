"""All tables. Money is stored as integer paise (BIGINT), never float."""
import uuid
from datetime import date, datetime

from sqlalchemy import (BigInteger, CheckConstraint, ForeignKey, Index, MetaData, String, Text,
                        UniqueConstraint, func, text)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.types import DateTime


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention={
        "ix": "ix_%(table_name)s_%(column_0_name)s",
        "uq": "uq_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s",
        "pk": "pk_%(table_name)s",
    })
    type_annotation_map = {datetime: DateTime(timezone=True)}


def pk():
    return mapped_column(primary_key=True, default=uuid.uuid4)


def fk(target, nullable=False):
    return mapped_column(ForeignKey(target, ondelete="RESTRICT"), nullable=nullable, index=True)


def now():
    return mapped_column(server_default=func.now())


def updated():
    return mapped_column(server_default=func.now(), onupdate=func.now())


def one_of(column, *values):
    allowed = ", ".join(f"'{v}'" for v in values)
    return CheckConstraint(f"{column} IN ({allowed})", name=f"{column}_valid")


def positive(column="amount_paise"):
    return CheckConstraint(f"{column} > 0", name=f"{column}_positive")


PUBLICATION = ("draft", "published", "archived")


class Organization(Base):
    __tablename__ = "organizations"
    id: Mapped[uuid.UUID] = pk()
    name: Mapped[str] = mapped_column(String(200))
    tamil_name: Mapped[str | None] = mapped_column(String(200))
    logo_url: Mapped[str | None] = mapped_column(Text)
    description: Mapped[str | None] = mapped_column(Text)
    email: Mapped[str | None] = mapped_column(String(254))
    phone: Mapped[str | None] = mapped_column(String(20))
    address: Mapped[str | None] = mapped_column(Text)
    registration_number: Mapped[str | None] = mapped_column(String(100))
    # One organisation for now; dropping this column later allows more.
    singleton: Mapped[bool] = mapped_column(default=True, unique=True)
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class Admin(Base):
    __tablename__ = "admins"
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    full_name: Mapped[str] = mapped_column(String(150))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(String(30), default="admin")
    is_active: Mapped[bool] = mapped_column(default=True)
    last_login: Mapped[datetime | None]
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class AuthSession(Base):
    __tablename__ = "auth_sessions"
    id: Mapped[uuid.UUID] = pk()
    admin_id: Mapped[uuid.UUID] = fk("admins.id")
    refresh_token_hash: Mapped[str] = mapped_column(String(128), unique=True)
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = now()


class Donor(Base):
    __tablename__ = "donors"
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    full_name: Mapped[str] = mapped_column(String(150))
    email: Mapped[str | None] = mapped_column(String(254), index=True)
    phone: Mapped[str | None] = mapped_column(String(20))
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class Category(Base):
    __tablename__ = "categories"
    __table_args__ = (UniqueConstraint("organization_id", "name", name="uq_category_name"),
                      one_of("category_type", "fund", "administrative", "fee"))
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)
    category_type: Mapped[str] = mapped_column(String(20))
    is_restricted: Mapped[bool] = mapped_column(default=False)
    icon: Mapped[str | None] = mapped_column(String(50))
    color: Mapped[str | None] = mapped_column(String(7))
    is_active: Mapped[bool] = mapped_column(default=True)
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class Donation(Base):
    __tablename__ = "donations"
    __table_args__ = (
        positive(),
        one_of("payment_status", "pending", "paid", "failed", "cancelled",
               "partially_refunded", "refunded"),
        one_of("verification_status", "pending", "verified", "rejected"),
        Index("ix_donations_public", "verification_status", "donation_date"),
    )
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    donor_id: Mapped[uuid.UUID] = fk("donors.id")
    donation_reference: Mapped[str] = mapped_column(String(40), unique=True)
    category_id: Mapped[uuid.UUID] = fk("categories.id")
    amount_paise: Mapped[int] = mapped_column(BigInteger)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    payment_method: Mapped[str] = mapped_column(String(30))
    payment_status: Mapped[str] = mapped_column(String(30), default="pending")
    verification_status: Mapped[str] = mapped_column(String(20), default="pending")
    is_anonymous: Mapped[bool] = mapped_column(default=False)
    show_name_publicly: Mapped[bool] = mapped_column(default=False)
    message: Mapped[str | None] = mapped_column(String(500))
    donation_date: Mapped[date]
    verified_by: Mapped[uuid.UUID | None] = fk("admins.id", nullable=True)
    verified_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class Payment(Base):
    __tablename__ = "payments"
    __table_args__ = (positive(),)
    id: Mapped[uuid.UUID] = pk()
    donation_id: Mapped[uuid.UUID] = fk("donations.id")
    gateway_name: Mapped[str] = mapped_column(String(30))
    gateway_order_id: Mapped[str] = mapped_column(String(100), index=True)
    gateway_payment_id: Mapped[str | None] = mapped_column(String(100), unique=True)
    amount_paise: Mapped[int] = mapped_column(BigInteger)
    currency: Mapped[str] = mapped_column(String(3), default="INR")
    payment_status: Mapped[str] = mapped_column(String(30), default="pending")
    verified_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class Refund(Base):
    __tablename__ = "refunds"
    __table_args__ = (positive(),)
    id: Mapped[uuid.UUID] = pk()
    donation_id: Mapped[uuid.UUID] = fk("donations.id")
    payment_id: Mapped[uuid.UUID | None] = fk("payments.id", nullable=True)  # offline: none
    amount_paise: Mapped[int] = mapped_column(BigInteger)
    reason: Mapped[str] = mapped_column(Text)
    gateway_refund_id: Mapped[str | None] = mapped_column(String(100), unique=True)
    status: Mapped[str] = mapped_column(String(20), default="pending")
    created_at: Mapped[datetime] = now()
    completed_at: Mapped[datetime | None]


class Activity(Base):
    __tablename__ = "activities"
    __table_args__ = (one_of("publication_status", *PUBLICATION),)
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    category_id: Mapped[uuid.UUID] = fk("categories.id")
    title: Mapped[str] = mapped_column(String(200))
    slug: Mapped[str] = mapped_column(String(220), unique=True)
    short_description: Mapped[str] = mapped_column(String(300))
    description: Mapped[str] = mapped_column(Text)
    location: Mapped[str | None] = mapped_column(String(200))
    activity_date: Mapped[date] = mapped_column(index=True)
    beneficiary_count: Mapped[int | None]
    cover_image_url: Mapped[str | None] = mapped_column(Text)
    publication_status: Mapped[str] = mapped_column(String(20), default="draft")
    created_by: Mapped[uuid.UUID] = fk("admins.id")
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class Expense(Base):
    __tablename__ = "expenses"
    __table_args__ = (positive(), one_of("status", "draft", "posted", "reversed"),
                      one_of("publication_status", *PUBLICATION))
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    expense_reference: Mapped[str] = mapped_column(String(40), unique=True)
    category_id: Mapped[uuid.UUID] = fk("categories.id")
    funding_category_id: Mapped[uuid.UUID] = fk("categories.id")
    activity_id: Mapped[uuid.UUID | None] = fk("activities.id", nullable=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text)
    public_description: Mapped[str | None] = mapped_column(Text)
    amount_paise: Mapped[int] = mapped_column(BigInteger)
    expense_date: Mapped[date] = mapped_column(index=True)
    payment_method: Mapped[str] = mapped_column(String(30))
    vendor: Mapped[str | None] = mapped_column(String(200))
    internal_notes: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="draft")
    publication_status: Mapped[str] = mapped_column(String(20), default="draft")
    created_by: Mapped[uuid.UUID] = fk("admins.id")
    verified_by: Mapped[uuid.UUID | None] = fk("admins.id", nullable=True)
    verified_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = now()
    updated_at: Mapped[datetime] = updated()


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (one_of("visibility", "private", "public"), positive("file_size"))
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    expense_id: Mapped[uuid.UUID | None] = fk("expenses.id", nullable=True)
    donation_id: Mapped[uuid.UUID | None] = fk("donations.id", nullable=True)
    activity_id: Mapped[uuid.UUID | None] = fk("activities.id", nullable=True)
    document_type: Mapped[str] = mapped_column(String(40))
    file_name: Mapped[str] = mapped_column(String(255))
    storage_key: Mapped[str] = mapped_column(String(500), unique=True)
    mime_type: Mapped[str] = mapped_column(String(100))
    file_size: Mapped[int] = mapped_column(BigInteger)
    visibility: Mapped[str] = mapped_column(String(10), default="private")
    uploaded_by: Mapped[uuid.UUID] = fk("admins.id")
    created_at: Mapped[datetime] = now()


class ActivityImage(Base):
    __tablename__ = "activity_images"
    id: Mapped[uuid.UUID] = pk()
    activity_id: Mapped[uuid.UUID] = fk("activities.id")
    document_id: Mapped[uuid.UUID] = fk("documents.id")
    alt_text: Mapped[str] = mapped_column(String(300))
    display_order: Mapped[int] = mapped_column(default=0)
    created_at: Mapped[datetime] = now()


ENTRY_TYPES = ("opening_balance", "donation", "refund", "expense", "payment_fee",
               "adjustment", "reversal")


class LedgerEntry(Base):
    """Append-only. A trigger (see migration) rejects UPDATE, DELETE and TRUNCATE."""
    __tablename__ = "financial_ledger"
    __table_args__ = (
        positive(), one_of("entry_type", *ENTRY_TYPES), one_of("direction", "credit", "debit"),
        CheckConstraint("(entry_type = 'reversal') = (reversal_of_id IS NOT NULL)",
                        name="reversal_has_target"),
        CheckConstraint("entry_type NOT IN ('donation','opening_balance') OR direction='credit'",
                        name="incoming_is_credit"),
        CheckConstraint("entry_type NOT IN ('refund','expense','payment_fee') OR direction='debit'",
                        name="outgoing_is_debit"),
        Index("uq_ledger_one_reversal", "reversal_of_id", unique=True,
              postgresql_where=text("reversal_of_id IS NOT NULL")),
    )
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    entry_type: Mapped[str] = mapped_column(String(20))
    reference_type: Mapped[str] = mapped_column(String(30))
    reference_id: Mapped[uuid.UUID | None]
    funding_category_id: Mapped[uuid.UUID | None] = fk("categories.id", nullable=True)
    amount_paise: Mapped[int] = mapped_column(BigInteger)
    direction: Mapped[str] = mapped_column(String(6))
    transaction_date: Mapped[date] = mapped_column(index=True)
    description: Mapped[str] = mapped_column(Text)
    reversal_of_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("financial_ledger.id"))
    idempotency_key: Mapped[str] = mapped_column(String(150), unique=True)
    created_by: Mapped[uuid.UUID | None] = fk("admins.id", nullable=True)
    created_at: Mapped[datetime] = now()


class FinancialReport(Base):
    __tablename__ = "financial_reports"
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    report_type: Mapped[str] = mapped_column(String(40))
    start_date: Mapped[date]
    end_date: Mapped[date]
    storage_key: Mapped[str] = mapped_column(String(500), unique=True)
    publication_status: Mapped[str] = mapped_column(String(20), default="draft")
    generated_by: Mapped[uuid.UUID] = fk("admins.id")
    generated_at: Mapped[datetime] = now()


class ContactEnquiry(Base):
    __tablename__ = "contact_enquiries"
    __table_args__ = (one_of("status", "new", "read", "resolved"),)
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    name: Mapped[str] = mapped_column(String(150))
    email: Mapped[str] = mapped_column(String(254))
    phone: Mapped[str | None] = mapped_column(String(20))
    subject: Mapped[str] = mapped_column(String(200))
    message: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(10), default="new")
    created_at: Mapped[datetime] = now()


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id: Mapped[uuid.UUID] = pk()
    organization_id: Mapped[uuid.UUID] = fk("organizations.id")
    admin_id: Mapped[uuid.UUID | None] = fk("admins.id", nullable=True)  # failed logins
    action: Mapped[str] = mapped_column(String(60))
    entity_type: Mapped[str] = mapped_column(String(40))
    entity_id: Mapped[uuid.UUID | None]
    change_details: Mapped[dict | None] = mapped_column(JSONB)
    created_at: Mapped[datetime] = now()


class WebhookEvent(Base):
    __tablename__ = "webhook_events"
    __table_args__ = (UniqueConstraint("provider", "event_id", name="uq_webhook_event"),)
    id: Mapped[uuid.UUID] = pk()
    provider: Mapped[str] = mapped_column(String(30))
    event_id: Mapped[str] = mapped_column(String(150))
    event_type: Mapped[str] = mapped_column(String(80))
    processing_status: Mapped[str] = mapped_column(String(20), default="received")
    received_at: Mapped[datetime] = now()
    processed_at: Mapped[datetime | None]

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AuditLog, Organization


def record(db: Session, action: str, entity_type: str, *, admin_id: uuid.UUID | None = None,
           entity_id: uuid.UUID | None = None, details: dict | None = None):
    """Adds to the current transaction. Never pass passwords or tokens in details."""
    db.add(AuditLog(organization_id=db.scalar(select(Organization.id)), admin_id=admin_id,
                    action=action, entity_type=entity_type, entity_id=entity_id,
                    change_details=details))

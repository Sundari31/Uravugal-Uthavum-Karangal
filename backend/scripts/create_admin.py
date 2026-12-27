"""Create the first administrator, or reset a password. There is no public sign-up.

    python -m scripts.create_admin           # create
    python -m scripts.create_admin --reset   # new password, signs out all sessions
"""
import argparse
import sys
from datetime import UTC, datetime
from getpass import getpass

from sqlalchemy import func, select, update

from app.core.security import MIN_PASSWORD, hash_password
from app.db.session import SessionLocal
from app.models import Admin, AuthSession, Organization
from app.services import audit


def save_admin(db, email: str, password: str, name: str | None = None, reset=False) -> Admin:
    email = email.strip().lower()
    if "@" not in email:
        raise ValueError("Enter a valid email address")
    if not MIN_PASSWORD <= len(password) <= 128:
        raise ValueError(f"Password must be {MIN_PASSWORD} to 128 characters")
    org_id = db.scalar(select(Organization.id))
    if org_id is None:
        raise ValueError("Run the seed script first")
    admin = db.scalar(select(Admin).where(func.lower(Admin.email) == email))
    if reset:
        if admin is None:
            raise ValueError("No administrator with that email")
        admin.password_hash = hash_password(password)
        db.execute(update(AuthSession).where(AuthSession.admin_id == admin.id,
                                             AuthSession.revoked_at.is_(None))
                   .values(revoked_at=datetime.now(UTC)))
    else:
        if admin:
            raise ValueError("That email already exists. Use --reset to change the password.")
        if not name or not name.strip():
            raise ValueError("Enter the administrator's name")
        admin = Admin(organization_id=org_id, full_name=name.strip(), email=email,
                      password_hash=hash_password(password))
        db.add(admin)
        db.flush()
    audit.record(db, "password_reset" if reset else "admin_created", "admin",
                 admin_id=admin.id, entity_id=admin.id, details={"via": "script"})
    db.commit()
    return admin


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()
    name = None if args.reset else input("Full name: ")
    email = input("Email: ")
    password = getpass(f"Password (at least {MIN_PASSWORD} characters): ")
    if password != getpass("Repeat password: "):
        sys.exit("Passwords do not match")
    with SessionLocal() as db:
        try:
            save_admin(db, email, password, name, args.reset)
        except ValueError as error:
            sys.exit(str(error))
    print("Password updated" if args.reset else "Administrator created")


if __name__ == "__main__":
    main()

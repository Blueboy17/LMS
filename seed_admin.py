"""
Standalone script to seed an admin user into the Leave Management System database.

Usage:
    python3 seed_admin.py
"""

from database import SessionLocal, engine, Base
from models import User
from auth import get_password_hash


ADMIN_EMAIL = "admin@bits-pilani.ac.in"
ADMIN_PASSWORD = "Admin@123"  # Change this in production!
ADMIN_NAME = "Admin"
ADMIN_ID_NO = "2023AAPS0001P"


def seed_admin():
    # Ensure tables exist
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        existing = db.query(User).filter(User.email == ADMIN_EMAIL).first()
        if existing:
            print(f"Admin user already exists (id={existing.id}, email={existing.email}). Skipping.")
            return

        admin = User(
            email=ADMIN_EMAIL,
            hashed_password=get_password_hash(ADMIN_PASSWORD),
            role="admin",
            name=ADMIN_NAME,
            id_no=ADMIN_ID_NO,
        )
        db.add(admin)
        db.commit()
        db.refresh(admin)
        print(f"✅ Admin user created successfully! (id={admin.id}, email={admin.email}, role={admin.role})")
    finally:
        db.close()


if __name__ == "__main__":
    seed_admin()

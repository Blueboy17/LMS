import json
from database import SessionLocal, engine, Base
from models import SystemSetting

def seed_settings():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(SystemSetting).first():
            default_hostels = [
                {"name": "AH-1", "warden_name": "Dr. A"},
                {"name": "AH-2", "warden_name": "Dr. B"},
                {"name": "AH-3", "warden_name": "Dr. C"},
            ]
            db.add(SystemSetting(key="hostels", value=json.dumps(default_hostels)))
            db.add(SystemSetting(key="chief_warden_name", value="Prof. A. K. Sharma"))
            db.add(SystemSetting(key="chief_warden_signature", value=""))
            db.commit()
            print("Settings seeded successfully.")
        else:
            print("Settings already seeded.")
    finally:
        db.close()

if __name__ == "__main__":
    seed_settings()

from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Integer, String, Date, ForeignKey
from sqlalchemy.orm import relationship

from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user")
    name = Column(String, nullable=False)
    id_no = Column(String, nullable=True)  # BITS ID number

    leave_requests = relationship("LeaveRequest", back_populates="owner")


class LeaveRequest(Base):
    __tablename__ = "leave_requests"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    hostel = Column(String, nullable=False)
    room_no = Column(String, nullable=True)
    departure_date = Column(Date, nullable=False)
    return_date = Column(Date, nullable=False)
    reason = Column(String, nullable=False)
    status = Column(String, default="Approved")
    pdf_path = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    owner = relationship("User", back_populates="leave_requests")


class SystemSetting(Base):
    __tablename__ = "system_settings"

    key = Column(String, primary_key=True, index=True)
    value = Column(String, nullable=False) # JSON encoded string

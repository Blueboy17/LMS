from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel


# ── Auth / Token ────────────────────────────────────────────────────────────

class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


# ── User ────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: str
    password: str
    name: str
    id_no: Optional[str] = None


class UserOut(BaseModel):
    id: int
    email: str
    name: str
    role: str
    id_no: Optional[str] = None

    class Config:
        from_attributes = True


# ── Leave Request ───────────────────────────────────────────────────────────

class LeaveRequestCreate(BaseModel):
    hostel: str
    room_no: Optional[str] = None
    departure_date: date
    return_date: date
    reason: str


class LeaveRequestOut(BaseModel):
    id: int
    user_id: int
    hostel: str
    room_no: Optional[str] = None
    departure_date: date
    return_date: date
    reason: str
    status: str
    pdf_path: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class LeaveDetailOut(BaseModel):
    """Extended schema that includes owner info for the details modal."""
    id: int
    user_id: int
    owner_name: str
    owner_email: str
    owner_id_no: Optional[str] = None
    hostel: str
    room_no: Optional[str] = None
    departure_date: date
    return_date: date
    reason: str
    status: str
    pdf_path: Optional[str] = None
    created_at: Optional[datetime] = None

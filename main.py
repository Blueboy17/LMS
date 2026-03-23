import io
import os
import json
import shutil
from datetime import timedelta
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Request, Response, status, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import OAuth2PasswordRequestForm
from fpdf import FPDF
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from sqlalchemy.orm import Session

from pdf_generator import generate_leave_approval_pdf
from auth import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    get_current_user,
    get_password_hash,
    verify_password,
)
from database import Base, engine, get_db
from models import LeaveRequest, User, SystemSetting
from schemas import (
    LeaveDetailOut,
    LeaveRequestCreate,
    LeaveRequestOut,
    Token,
    UserCreate,
    UserOut,
)

# ── Rate Limiter ────────────────────────────────────────────────────────────

limiter = Limiter(key_func=get_remote_address)

# ── App ─────────────────────────────────────────────────────────────────────

app = FastAPI(title="Leave Management System")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ── CORS ────────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Startup ─────────────────────────────────────────────────────────────────

@app.on_event("startup")
def on_startup():
    """Create all database tables on application startup."""
    Base.metadata.create_all(bind=engine)


# ── Auth Routes ─────────────────────────────────────────────────────────────

@app.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(request: Request, user_in: UserCreate, db: Session = Depends(get_db)):
    """Register a new user account."""
    if db.query(User).filter(User.email == user_in.email).first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        name=user_in.name,
        id_no=user_in.id_no,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@app.post("/login")
@limiter.limit("5/minute")
def login(
    request: Request,
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Authenticate a user and return a JWT access token via HttpOnly cookie."""
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = create_access_token(
        data={"sub": user.email},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
    )
    
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=False, # Set to True for HTTPS
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    return {"message": "Login successful"}

@app.post("/logout")
def logout(response: Response):
    """Logout the user by clearing the access token cookie."""
    response.delete_cookie("access_token")
    return {"message": "Logged out successfully"}


# ── Protected Routes ────────────────────────────────────────────────────────

@app.get("/me", response_model=UserOut)
@limiter.limit("10/minute")
def read_current_user(request: Request, current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's profile."""
    return current_user


@app.post(
    "/leave-requests",
    response_model=LeaveRequestOut,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("5/minute")
def create_leave_request(
    request: Request,
    leave_in: LeaveRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new leave request for the authenticated user."""
    leave_request = LeaveRequest(
        user_id=current_user.id,
        hostel=leave_in.hostel,
        room_no=leave_in.room_no,
        departure_date=leave_in.departure_date,
        return_date=leave_in.return_date,
        reason=leave_in.reason,
    )
    db.add(leave_request)
    db.commit()
    db.refresh(leave_request)
    return leave_request


@app.get("/leave-requests", response_model=list[LeaveRequestOut])
@limiter.limit("10/minute")
def list_leave_requests(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all leave requests for the authenticated user."""
    return (
        db.query(LeaveRequest)
        .filter(LeaveRequest.user_id == current_user.id)
        .all()
    )


# ── /api/leaves Endpoints ───────────────────────────────────────────────────

@app.get("/api/leaves/my-leaves", response_model=list[LeaveRequestOut])
@limiter.limit("10/minute")
def get_my_leaves(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all leave requests belonging to the authenticated user."""
    return (
        db.query(LeaveRequest)
        .filter(LeaveRequest.user_id == current_user.id)
        .order_by(LeaveRequest.departure_date.desc())
        .all()
    )


@app.get("/api/leaves/{leave_id}/details", response_model=LeaveDetailOut)
@limiter.limit("10/minute")
def get_leave_details(
    leave_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return full details for a specific leave request, including owner info."""
    leave = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")

    if current_user.role != "admin" and leave.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorised")

    owner = db.query(User).filter(User.id == leave.user_id).first()

    return LeaveDetailOut(
        id=leave.id,
        user_id=leave.user_id,
        owner_name=owner.name if owner else "N/A",
        owner_email=owner.email if owner else "N/A",
        owner_id_no=owner.id_no if owner else None,
        hostel=leave.hostel,
        room_no=leave.room_no,
        departure_date=leave.departure_date,
        return_date=leave.return_date,
        reason=leave.reason,
        status=leave.status,
        pdf_path=leave.pdf_path,
        created_at=leave.created_at,
    )


@app.get("/api/leaves/{leave_id}/pdf")
@limiter.limit("5/minute")
def get_leave_pdf(
    leave_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate and stream a PDF for an approved leave request matching BITS portal format."""
    leave = db.query(LeaveRequest).filter(LeaveRequest.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")

    if current_user.role != "admin" and leave.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorised")

    if leave.status != "Approved":
        raise HTTPException(status_code=400, detail="PDF only available for approved leaves")

    owner = db.query(User).filter(User.id == leave.user_id).first()

    settings_list = db.query(SystemSetting).all()
    settings_dict = {s.key: s.value for s in settings_list}

    pdf_bytes = generate_leave_approval_pdf(leave, owner, settings_dict)

    buffer = io.BytesIO(pdf_bytes)
    buffer.seek(0)
    
    # Save the PDF as id.pdf locally to the path
    pdf_dir = os.path.join(os.getcwd(), "generated_pdfs")
    os.makedirs(pdf_dir, exist_ok=True)
    filename = f"{leave.id}.pdf"
    filepath = os.path.join(pdf_dir, filename)
    with open(filepath, "wb") as f:
        f.write(pdf_bytes)
        
    leave.pdf_path = filepath
    db.commit()

    return StreamingResponse(
        buffer, 
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )

# ── Admin Routes ────────────────────────────────────────────────────────────

@app.get("/api/admin/users", response_model=list[UserOut])
@limiter.limit("20/minute")
def admin_get_users(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin only: list all users."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorised")
    return db.query(User).all()


@app.put("/api/admin/users/{user_id}/role", response_model=UserOut)
@limiter.limit("5/minute")
def admin_change_role(
    user_id: int,
    request: Request,
    body: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin only: elevate or demote a user."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorised")
        
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    new_role = body.get("role")
    if new_role not in ["admin", "user"]:
        raise HTTPException(status_code=400, detail="Invalid role")
        
    user.role = new_role
    db.commit()
    db.refresh(user)
    return user


@app.delete("/api/admin/users/{user_id}")
@limiter.limit("5/minute")
def admin_delete_user(
    user_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin only: delete a user system-wide."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorised")
        
    if current_user.id == user_id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
        
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}


@app.get("/api/admin/leaves", response_model=list[LeaveDetailOut])
@limiter.limit("20/minute")
def admin_get_all_leaves(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin only: list all leaves in the system."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorised")
        
    leaves = db.query(LeaveRequest).order_by(LeaveRequest.created_at.desc()).all()
    user_dict = {u.id: u for u in db.query(User).all()}
    
    result = []
    for leave in leaves:
        owner = user_dict.get(leave.user_id)
        result.append({
            "id": leave.id,
            "user_id": leave.user_id,
            "owner_name": owner.name if owner else "N/A",
            "owner_email": owner.email if owner else "N/A",
            "owner_id_no": owner.id_no if owner else None,
            "hostel": leave.hostel,
            "room_no": leave.room_no,
            "departure_date": leave.departure_date,
            "return_date": leave.return_date,
            "reason": leave.reason,
            "status": leave.status,
            "pdf_path": leave.pdf_path,
            "created_at": leave.created_at,
        })
    return result


# ── Settings Routes ─────────────────────────────────────────────────────────

@app.get("/api/settings")
@limiter.limit("20/minute")
def get_settings(
    request: Request,
    db: Session = Depends(get_db),
):
    """Get all public system settings."""
    settings = db.query(SystemSetting).all()
    result = {}
    for s in settings:
        try:
            result[s.key] = json.loads(s.value) if s.key == "hostels" else s.value
        except:
            result[s.key] = s.value
    return result


@app.put("/api/admin/settings")
@limiter.limit("10/minute")
def update_settings(
    request: Request,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin only: update system settings."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorised")
        
    for key, val in payload.items():
        if key == "hostels":
            val = json.dumps(val)
        setting = db.query(SystemSetting).filter(SystemSetting.key == key).first()
        if setting:
            setting.value = str(val)
        else:
            db.add(SystemSetting(key=key, value=str(val)))
            
    db.commit()
    return {"message": "Settings updated successfully"}


@app.post("/api/admin/settings/signature")
@limiter.limit("5/minute")
def upload_signature(
    request: Request,
    key: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Admin only: upload an image signature."""
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorised")
        
    sig_dir = os.path.join(os.getcwd(), "signatures")
    os.makedirs(sig_dir, exist_ok=True)
    
    file_ext = os.path.splitext(file.filename)[1]
    filepath = os.path.join(sig_dir, f"{key}{file_ext}")
    
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    setting = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if setting:
        setting.value = filepath
    else:
        db.add(SystemSetting(key=key, value=filepath))
        
    db.commit()
    return {"message": "Signature uploaded successfully", "path": filepath}

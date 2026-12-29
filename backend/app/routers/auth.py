from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import create_access_token, get_current_user, hash_password, log_audit, verify_password
from ..database import get_db
from ..models import User
from ..schemas import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    serialize_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _next_user_id(db: Session) -> str:
    ids = [uid for (uid,) in db.query(User.id).all()]
    nums = [int(i[2:]) for i in ids if i.startswith("U-") and i[2:].isdigit()]
    return f"U-{(max(nums) + 1) if nums else 1:03d}"


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    user = User(
        id=_next_user_id(db),
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role="Analyst",
        status="active",
        department=payload.department.strip() or "Plant Operations",
        member_since=datetime.now().strftime("%b %d, %Y"),
        last_login="Just now",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    log_audit(db, user.email.split("@")[0], "Registered", "Auth", f"Created account {user.email}")
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if user.status != "active":
        raise HTTPException(status_code=403, detail="Account is deactivated. Contact an administrator.")

    user.last_login = "Just now"
    db.commit()

    expires = 60 * 24 * 7 if payload.rememberMe else None
    token = create_access_token(user, expires_minutes=expires)
    log_audit(db, user.email.split("@")[0], "Signed in", "Auth", f"Logged in from web console ({user.email})")
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    exists = db.query(User).filter(User.email == email).first() is not None
    log_audit(db, email.split("@")[0], "Password reset requested", "Auth", f"Reset requested for {email}")
    if not exists:
        return {"message": f"If an account exists for {email}, a reset link has been queued (demo mode)."}
    return {"message": f"Password reset instructions prepared for {email} (demo mode — SMTP not configured)."}


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log_audit(db, current_user.email.split("@")[0], "Signed out", "Auth", f"Session ended for {current_user.email}")
    return {"message": "Signed out"}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)


@router.put("/me")
def update_me(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.email:
        new_email = payload.email.strip().lower()
        conflict = db.query(User).filter(User.email == new_email, User.id != current_user.id).first()
        if conflict:
            raise HTTPException(status_code=400, detail="Email is already used by another account.")
        current_user.email = new_email
    if payload.name:
        current_user.name = payload.name.strip()
    if payload.department is not None:
        current_user.department = payload.department.strip()

    db.commit()
    db.refresh(current_user)
    log_audit(db, current_user.email.split("@")[0], "Updated profile", "Profile", f"Updated profile for {current_user.email}")
    return serialize_user(current_user)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.currentPassword, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    current_user.password_hash = hash_password(payload.newPassword)
    db.commit()
    log_audit(db, current_user.email.split("@")[0], "Changed password", "Profile", "Password updated")
    return {"message": "Password updated successfully."}

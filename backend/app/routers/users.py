from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..auth import get_current_user, hash_password, log_audit
from ..database import get_db
from ..models import User
from ..schemas import UserCreateRequest, UserUpdateRequest, serialize_user

router = APIRouter(prefix="/api/users", tags=["Users"])


def _next_user_id(db: Session) -> str:
    ids = [uid for (uid,) in db.query(User.id).all()]
    nums = [int(i[2:]) for i in ids if i.startswith("U-") and i[2:].isdigit()]
    return f"U-{(max(nums) + 1) if nums else 1:03d}"


@router.get("")
def list_users(
    db: Session = Depends(get_db),
    _current: User = Depends(get_current_user),
):
    return [serialize_user(u) for u in db.query(User).order_by(User.id.asc()).all()]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    email = payload.email.strip().lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered.")

    user = User(
        id=_next_user_id(db),
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        status=payload.status,
        department=payload.department,
        member_since=datetime.now().strftime("%b %d, %Y"),
        last_login="Never",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    log_audit(db, current_user.email.split("@")[0], "Added user", "Users", f"New user '{user.email}' added ({user.role})")
    return serialize_user(user)


@router.put("/{user_id}")
def update_user(
    user_id: str,
    payload: UserUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")

    if payload.email:
        email = payload.email.strip().lower()
        conflict = db.query(User).filter(User.email == email, User.id != user_id).first()
        if conflict:
            raise HTTPException(status_code=400, detail="Email already in use.")
        user.email = email
    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.role is not None:
        user.role = payload.role
    if payload.department is not None:
        user.department = payload.department
    if payload.status is not None:
        user.status = payload.status

    db.commit()
    db.refresh(user)
    log_audit(db, current_user.email.split("@")[0], "Updated user", "Users", f"Updated user {user.id}")
    return serialize_user(user)


@router.patch("/{user_id}/toggle-status")
def toggle_user_status(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    user.status = "inactive" if user.status == "active" else "active"
    db.commit()
    db.refresh(user)
    log_audit(db, current_user.email.split("@")[0], "Updated user status", "Users", f"{user.id} set to {user.status}")
    return serialize_user(user)


@router.delete("/{user_id}")
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own active account.")
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    db.delete(user)
    db.commit()
    log_audit(db, current_user.email.split("@")[0], "Deleted user", "Users", f"Removed user {user_id}")
    return {"id": user_id, "deleted": True}

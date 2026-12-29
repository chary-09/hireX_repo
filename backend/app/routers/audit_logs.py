from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..auth import get_current_user
from ..database import get_db
from ..models import AuditLog, User
from ..schemas import serialize_audit

router = APIRouter(prefix="/api/audit-logs", tags=["Audit Logs"])


@router.get("")
def list_audit_logs(
    module: str | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = db.query(AuditLog)
    if module and module not in ("All Modules", "all"):
        query = query.filter(AuditLog.module == module)
    logs = query.order_by(AuditLog.created_at.desc()).limit(limit).all()

    if search:
        s = search.strip().lower()
        logs = [
            l
            for l in logs
            if s in l.user.lower()
            or s in l.action.lower()
            or s in l.module.lower()
            or s in l.details.lower()
        ]
    return [serialize_audit(l) for l in logs]

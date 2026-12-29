from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user, log_audit
from ..database import get_db
from ..models import Alert, User
from ..schemas import AlertActionRequest, AlertAssignRequest, serialize_alert

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])


@router.get("")
def list_alerts(
    status_filter: str | None = Query(default=None, alias="status"),
    severity: str | None = Query(default=None),
    sensor_id: str | None = Query(default=None, alias="sensorId"),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = db.query(Alert).options(joinedload(Alert.sensor))
    if status_filter and status_filter.lower() != "all":
        query = query.filter(Alert.status == status_filter.lower())
    if severity and severity.lower() != "all":
        query = query.filter(Alert.severity == severity.lower())
    if sensor_id and sensor_id.lower() != "all":
        query = query.filter(Alert.sensor_id == sensor_id)

    alerts = query.order_by(Alert.created_at.desc()).all()
    if search:
        s = search.strip().lower()
        alerts = [
            a
            for a in alerts
            if s in a.id.lower()
            or s in a.sensor_id.lower()
            or s in a.issue.lower()
            or s in a.assigned_to.lower()
        ]
    return [serialize_alert(a) for a in alerts]


@router.get("/{alert_id}")
def get_alert(
    alert_id: str,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    alert = db.query(Alert).options(joinedload(Alert.sensor)).filter(Alert.id == alert_id).first()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    return serialize_alert(alert)


@router.patch("/{alert_id}/acknowledge")
def acknowledge_alert(
    alert_id: str,
    payload: AlertActionRequest | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(Alert).options(joinedload(Alert.sensor)).filter(Alert.id == alert_id).first()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    alert.status = "acknowledged"
    if payload and payload.notes:
        alert.notes = payload.notes
    alert.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    log_audit(db, current_user.email.split("@")[0], "Acknowledged alert", "Alerts", f"{alert.id} marked as acknowledged")
    return serialize_alert(alert)


@router.patch("/{alert_id}/resolve")
def resolve_alert(
    alert_id: str,
    payload: AlertActionRequest | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(Alert).options(joinedload(Alert.sensor)).filter(Alert.id == alert_id).first()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    alert.status = "resolved"
    if payload and payload.notes:
        alert.notes = payload.notes
    alert.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    log_audit(db, current_user.email.split("@")[0], "Resolved alert", "Alerts", f"{alert.id} marked as resolved")
    return serialize_alert(alert)


@router.patch("/{alert_id}/assign")
def assign_alert(
    alert_id: str,
    payload: AlertAssignRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    alert = db.query(Alert).options(joinedload(Alert.sensor)).filter(Alert.id == alert_id).first()
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    alert.assigned_to = payload.assignedTo.strip() or "Unassigned"
    alert.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(alert)
    log_audit(db, current_user.email.split("@")[0], "Assigned alert", "Alerts", f"{alert.id} assigned to {alert.assigned_to}")
    return serialize_alert(alert)

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import Alert, Anomaly, AuditLog, Reading, Sensor, User
from ..schemas import serialize_alert, serialize_audit, serialize_reading, serialize_sensor

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("")
def get_dashboard(
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    sensors = db.query(Sensor).order_by(Sensor.id.asc()).all()
    total_sensors = len(sensors)
    online_count = sum(1 for s in sensors if s.status == "online")
    warning_count = sum(1 for s in sensors if s.status == "warning")
    offline_count = sum(1 for s in sensors if s.status == "offline")

    total_anomalies = db.query(Anomaly).count()
    active_alerts = db.query(Alert).filter(Alert.status == "active").count()
    unresolved_alerts = db.query(Alert).filter(Alert.status != "resolved").count()

    recent_alerts = (
        db.query(Alert)
        .options(joinedload(Alert.sensor))
        .order_by(Alert.created_at.desc())
        .limit(5)
        .all()
    )
    recent_logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(5).all()

    primary_sensor = next((s for s in sensors if s.type == "Temperature"), sensors[0] if sensors else None)
    primary_series = []
    if primary_sensor:
        rows = (
            db.query(Reading)
            .filter(Reading.sensor_id == primary_sensor.id)
            .order_by(Reading.timestamp.desc(), Reading.id.desc())
            .limit(20)
            .all()
        )
        rows.reverse()
        primary_series = [serialize_reading(r, idx) for idx, r in enumerate(rows)]

    # Group readings by day for Normal vs Anomalous BarChart
    all_readings = db.query(Reading).order_by(Reading.timestamp.asc()).all()
    buckets: dict[str, dict] = {}
    for r in all_readings:
        key = r.timestamp.strftime("%b %d") if r.timestamp else "Today"
        if key not in buckets:
            buckets[key] = {"date": key, "normal": 0, "anomalies": 0}
        if r.is_anomaly:
            buckets[key]["anomalies"] += 1
        else:
            buckets[key]["normal"] += 1

    bar_data = list(buckets.values())[-7:]

    return {
        "kpis": {
            "totalSensors": total_sensors,
            "onlineSensors": online_count,
            "warningSensors": warning_count,
            "offlineSensors": offline_count,
            "totalAnomalies": total_anomalies,
            "activeAlerts": active_alerts,
            "unresolvedAlerts": unresolved_alerts,
        },
        "statusDistribution": [
            {"name": "Online", "value": online_count, "color": "#16A36A"},
            {"name": "Warning", "value": warning_count, "color": "#F5A623"},
            {"name": "Offline", "value": offline_count, "color": "#EF4444"},
        ],
        "primarySensor": serialize_sensor(primary_sensor) if primary_sensor else None,
        "primarySeries": primary_series,
        "readingsBreakdown": bar_data,
        "recentAlerts": [serialize_alert(a) for a in recent_alerts],
        "latestReadings": [serialize_sensor(s) for s in sensors[:5]],
        "recentActivities": [serialize_audit(l) for l in recent_logs],
    }

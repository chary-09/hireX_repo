import csv
import io

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from ..auth import get_current_user, log_audit
from ..database import get_db
from ..models import Alert, Reading, User

router = APIRouter(prefix="/api/reports", tags=["Reports"])


def _build_report_rows(db: Session, sensor_id: str | None) -> tuple[list[dict], dict]:
    query = db.query(Reading).order_by(Reading.timestamp.asc())
    if sensor_id and sensor_id.lower() != "all":
        query = query.filter(Reading.sensor_id == sensor_id)
    readings = query.all()

    buckets: dict[str, dict] = {}
    total_anomalies = 0
    for r in readings:
        key = r.timestamp.strftime("%b %d") if r.timestamp else "Today"
        if key not in buckets:
            buckets[key] = {"date": key, "normal": 0, "anomalies": 0}
        if r.is_anomaly:
            buckets[key]["anomalies"] += 1
            total_anomalies += 1
        else:
            buckets[key]["normal"] += 1

    total = len(readings)
    resolved_alerts = db.query(Alert).filter(Alert.status == "resolved").count()
    summary = {
        "totalReadings": total,
        "anomalies": total_anomalies,
        "anomalyRate": f"{((total_anomalies / total) * 100):.2f}" if total else "0.00",
        "resolvedAlerts": resolved_alerts,
    }
    return list(buckets.values()), summary


@router.get("")
def get_report(
    report_type: str = Query(default="Sensor Performance", alias="reportType"),
    sensor_id: str = Query(default="all", alias="sensorId"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows, summary = _build_report_rows(db, sensor_id)
    log_audit(db, current_user.email.split("@")[0], "Generated report", "Reports", f"{report_type} ({sensor_id})")
    return {"reportType": report_type, "sensorId": sensor_id, "summary": summary, "chartData": rows}


@router.get("/export")
def export_report_csv(
    sensor_id: str = Query(default="all", alias="sensorId"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rows, _ = _build_report_rows(db, sensor_id)
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=["date", "normal", "anomalies"])
    writer.writeheader()
    writer.writerows(rows)
    output.seek(0)

    log_audit(db, current_user.email.split("@")[0], "Exported CSV", "Reports", f"Downloaded report CSV ({sensor_id})")
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="iot-report-{sensor_id}.csv"'},
    )

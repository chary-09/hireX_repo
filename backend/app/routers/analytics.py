import numpy as np
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..anomaly import get_or_create_settings, recompute_sensor_anomalies
from ..auth import get_current_user
from ..database import get_db
from ..models import Reading, Sensor, User
from ..schemas import serialize_reading

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/{sensor_id}")
def get_sensor_analytics(
    sensor_id: str,
    range_key: str = Query(default="24h", alias="range"),
    window: int | None = Query(default=None, ge=2, le=60),
    z_threshold: float | None = Query(default=None, alias="zThreshold", ge=1.0, le=6.0),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")

    sys_cfg = get_or_create_settings(db)
    eff_window = window or sys_cfg.rolling_window_size
    eff_z = z_threshold or sys_cfg.z_score_threshold

    if window is not None or z_threshold is not None:
        recompute_sensor_anomalies(
            db, sensor, create_alerts=False, window_override=eff_window, z_override=eff_z
        )

    limit = 24 if range_key == "24h" else 60 if range_key == "7d" else 150
    readings = (
        db.query(Reading)
        .filter(Reading.sensor_id == sensor_id)
        .order_by(Reading.timestamp.desc(), Reading.id.desc())
        .limit(limit)
        .all()
    )
    readings.reverse()

    series = [serialize_reading(r, idx) for idx, r in enumerate(readings)]
    values = np.array([r.value for r in readings], dtype=float) if readings else np.array([0.0])
    z_scores = np.array([r.z_score for r in readings], dtype=float) if readings else np.array([0.0])
    anomalies = int(sum(1 for r in readings if r.is_anomaly))
    total = len(readings)

    distribution = [
        {"label": "z < -2", "count": int(np.sum(z_scores < -2)) if total else 0},
        {"label": "-2 to -1", "count": int(np.sum((z_scores >= -2) & (z_scores < -1))) if total else 0},
        {"label": "-1 to 1", "count": int(np.sum((z_scores >= -1) & (z_scores <= 1))) if total else 0},
        {"label": "1 to 2", "count": int(np.sum((z_scores > 1) & (z_scores <= 2))) if total else 0},
        {"label": "z > 2", "count": int(np.sum(z_scores > 2)) if total else 0},
    ]

    return {
        "sensorId": sensor.id,
        "unit": sensor.unit,
        "series": series,
        "summary": {
            "total": total,
            "anomalies": anomalies,
            "rate": f"{((anomalies / total) * 100):.2f}" if total else "0.00",
            "mean": f"{float(np.mean(values)):.2f}",
            "std": f"{float(np.std(values)):.2f}",
            "min": f"{float(np.min(values)):.2f}",
            "max": f"{float(np.max(values)):.2f}",
            "rollingWindow": eff_window,
            "zThreshold": float(eff_z),
        },
        "distribution": distribution,
    }

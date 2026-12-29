from datetime import datetime, timezone

import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from .models import Alert, Anomaly, Reading, Sensor, SystemSettings


def get_or_create_settings(db: Session) -> SystemSettings:
    s = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
    if s is None:
        s = SystemSettings(id=1)
        db.add(s)
        db.commit()
        db.refresh(s)
    return s


def _severity_from_z(z_abs: float) -> str:
    if z_abs >= 4.0:
        return "critical"
    if z_abs >= 3.2:
        return "high"
    if z_abs >= 2.5:
        return "medium"
    return "low"


def _next_alert_id(db: Session) -> str:
    existing = db.query(Alert.id).all()
    nums = []
    for (aid,) in existing:
        if aid.startswith("A-") and aid[2:].isdigit():
            nums.append(int(aid[2:]))
    next_num = (max(nums) + 1) if nums else 101
    return f"A-{next_num}"


def recompute_sensor_anomalies(
    db: Session,
    sensor: Sensor,
    create_alerts: bool = True,
    window_override: int | None = None,
    z_override: float | None = None,
) -> dict:
    """
    Recompute rolling mean, rolling std dev, upper/lower thresholds, and z-score
    anomaly flags using Pandas and NumPy, persist Reading stats, store Anomaly rows,
    and optionally create Alert records for newly detected anomalies.
    """
    sys_cfg = get_or_create_settings(db)
    window = max(2, int(window_override or sys_cfg.rolling_window_size or 6))
    z_thresh = float(z_override if z_override is not None else sys_cfg.z_score_threshold or 2.5)
    upper_k = abs(float(sys_cfg.upper_deviation or z_thresh))
    lower_k = abs(float(sys_cfg.lower_deviation or z_thresh))

    readings = (
        db.query(Reading)
        .filter(Reading.sensor_id == sensor.id)
        .order_by(Reading.timestamp.asc(), Reading.id.asc())
        .all()
    )

    if not readings:
        return {"total": 0, "anomalies": 0, "newAlerts": 0}

    df = pd.DataFrame(
        [
            {"id": r.id, "value": float(r.value), "timestamp": r.timestamp}
            for r in readings
        ]
    )

    # Use rolling stats shifted slightly via min_periods so early points have sensible estimates
    df["rolling_mean"] = df["value"].rolling(window=window, min_periods=1).mean()
    df["rolling_std"] = df["value"].rolling(window=window, min_periods=1).std(ddof=0).fillna(0.0)

    # Guard against near-zero standard deviation on flat/initial segments
    fallback_std = float(sensor.std_dev) if sensor.std_dev and sensor.std_dev > 1e-6 else 1.0
    effective_std = np.where(df["rolling_std"] > max(fallback_std * 0.25, 1e-6), df["rolling_std"], fallback_std)

    df["upper_threshold"] = df["rolling_mean"] + upper_k * effective_std
    df["lower_threshold"] = df["rolling_mean"] - lower_k * effective_std
    df["z_score"] = (df["value"] - df["rolling_mean"]) / effective_std

    # Also detect readings breaching sensor hard limits or statistical thresholds
    stat_breach = (
        (df["value"] > df["upper_threshold"])
        | (df["value"] < df["lower_threshold"])
        | (np.abs(df["z_score"]) > z_thresh)
    )
    hard_breach = (df["value"] > float(sensor.max_threshold)) | (df["value"] < float(sensor.min_threshold))
    df["is_anomaly"] = np.where(stat_breach | hard_breach, True, False)

    existing_anomalies = {
        a.reading_id: a
        for a in db.query(Anomaly).filter(Anomaly.sensor_id == sensor.id).all()
    }
    existing_alert_reading_ids = {
        r_id
        for (r_id,) in db.query(Alert.reading_id)
        .filter(Alert.sensor_id == sensor.id, Alert.reading_id.isnot(None))
        .all()
    }

    anomaly_count = 0
    new_alerts = 0

    for idx, reading in enumerate(readings):
        row = df.iloc[idx]
        mean_val = float(row["rolling_mean"])
        std_val = float(row["rolling_std"])
        upper_val = float(row["upper_threshold"])
        lower_val = float(row["lower_threshold"])
        z_val = float(row["z_score"])
        is_anom = bool(row["is_anomaly"])

        reading.rolling_mean = round(mean_val, 3)
        reading.rolling_std = round(std_val, 3)
        reading.upper_threshold = round(upper_val, 3)
        reading.lower_threshold = round(lower_val, 3)
        reading.z_score = round(z_val, 3)
        reading.is_anomaly = is_anom

        if is_anom:
            anomaly_count += 1
            severity = _severity_from_z(max(abs(z_val), 2.5 if reading.value > sensor.max_threshold or reading.value < sensor.min_threshold else 0.0))

            if reading.id in existing_anomalies:
                anom_row = existing_anomalies[reading.id]
                anom_row.expected_mean = round(mean_val, 3)
                anom_row.upper_threshold = round(upper_val, 3)
                anom_row.lower_threshold = round(lower_val, 3)
                anom_row.z_score = round(z_val, 3)
                anom_row.severity = severity
            else:
                db.add(
                    Anomaly(
                        sensor_id=sensor.id,
                        reading_id=reading.id,
                        value=reading.value,
                        expected_mean=round(mean_val, 3),
                        upper_threshold=round(upper_val, 3),
                        lower_threshold=round(lower_val, 3),
                        z_score=round(z_val, 3),
                        severity=severity,
                        detected_at=reading.timestamp,
                    )
                )

            if create_alerts and sys_cfg.enable_alerts and reading.id not in existing_alert_reading_ids:
                direction = "Spike" if reading.value >= mean_val else "Drop"
                issue = f"{sensor.type} {direction} ({reading.value:.2f} {sensor.unit})"
                threshold_ref = upper_val if reading.value >= mean_val else lower_val
                status = "acknowledged" if (sys_cfg.auto_ack_low_severity and severity == "low") else "active"
                db.add(
                    Alert(
                        id=_next_alert_id(db),
                        sensor_id=sensor.id,
                        reading_id=reading.id,
                        issue=issue,
                        severity=severity,
                        status=status,
                        assigned_to="Unassigned",
                        value_text=f"{reading.value:.2f} {sensor.unit}",
                        threshold_text=f"{threshold_ref:.2f} {sensor.unit}",
                        z_score=round(z_val, 2),
                        notes=f"Statistical {direction.lower()} detected using rolling window={window}, z-threshold={z_thresh}.",
                        created_at=reading.timestamp,
                        updated_at=datetime.now(timezone.utc),
                    )
                )
                db.flush()
                existing_alert_reading_ids.add(reading.id)
                new_alerts += 1
        elif reading.id in existing_anomalies:
            db.delete(existing_anomalies[reading.id])

    # Keep sensor latest_reading and baseline updated cleanly
    latest = readings[-1]
    sensor.latest_reading = round(float(latest.value), 2)
    sensor.updated_at = latest.timestamp or datetime.now(timezone.utc)
    if sensor.status != "offline":
        sensor.status = "warning" if latest.is_anomaly else "online"

    db.commit()
    return {"total": len(readings), "anomalies": anomaly_count, "newAlerts": new_alerts}

import io
from datetime import datetime, timezone

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from ..anomaly import recompute_sensor_anomalies
from ..auth import get_current_user, log_audit
from ..database import get_db
from ..models import Reading, Sensor, User
from ..schemas import (
    ReadingCreateRequest,
    SampleGenerateRequest,
    SensorCreateRequest,
    SensorUpdateRequest,
    serialize_reading,
    serialize_sensor,
)
from ..seed import generate_sample_readings_for_sensor

router = APIRouter(prefix="/api/sensors", tags=["Sensors"])


def _next_sensor_id(db: Session) -> str:
    ids = [sid for (sid,) in db.query(Sensor.id).all()]
    nums = [int(i[2:]) for i in ids if i.startswith("S-") and i[2:].isdigit()]
    return f"S-{(max(nums) + 1) if nums else 1:03d}"


def _parse_ts(raw: str | None) -> datetime:
    if not raw:
        return datetime.now(timezone.utc)
    try:
        parsed = pd.to_datetime(raw, utc=True)
        return parsed.to_pydatetime()
    except Exception:
        return datetime.now(timezone.utc)


@router.get("")
def list_sensors(
    search: str | None = Query(default=None),
    type: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    query = db.query(Sensor)
    if type and type.lower() != "all":
        query = query.filter(Sensor.type == type)
    if status_filter and status_filter.lower() != "all":
        query = query.filter(Sensor.status == status_filter.lower())
    sensors = query.order_by(Sensor.id.asc()).all()
    if search:
        s = search.strip().lower()
        sensors = [
            x
            for x in sensors
            if s in x.id.lower()
            or s in x.name.lower()
            or s in x.location.lower()
            or s in x.type.lower()
        ]
    return [serialize_sensor(sensor) for sensor in sensors]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_sensor(
    payload: SensorCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sensor_id = payload.id.strip().upper() if payload.id else _next_sensor_id(db)
    if db.query(Sensor).filter(Sensor.id == sensor_id).first():
        raise HTTPException(status_code=400, detail=f"Sensor {sensor_id} already exists.")

    sensor = Sensor(
        id=sensor_id,
        name=payload.name.strip(),
        type=payload.type,
        location=payload.location,
        unit=payload.unit,
        latest_reading=payload.latestReading,
        baseline=payload.baseline if payload.baseline is not None else payload.latestReading,
        std_dev=payload.stdDev if payload.stdDev > 0 else 1.2,
        min_threshold=payload.minThreshold,
        max_threshold=payload.maxThreshold,
        status=payload.status,
        protocol=payload.protocol,
        firmware=payload.firmware,
        interval_sec=payload.intervalSec,
        description=payload.description,
        updated_at=datetime.now(timezone.utc),
    )
    db.add(sensor)
    db.commit()
    db.refresh(sensor)

    # Seed an initial reading point so charts have data immediately
    db.add(Reading(sensor_id=sensor.id, value=sensor.latest_reading, timestamp=datetime.now(timezone.utc)))
    db.commit()
    recompute_sensor_anomalies(db, sensor, create_alerts=False)

    log_audit(db, current_user.email.split("@")[0], "Added sensor", "Sensors", f"Registered {sensor.id} {sensor.name} ({sensor.location})")
    return serialize_sensor(sensor)


@router.get("/{sensor_id}")
def get_sensor(
    sensor_id: str,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")
    return serialize_sensor(sensor)


@router.put("/{sensor_id}")
def update_sensor(
    sensor_id: str,
    payload: SensorUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")

    updates = payload.model_dump(exclude_none=True)
    field_map = {
        "name": "name",
        "type": "type",
        "location": "location",
        "unit": "unit",
        "latestReading": "latest_reading",
        "baseline": "baseline",
        "stdDev": "std_dev",
        "minThreshold": "min_threshold",
        "maxThreshold": "max_threshold",
        "status": "status",
        "protocol": "protocol",
        "firmware": "firmware",
        "intervalSec": "interval_sec",
        "description": "description",
    }
    thresholds_changed = False
    for api_key, model_key in field_map.items():
        if api_key in updates:
            setattr(sensor, model_key, updates[api_key])
            if api_key in ("minThreshold", "maxThreshold", "stdDev"):
                thresholds_changed = True

    sensor.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(sensor)

    if thresholds_changed:
        recompute_sensor_anomalies(db, sensor, create_alerts=False)

    log_audit(db, current_user.email.split("@")[0], "Updated sensor", "Sensors", f"Updated configuration for {sensor.id}")
    return serialize_sensor(sensor)


@router.delete("/{sensor_id}")
def delete_sensor(
    sensor_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")
    db.delete(sensor)
    db.commit()
    log_audit(db, current_user.email.split("@")[0], "Deleted sensor", "Sensors", f"Removed sensor {sensor_id}")
    return {"id": sensor_id, "deleted": True}


@router.get("/{sensor_id}/readings")
def get_sensor_readings(
    sensor_id: str,
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")
    rows = (
        db.query(Reading)
        .filter(Reading.sensor_id == sensor_id)
        .order_by(Reading.timestamp.desc(), Reading.id.desc())
        .limit(limit)
        .all()
    )
    rows.reverse()
    return [serialize_reading(r, idx) for idx, r in enumerate(rows)]


@router.post("/{sensor_id}/readings", status_code=status.HTTP_201_CREATED)
def submit_reading(
    sensor_id: str,
    payload: ReadingCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")

    reading = Reading(
        sensor_id=sensor.id,
        value=float(payload.value),
        timestamp=_parse_ts(payload.timestamp),
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    summary = recompute_sensor_anomalies(db, sensor, create_alerts=True)
    db.refresh(reading)

    log_audit(
        db,
        current_user.email.split("@")[0],
        "Submitted reading",
        "Sensors",
        f"{sensor.id}: {reading.value} {sensor.unit}" + (" (ANOMALY)" if reading.is_anomaly else ""),
    )
    return {
        "reading": serialize_reading(reading, summary["total"] - 1),
        "anomalySummary": summary,
    }


@router.post("/{sensor_id}/upload-csv")
async def upload_readings_csv(
    sensor_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")

    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid CSV file: {exc}")

    # Support flexible column names: value / reading / measurement
    cols = {c.strip().lower(): c for c in df.columns}
    val_col = cols.get("value") or cols.get("reading") or cols.get("measurement")
    if not val_col:
        raise HTTPException(
            status_code=400,
            detail="CSV must include a 'value' (or 'reading') column.",
        )
    ts_col = cols.get("timestamp") or cols.get("time") or cols.get("date")

    df[val_col] = pd.to_numeric(df[val_col], errors="coerce")
    df = df.dropna(subset=[val_col])
    if df.empty:
        raise HTTPException(status_code=400, detail="No valid numeric readings found in CSV.")

    inserted = 0
    for _, row in df.iterrows():
        ts = _parse_ts(str(row[ts_col])) if ts_col and pd.notna(row[ts_col]) else datetime.now(timezone.utc)
        db.add(Reading(sensor_id=sensor.id, value=float(row[val_col]), timestamp=ts))
        inserted += 1
    db.commit()

    summary = recompute_sensor_anomalies(db, sensor, create_alerts=True)
    log_audit(
        db,
        current_user.email.split("@")[0],
        "Uploaded CSV",
        "Sensors",
        f"Uploaded {inserted} readings for {sensor.id} ({summary['newAlerts']} new alerts)",
    )
    return {"inserted": inserted, **summary}


@router.post("/{sensor_id}/generate-sample")
def generate_sample(
    sensor_id: str,
    payload: SampleGenerateRequest | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sensor = db.query(Sensor).filter(Sensor.id == sensor_id).first()
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")

    cfg = payload or SampleGenerateRequest()
    if sensor.status == "offline":
        sensor.status = "online"
        db.commit()

    summary = generate_sample_readings_for_sensor(
        db, sensor, count=cfg.count, inject_anomalies=cfg.injectAnomalies
    )
    log_audit(
        db,
        current_user.email.split("@")[0],
        "Generated sample data",
        "Sensors",
        f"Generated {cfg.count} sample readings for {sensor.id} ({summary['newAlerts']} new alerts)",
    )
    return {"generated": cfg.count, **summary}

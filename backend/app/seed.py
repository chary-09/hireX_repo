from datetime import datetime, timedelta, timezone

import numpy as np
from sqlalchemy.orm import Session

from .anomaly import get_or_create_settings, recompute_sensor_anomalies
from .auth import hash_password
from .models import Alert, AuditLog, Reading, Sensor, User


def generate_sample_readings_for_sensor(
    db: Session,
    sensor: Sensor,
    count: int = 24,
    inject_anomalies: int = 2,
    seed: int | None = None,
) -> dict:
    """Generate realistic NumPy readings for a sensor and run anomaly detection."""
    rng = np.random.default_rng(seed)
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    base = float(sensor.baseline or sensor.latest_reading or 25.0)
    sigma = max(float(sensor.std_dev or 1.2), 0.05)

    t = np.linspace(0, 3.0 * np.pi, count)
    values = base + np.sin(t) * sigma * 0.8 + rng.normal(0, sigma * 0.65, size=count)

    # Inject clear statistical spikes/drops
    if inject_anomalies > 0 and count >= 6:
        positions = np.linspace(int(count * 0.3), count - 2, inject_anomalies, dtype=int)
        for i, pos in enumerate(positions):
            direction = 1.0 if i % 2 == 0 else -1.0
            values[pos] = base + direction * sigma * float(rng.uniform(3.4, 4.4))

    for i, val in enumerate(values):
        ts = now - timedelta(minutes=30 * (count - 1 - i))
        db.add(
            Reading(
                sensor_id=sensor.id,
                value=round(float(val), 2),
                timestamp=ts,
            )
        )
    db.commit()
    return recompute_sensor_anomalies(db, sensor, create_alerts=True)


def seed_database(db: Session) -> None:
    """Seed realistic industrial IoT demo data once on an empty SQLite database."""
    get_or_create_settings(db)

    if db.query(User).count() > 0:
        return

    default_pw = hash_password("admin123")
    users = [
        User(id="U-001", name="Bhanu Prasad Chary", email="bhanu@iot.com", password_hash=default_pw, role="Admin", status="active", department="Platform Engineering", member_since="Mar 12, 2026", last_login="2 min ago"),
        User(id="U-002", name="Amulya Reddy", email="amulya@iot.com", password_hash=default_pw, role="Operations", status="active", department="Plant Operations", member_since="Apr 04, 2026", last_login="14 min ago"),
        User(id="U-003", name="Datta Ananya", email="datta@iot.com", password_hash=default_pw, role="Analyst", status="active", department="Telemetry Analytics", member_since="May 19, 2026", last_login="1 hr ago"),
        User(id="U-004", name="IoT Team", email="iot@iot.com", password_hash=default_pw, role="Monitoring", status="inactive", department="Field Maintenance", member_since="Jan 28, 2026", last_login="2 days ago"),
        User(id="U-005", name="Rohan Kulkarni", email="rohan@iot.com", password_hash=default_pw, role="Operations", status="active", department="Plant A Shift Lead", member_since="Jun 10, 2026", last_login="32 min ago"),
        User(id="U-006", name="Sneha Nair", email="sneha@iot.com", password_hash=default_pw, role="Analyst", status="active", department="Predictive Maintenance", member_since="Jul 02, 2026", last_login="4 hrs ago"),
    ]
    db.add_all(users)
    db.commit()

    sensors = [
        Sensor(id="S-001", name="Temp Sensor", type="Temperature", location="Plant A", unit="°C", latest_reading=28.4, baseline=29.0, std_dev=1.24, min_threshold=22.0, max_threshold=34.0, status="online", protocol="MQTT", firmware="v3.2.1", interval_sec=30, description="Primary kiln intake temperature monitoring probe."),
        Sensor(id="S-002", name="Pressure Sensor", type="Pressure", location="Plant A", unit="bar", latest_reading=1.02, baseline=1.0, std_dev=0.08, min_threshold=0.75, max_threshold=1.35, status="online", protocol="Modbus TCP", firmware="v2.9.4", interval_sec=15, description="Main steam line pressure transducer."),
        Sensor(id="S-003", name="Humidity Sensor", type="Humidity", location="Plant B", unit="%", latest_reading=64.5, baseline=52.0, std_dev=3.5, min_threshold=35.0, max_threshold=62.0, status="warning", protocol="MQTT", firmware="v3.1.0", interval_sec=60, description="Cleanroom environmental relative humidity monitor."),
        Sensor(id="S-004", name="Vibration Sensor", type="Vibration", location="Plant C", unit="mm/s", latest_reading=0.43, baseline=0.4, std_dev=0.09, min_threshold=0.05, max_threshold=0.9, status="offline", protocol="OPC-UA", firmware="v1.8.2", interval_sec=5, description="Turbine bearing tri-axial vibration analyzer."),
        Sensor(id="S-005", name="Flow Sensor", type="Flow", location="Plant C", unit="L/min", latest_reading=12.5, baseline=13.0, std_dev=0.92, min_threshold=8.5, max_threshold=17.5, status="online", protocol="MQTT", firmware="v3.0.4", interval_sec=10, description="Coolant return line ultrasonic flow meter."),
        Sensor(id="S-006", name="Boiler Temp Probe", type="Temperature", location="Boiler Room", unit="°C", latest_reading=84.2, baseline=81.0, std_dev=2.35, min_threshold=70.0, max_threshold=90.0, status="online", protocol="Modbus TCP", firmware="v3.4.0", interval_sec=15, description="High-pressure boiler core exhaust temperature sensor."),
        Sensor(id="S-007", name="Coolant Pressure", type="Pressure", location="Cooling Tower", unit="bar", latest_reading=2.18, baseline=2.1, std_dev=0.16, min_threshold=1.5, max_threshold=2.6, status="online", protocol="OPC-UA", firmware="v2.7.3", interval_sec=20, description="Chiller loop outlet pressure regulator monitor."),
        Sensor(id="S-008", name="Line Voltage Monitor", type="Voltage", location="Assembly Line 1", unit="V", latest_reading=229.8, baseline=230.0, std_dev=1.85, min_threshold=215.0, max_threshold=245.0, status="online", protocol="MQTT", firmware="v4.0.1", interval_sec=5, description="Three-phase main bus voltage stability meter."),
        Sensor(id="S-009", name="Compressor Power", type="Power", location="Plant B", unit="kW", latest_reading=42.6, baseline=40.2, std_dev=2.7, min_threshold=25.0, max_threshold=55.0, status="online", protocol="Modbus TCP", firmware="v3.5.1", interval_sec=30, description="Air compressor drive power consumption meter."),
        Sensor(id="S-010", name="Warehouse Humidity", type="Humidity", location="Warehouse 2", unit="%", latest_reading=48.1, baseline=47.0, std_dev=1.9, min_threshold=30.0, max_threshold=65.0, status="online", protocol="MQTT", firmware="v2.4.0", interval_sec=60, description="Raw materials storage bay ambient humidity probe."),
        Sensor(id="S-011", name="Pump Vibration #2", type="Vibration", location="Cooling Tower", unit="mm/s", latest_reading=0.72, baseline=0.62, std_dev=0.14, min_threshold=0.1, max_threshold=1.0, status="online", protocol="OPC-UA", firmware="v2.2.8", interval_sec=5, description="Auxiliary circulation pump bearing monitor."),
        Sensor(id="S-012", name="Intake Flow Meter", type="Flow", location="Plant A", unit="L/min", latest_reading=0.0, baseline=18.4, std_dev=1.1, min_threshold=10.0, max_threshold=26.0, status="offline", protocol="Modbus TCP", firmware="v1.9.5", interval_sec=15, description="Secondary water intake feed pipe sensor."),
    ]
    db.add_all(sensors)
    db.commit()

    # Seed deterministic time-series readings & run real Pandas/NumPy anomaly detection
    for idx, sensor in enumerate(sensors):
        if sensor.status == "offline":
            generate_sample_readings_for_sensor(db, sensor, count=12, inject_anomalies=0, seed=100 + idx)
            sensor.status = "offline"
            db.commit()
        else:
            inject = 2 if idx in (0, 2, 4, 6, 10) else 1
            generate_sample_readings_for_sensor(db, sensor, count=24, inject_anomalies=inject, seed=200 + idx)

    # Mark a few alerts acknowledged/resolved for realistic initial workflow states
    alerts = db.query(Alert).order_by(Alert.id.asc()).all()
    if len(alerts) >= 4:
        alerts[1].status = "acknowledged"
        alerts[1].assigned_to = "Datta Ananya"
        alerts[2].status = "resolved"
        alerts[2].assigned_to = "Bhanu Prasad Chary"
        db.commit()

    now = datetime.now(timezone.utc)
    logs = [
        AuditLog(user="system", action="Seeded database", module="Settings", details="Initialized SQLite schema with 12 industrial sensors and baseline telemetry", created_at=now - timedelta(hours=3)),
        AuditLog(user="admin", action="Updated sensor", module="Sensors", details="S-001 threshold configured to 22.0°C – 34.0°C", created_at=now - timedelta(hours=2)),
        AuditLog(user="analyst", action="Acknowledged alert", module="Alerts", details="Reviewed statistical anomaly on S-003 Humidity Sensor", created_at=now - timedelta(minutes=75)),
        AuditLog(user="admin", action="Updated settings", module="Settings", details="Rolling window set to 6, Z-score threshold set to 2.5", created_at=now - timedelta(minutes=30)),
    ]
    db.add_all(logs)
    db.commit()

import io
import os
import tempfile

# Use an isolated temporary SQLite DB for tests BEFORE importing app modules
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["IOT_DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["IOT_SECRET_KEY"] = "test-secret-key-for-pytest-at-least-32-bytes-long"

import pytest
from fastapi.testclient import TestClient

from app.database import engine
from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    engine.dispose()
    if os.path.exists(_tmp_db.name):
        os.remove(_tmp_db.name)


def _auth_headers(client: TestClient, email: str = "bhanu@iot.com", password: str = "admin123") -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_check(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_protected_route_requires_jwt(client):
    res = client.get("/api/sensors")
    assert res.status_code == 401


def test_register_and_login_flow(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Test Engineer",
            "email": "engineer@iot.com",
            "password": "securepassword",
            "department": "QA",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    assert token

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "engineer@iot.com"

    dup = client.post(
        "/api/auth/register",
        json={"name": "Dup", "email": "engineer@iot.com", "password": "securepassword"},
    )
    assert dup.status_code == 400

    bad = client.post("/api/auth/login", json={"email": "engineer@iot.com", "password": "wrong"})
    assert bad.status_code == 401


def test_sensor_crud_and_anomaly_detection(client):
    headers = _auth_headers(client)

    # Create
    created = client.post(
        "/api/sensors",
        headers=headers,
        json={
            "name": "Kiln Test Sensor",
            "type": "Temperature",
            "location": "Plant A",
            "unit": "°C",
            "latestReading": 25.0,
            "baseline": 25.0,
            "stdDev": 1.0,
            "minThreshold": 20.0,
            "maxThreshold": 30.0,
            "status": "online",
        },
    )
    assert created.status_code == 201, created.text
    sensor_id = created.json()["id"]

    # Read list & detail
    all_sensors = client.get("/api/sensors", headers=headers)
    assert all_sensors.status_code == 200
    assert any(s["id"] == sensor_id for s in all_sensors.json())

    # Update
    upd = client.put(
        f"/api/sensors/{sensor_id}",
        headers=headers,
        json={"name": "Kiln Test Sensor v2", "maxThreshold": 32.0},
    )
    assert upd.status_code == 200
    assert upd.json()["name"] == "Kiln Test Sensor v2"

    # Generate sample data
    gen = client.post(
        f"/api/sensors/{sensor_id}/generate-sample",
        headers=headers,
        json={"count": 20, "injectAnomalies": 2},
    )
    assert gen.status_code == 200
    assert gen.json()["generated"] == 20

    # Submit an extreme reading -> must trigger anomaly + alert
    spike = client.post(
        f"/api/sensors/{sensor_id}/readings",
        headers=headers,
        json={"value": 95.5},
    )
    assert spike.status_code == 201, spike.text
    assert spike.json()["reading"]["isAnomaly"] is True
    assert spike.json()["anomalySummary"]["newAlerts"] >= 1

    # CSV upload
    csv_bytes = b"timestamp,value\n2026-12-29T10:00:00Z,25.1\n2026-12-29T10:30:00Z,25.4\n2026-12-29T11:00:00Z,88.0\n"
    up = client.post(
        f"/api/sensors/{sensor_id}/upload-csv",
        headers=headers,
        files={"file": ("readings.csv", io.BytesIO(csv_bytes), "text/csv")},
    )
    assert up.status_code == 200, up.text
    assert up.json()["inserted"] == 3

    # Analytics endpoint
    analytics = client.get(f"/api/analytics/{sensor_id}?range=24h", headers=headers)
    assert analytics.status_code == 200
    body = analytics.json()
    assert len(body["series"]) > 0
    assert body["summary"]["anomalies"] >= 2
    assert "rollingMean" in body["series"][0]
    assert "upperThreshold" in body["series"][0]
    assert "lowerThreshold" in body["series"][0]

    # Delete sensor cleanly cascades readings/anomalies/alerts
    deleted = client.delete(f"/api/sensors/{sensor_id}", headers=headers)
    assert deleted.status_code == 200
    missing = client.get(f"/api/sensors/{sensor_id}", headers=headers)
    assert missing.status_code == 404


def test_alerts_lifecycle(client):
    headers = _auth_headers(client)
    alerts_res = client.get("/api/alerts", headers=headers)
    assert alerts_res.status_code == 200
    alerts = alerts_res.json()
    assert len(alerts) > 0

    aid = alerts[0]["id"]
    ack = client.patch(f"/api/alerts/{aid}/acknowledge", headers=headers)
    assert ack.status_code == 200
    assert ack.json()["status"] == "acknowledged"

    assign = client.patch(
        f"/api/alerts/{aid}/assign",
        headers=headers,
        json={"assignedTo": "Amulya Reddy"},
    )
    assert assign.status_code == 200
    assert assign.json()["assignedTo"] == "Amulya Reddy"

    resv = client.patch(f"/api/alerts/{aid}/resolve", headers=headers)
    assert resv.status_code == 200
    assert resv.json()["status"] == "resolved"


def test_dashboard_reports_settings_users_audit(client):
    headers = _auth_headers(client)

    dash = client.get("/api/dashboard", headers=headers)
    assert dash.status_code == 200
    kpis = dash.json()["kpis"]
    assert kpis["totalSensors"] >= 10
    assert "onlineSensors" in kpis
    assert "offlineSensors" in kpis
    assert "totalAnomalies" in kpis
    assert "activeAlerts" in kpis

    rep = client.get("/api/reports?reportType=Sensor%20Performance&sensorId=all", headers=headers)
    assert rep.status_code == 200
    assert rep.json()["summary"]["totalReadings"] > 0

    csv_res = client.get("/api/reports/export?sensorId=all", headers=headers)
    assert csv_res.status_code == 200
    assert "date,normal,anomalies" in csv_res.text

    cfg = client.put("/api/settings", headers=headers, json={"rollingWindowSize": 8, "zScoreThreshold": 2.8})
    assert cfg.status_code == 200
    assert cfg.json()["rollingWindowSize"] == 8

    users = client.get("/api/users", headers=headers)
    assert users.status_code == 200
    assert len(users.json()) >= 5

    logs = client.get("/api/audit-logs", headers=headers)
    assert logs.status_code == 200
    assert len(logs.json()) >= 4

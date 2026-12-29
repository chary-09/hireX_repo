from datetime import datetime, timezone

from pydantic import BaseModel, Field

from .models import Alert, AuditLog, Reading, Sensor, SystemSettings, User


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    email: str
    password: str
    rememberMe: bool = False


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = Field(min_length=6, max_length=128)
    department: str = "Plant Operations"


class ForgotPasswordRequest(BaseModel):
    email: str


class ProfileUpdateRequest(BaseModel):
    name: str | None = None
    email: str | None = None
    department: str | None = None


class ChangePasswordRequest(BaseModel):
    currentPassword: str
    newPassword: str = Field(min_length=6, max_length=128)


class SensorCreateRequest(BaseModel):
    id: str | None = None
    name: str = Field(min_length=1, max_length=120)
    type: str = "Temperature"
    location: str = "Plant A"
    unit: str = "°C"
    latestReading: float = 0.0
    baseline: float | None = None
    stdDev: float = 1.2
    minThreshold: float = 0.0
    maxThreshold: float = 100.0
    status: str = "online"
    protocol: str = "MQTT"
    firmware: str = "v3.2.0"
    intervalSec: int = 30
    description: str = ""


class SensorUpdateRequest(BaseModel):
    name: str | None = None
    type: str | None = None
    location: str | None = None
    unit: str | None = None
    latestReading: float | None = None
    baseline: float | None = None
    stdDev: float | None = None
    minThreshold: float | None = None
    maxThreshold: float | None = None
    status: str | None = None
    protocol: str | None = None
    firmware: str | None = None
    intervalSec: int | None = None
    description: str | None = None


class ReadingCreateRequest(BaseModel):
    value: float
    timestamp: str | None = None


class SampleGenerateRequest(BaseModel):
    count: int = Field(default=24, ge=5, le=200)
    injectAnomalies: int = Field(default=3, ge=0, le=20)


class AlertActionRequest(BaseModel):
    notes: str | None = None


class AlertAssignRequest(BaseModel):
    assignedTo: str


class UserCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    password: str = "user1234"
    role: str = "Analyst"
    department: str = "Plant Operations"
    status: str = "active"


class UserUpdateRequest(BaseModel):
    name: str | None = None
    email: str | None = None
    role: str | None = None
    department: str | None = None
    status: str | None = None


class SettingsUpdateRequest(BaseModel):
    siteName: str | None = None
    timezone: str | None = None
    dataRetentionDays: int | None = None
    refreshIntervalSec: int | None = None
    rollingWindowSize: int | None = None
    zScoreThreshold: float | None = None
    upperDeviation: float | None = None
    lowerDeviation: float | None = None
    enableAlerts: bool | None = None
    emailNotifications: bool | None = None
    smsNotifications: bool | None = None
    webhookAlerts: bool | None = None
    criticalOnlyOffHours: bool | None = None
    twoFactorAuth: bool | None = None
    sessionTimeoutMin: int | None = None
    autoAckLowSeverity: bool | None = None


# ---------------------------------------------------------------------------
# Serializers matching the React frontend contract
# ---------------------------------------------------------------------------

def _as_utc(dt: datetime | None) -> datetime:
    if dt is None:
        return datetime.now(timezone.utc)
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def format_relative(dt: datetime | None) -> str:
    if dt is None:
        return "just now"
    seconds = int((datetime.now(timezone.utc) - _as_utc(dt)).total_seconds())
    if seconds < 60:
        return "just now"
    minutes = seconds // 60
    if minutes < 60:
        return f"{minutes} min ago"
    hours = minutes // 60
    if hours < 24:
        return f"{hours} hr ago"
    days = hours // 24
    return f"{days}d ago"


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "status": user.status,
        "department": user.department,
        "memberSince": user.member_since,
        "lastLogin": user.last_login,
    }


def serialize_sensor(sensor: Sensor) -> dict:
    return {
        "id": sensor.id,
        "name": sensor.name,
        "type": sensor.type,
        "location": sensor.location,
        "unit": sensor.unit,
        "latestReading": round(float(sensor.latest_reading), 2),
        "baseline": round(float(sensor.baseline), 2),
        "stdDev": round(float(sensor.std_dev), 2),
        "minThreshold": round(float(sensor.min_threshold), 2),
        "maxThreshold": round(float(sensor.max_threshold), 2),
        "status": sensor.status,
        "protocol": sensor.protocol,
        "firmware": sensor.firmware,
        "intervalSec": sensor.interval_sec,
        "description": sensor.description,
        "updatedAt": format_relative(sensor.updated_at),
    }


def serialize_reading(reading: Reading, index: int = 0) -> dict:
    ts = _as_utc(reading.timestamp)
    return {
        "id": reading.id,
        "index": index,
        "sensorId": reading.sensor_id,
        "time": ts.strftime("%H:%M"),
        "timestamp": ts.strftime("%b %d, %H:%M"),
        "isoTimestamp": ts.isoformat(),
        "value": round(float(reading.value), 2),
        "rollingMean": round(float(reading.rolling_mean), 2),
        "rollingStd": round(float(reading.rolling_std), 2),
        "upperThreshold": round(float(reading.upper_threshold), 2),
        "lowerThreshold": round(float(reading.lower_threshold), 2),
        "zScore": round(float(reading.z_score), 2),
        "isAnomaly": bool(reading.is_anomaly),
        "anomalyValue": round(float(reading.value), 2) if reading.is_anomaly else None,
    }


def serialize_alert(alert: Alert) -> dict:
    created = _as_utc(alert.created_at)
    return {
        "id": alert.id,
        "sensorId": alert.sensor_id,
        "sensorName": alert.sensor.name if alert.sensor else alert.sensor_id,
        "location": alert.sensor.location if alert.sensor else "Unknown",
        "issue": alert.issue,
        "severity": alert.severity,
        "status": alert.status,
        "time": created.strftime("%I:%M %p"),
        "date": created.strftime("%b %d, %Y"),
        "assignedTo": alert.assigned_to,
        "value": alert.value_text,
        "threshold": alert.threshold_text,
        "zScore": round(float(alert.z_score), 2),
        "notes": alert.notes,
    }


def serialize_audit(log: AuditLog) -> dict:
    created = _as_utc(log.created_at)
    return {
        "id": f"LOG-{log.id}",
        "time": created.strftime("%b %d, %I:%M %p"),
        "user": log.user,
        "action": log.action,
        "module": log.module,
        "details": log.details,
    }


def serialize_settings(s: SystemSettings) -> dict:
    return {
        "siteName": s.site_name,
        "timezone": s.timezone,
        "dataRetentionDays": s.data_retention_days,
        "refreshIntervalSec": s.refresh_interval_sec,
        "rollingWindowSize": s.rolling_window_size,
        "zScoreThreshold": float(s.z_score_threshold),
        "upperDeviation": float(s.upper_deviation),
        "lowerDeviation": float(s.lower_deviation),
        "enableAlerts": bool(s.enable_alerts),
        "emailNotifications": bool(s.email_notifications),
        "smsNotifications": bool(s.sms_notifications),
        "webhookAlerts": bool(s.webhook_alerts),
        "criticalOnlyOffHours": bool(s.critical_only_off_hours),
        "twoFactorAuth": bool(s.two_factor_auth),
        "sessionTimeoutMin": s.session_timeout_min,
        "autoAckLowSeverity": bool(s.auto_ack_low_severity),
    }

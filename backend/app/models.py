from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(180), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(40), default="Viewer", nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False)
    department: Mapped[str] = mapped_column(String(120), default="Plant Operations", nullable=False)
    member_since: Mapped[str] = mapped_column(String(40), nullable=False)
    last_login: Mapped[str] = mapped_column(String(60), default="Just now", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Sensor(Base):
    __tablename__ = "sensors"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    type: Mapped[str] = mapped_column(String(60), nullable=False)
    location: Mapped[str] = mapped_column(String(120), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), default="", nullable=False)
    latest_reading: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    baseline: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    std_dev: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    min_threshold: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    max_threshold: Mapped[float] = mapped_column(Float, default=100.0, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="online", nullable=False)
    protocol: Mapped[str] = mapped_column(String(40), default="MQTT", nullable=False)
    firmware: Mapped[str] = mapped_column(String(40), default="v3.2.0", nullable=False)
    interval_sec: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    readings: Mapped[list["Reading"]] = relationship(
        back_populates="sensor", cascade="all, delete-orphan"
    )
    anomalies: Mapped[list["Anomaly"]] = relationship(
        back_populates="sensor", cascade="all, delete-orphan"
    )
    alerts: Mapped[list["Alert"]] = relationship(
        back_populates="sensor", cascade="all, delete-orphan"
    )


class Reading(Base):
    __tablename__ = "readings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sensor_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("sensors.id", ondelete="CASCADE"), index=True, nullable=False
    )
    value: Mapped[float] = mapped_column(Float, nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    rolling_mean: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    rolling_std: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    upper_threshold: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    lower_threshold: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    z_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    is_anomaly: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    sensor: Mapped["Sensor"] = relationship(back_populates="readings")


class Anomaly(Base):
    __tablename__ = "anomalies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    sensor_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("sensors.id", ondelete="CASCADE"), index=True, nullable=False
    )
    reading_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("readings.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    value: Mapped[float] = mapped_column(Float, nullable=False)
    expected_mean: Mapped[float] = mapped_column(Float, nullable=False)
    upper_threshold: Mapped[float] = mapped_column(Float, nullable=False)
    lower_threshold: Mapped[float] = mapped_column(Float, nullable=False)
    z_score: Mapped[float] = mapped_column(Float, nullable=False)
    severity: Mapped[str] = mapped_column(String(20), nullable=False)
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    sensor: Mapped["Sensor"] = relationship(back_populates="anomalies")


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    sensor_id: Mapped[str] = mapped_column(
        String(20), ForeignKey("sensors.id", ondelete="CASCADE"), index=True, nullable=False
    )
    reading_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("readings.id", ondelete="SET NULL"), nullable=True
    )
    issue: Mapped[str] = mapped_column(String(200), nullable=False)
    severity: Mapped[str] = mapped_column(String(20), default="medium", nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False)
    assigned_to: Mapped[str] = mapped_column(String(120), default="Unassigned", nullable=False)
    value_text: Mapped[str] = mapped_column(String(60), default="", nullable=False)
    threshold_text: Mapped[str] = mapped_column(String(60), default="", nullable=False)
    z_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    sensor: Mapped["Sensor"] = relationship(back_populates="alerts")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user: Mapped[str] = mapped_column(String(120), nullable=False)
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    module: Mapped[str] = mapped_column(String(60), nullable=False)
    details: Mapped[str] = mapped_column(Text, default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class SystemSettings(Base):
    __tablename__ = "system_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    site_name: Mapped[str] = mapped_column(String(160), default="IoT Monitor Plant Network")
    timezone: Mapped[str] = mapped_column(String(60), default="UTC+05:30 (IST)")
    data_retention_days: Mapped[int] = mapped_column(Integer, default=90)
    refresh_interval_sec: Mapped[int] = mapped_column(Integer, default=30)
    rolling_window_size: Mapped[int] = mapped_column(Integer, default=6)
    z_score_threshold: Mapped[float] = mapped_column(Float, default=2.5)
    upper_deviation: Mapped[float] = mapped_column(Float, default=2.5)
    lower_deviation: Mapped[float] = mapped_column(Float, default=-2.5)
    enable_alerts: Mapped[bool] = mapped_column(Boolean, default=True)
    email_notifications: Mapped[bool] = mapped_column(Boolean, default=True)
    sms_notifications: Mapped[bool] = mapped_column(Boolean, default=False)
    webhook_alerts: Mapped[bool] = mapped_column(Boolean, default=True)
    critical_only_off_hours: Mapped[bool] = mapped_column(Boolean, default=True)
    two_factor_auth: Mapped[bool] = mapped_column(Boolean, default=True)
    session_timeout_min: Mapped[int] = mapped_column(Integer, default=60)
    auto_ack_low_severity: Mapped[bool] = mapped_column(Boolean, default=False)

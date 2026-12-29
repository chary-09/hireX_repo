from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..anomaly import get_or_create_settings, recompute_sensor_anomalies
from ..auth import get_current_user, log_audit
from ..database import get_db
from ..models import Sensor, User
from ..schemas import SettingsUpdateRequest, serialize_settings

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("")
def read_settings(
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
):
    return serialize_settings(get_or_create_settings(db))


@router.put("")
def update_settings(
    payload: SettingsUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    s = get_or_create_settings(db)
    updates = payload.model_dump(exclude_none=True)
    field_map = {
        "siteName": "site_name",
        "timezone": "timezone",
        "dataRetentionDays": "data_retention_days",
        "refreshIntervalSec": "refresh_interval_sec",
        "rollingWindowSize": "rolling_window_size",
        "zScoreThreshold": "z_score_threshold",
        "upperDeviation": "upper_deviation",
        "lowerDeviation": "lower_deviation",
        "enableAlerts": "enable_alerts",
        "emailNotifications": "email_notifications",
        "smsNotifications": "sms_notifications",
        "webhookAlerts": "webhook_alerts",
        "criticalOnlyOffHours": "critical_only_off_hours",
        "twoFactorAuth": "two_factor_auth",
        "sessionTimeoutMin": "session_timeout_min",
        "autoAckLowSeverity": "auto_ack_low_severity",
    }
    recompute_needed = False
    for api_key, model_key in field_map.items():
        if api_key in updates:
            setattr(s, model_key, updates[api_key])
            if api_key in ("rollingWindowSize", "zScoreThreshold", "upperDeviation", "lowerDeviation"):
                recompute_needed = True

    db.commit()
    db.refresh(s)

    if recompute_needed:
        for sensor in db.query(Sensor).all():
            recompute_sensor_anomalies(db, sensor, create_alerts=False)

    log_audit(
        db,
        current_user.email.split("@")[0],
        "Updated settings",
        "Settings",
        f"Window={s.rolling_window_size}, Z-score={s.z_score_threshold}",
    )
    return serialize_settings(s)

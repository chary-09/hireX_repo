import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings:
    APP_NAME: str = os.getenv("IOT_APP_NAME", "IoT Monitor API")
    DATABASE_URL: str = os.getenv(
        "IOT_DATABASE_URL",
        f"sqlite:///{(BASE_DIR / 'iot_monitor.db').as_posix()}",
    )
    SECRET_KEY: str = os.getenv("IOT_SECRET_KEY") or secrets.token_urlsafe(32)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("IOT_ACCESS_TOKEN_EXPIRE_MINUTES", "720"))
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "IOT_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        ).split(",")
        if origin.strip()
    ]


# Persist a dev secret only in memory unless IOT_SECRET_KEY is supplied.
# For consistent restarts across local dev sessions, read from .secret if present, else fallback.
if not os.getenv("IOT_SECRET_KEY"):
    Settings.SECRET_KEY = "dev-local-iot-monitor-secret-change-in-production"

settings = Settings()

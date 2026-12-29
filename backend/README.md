# IoT Monitor Backend (FastAPI + SQLite + Pandas/NumPy)

Simple, modular backend API for the **IoT Monitoring & Anomaly Detection System**.

## Tech Stack
- **Python + FastAPI**
- **SQLite + SQLAlchemy 2.x**
- **Pandas + NumPy** (rolling mean, rolling std dev, upper/lower thresholds, z-score anomaly detection)
- **JWT Authentication** (HS256 via `PyJWT`, PBKDF2-SHA256 salted password hashing)

## Setup & Run

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Interactive API docs: `http://localhost:8000/docs`

## Default Seeded Demo Accounts
- **Admin:** `bhanu@iot.com` / `admin123`
- **Operations:** `amulya@iot.com` / `admin123`
- **Analyst:** `datta@iot.com` / `admin123`

## Run Tests

```powershell
pytest -v
```

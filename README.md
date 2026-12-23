# SubTrack – Subscription Manager

A full-stack subscription management application built with React, Vite, Python, FastAPI, SQLAlchemy and TiDB.

SubTrack helps users manage recurring subscriptions, monitor monthly and yearly expenses, track price changes, review upcoming renewals and understand their spending through an interactive dashboard.

**Live Demo:** https://subtrack-app-2026.netlify.app

**API Documentation:** https://subtrack-api-i06l.onrender.com/docs

**Source Code:** https://github.com/ishantbollu15/SubTrack

> **Note:** The backend is hosted on Render's free tier and may sleep when idle. The first request after inactivity can take approximately a minute to complete.

## Features

### Subscription Management
- Secure user registration and login.
- Add, edit, pause, cancel, reactivate and delete subscriptions.
- Support for weekly, monthly, quarterly and yearly billing cycles.
- Track subscription usage dates and notes.
- Automatically record subscription price changes.

### Dashboard and Analytics
- Monthly and yearly expense summaries.
- Separate expense totals for each currency.
- Category-wise spending breakdown.
- Smart spending insights, including expensive subscriptions and spending peaks.
- Subscription optimization suggestions based on a 30-day usage threshold.
- Twelve-month expense forecasting based on scheduled renewal dates and current subscription prices.

### Renewal Management
- Automatic calculation of upcoming renewal dates.
- Upcoming renewals dashboard panel.
- Interactive renewal calendar.
- In-app Notification Centre.
- Automatic generation of renewal notifications for subscriptions renewing within the next three days when the Notification Centre is opened or refreshed.
- Read and dismiss notification functionality.

### Account Security and Data Management
- JWT-based authentication.
- Argon2 password hashing.
- User-specific data access.
- Login and registration rate limiting.
- Account deletion with password confirmation.
- Personal account data export in JSON format.
- Security-related HTTP response headers.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Routing | React Router |
| Data fetching | TanStack Query |
| Animations | Motion |
| Charts | Recharts |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Database migrations | Alembic |
| Database | TiDB Cloud |
| Database driver | PyMySQL |
| Authentication | JWT, Argon2 |
| Frontend hosting | Netlify |
| Backend hosting | Render |
| CI/CD checks | GitHub Actions |
| Backend testing | pytest |

## Architecture

The application uses a client-server architecture.

1. The React frontend communicates with the FastAPI backend through REST API endpoints.
2. FastAPI handles authentication, subscription operations, notifications and expense calculations.
3. SQLAlchemy manages database interactions.
4. TiDB Cloud stores user accounts, subscriptions, price history and notifications.
5. Alembic manages database schema migrations.

## Design and Technical Decisions

- Financial amounts are stored and calculated using decimal values rather than floating-point arithmetic.
- Expenses are calculated separately for each currency; currency conversion is not performed.
- Only active subscriptions contribute to expense totals and forecasts.
- Renewal calculations preserve the original subscription billing-date anchor, including month-end and leap-year cases.
- Forecasts use scheduled renewal dates and current stored prices. They do not predict future price changes or cancellations.
- Database schema changes are managed through Alembic migrations.
- Database connections support TLS certificate verification.
- Renewal notifications use database-level uniqueness constraints to prevent duplicate notifications.

## Security and Known Limitations

- Login and registration rate limits are stored in memory. They reset when the backend restarts and are not shared between multiple backend workers.
- Authentication tokens are stored in browser `localStorage`.
- Email verification and password-reset workflows are not currently implemented.
- Renewal notifications are generated when the Notification Centre is opened or refreshed. Background scheduling, email notifications and push notifications are not implemented.
- The application does not perform automatic currency conversion.
- The expense forecast is an estimate based on currently stored subscription information.

## Running Locally

### Prerequisites

- Python 3.13
- Node.js 22
- npm
- A MySQL-compatible database, such as TiDB Cloud or a local MySQL instance

### 1. Clone the Repository

```bash
git clone https://github.com/ishantbollu15/SubTrack.git
cd SubTrack
```

### 2. Configure the Backend

```powershell
cd backend

python -m venv venv
venv\Scripts\activate

pip install -r requirements.txt

copy .env.example .env
```

Update `backend/.env` with your database credentials and a secure secret key.

Important environment variables:

| Variable | Description |
|---|---|
| `DB_USER` | Database username |
| `DB_PASSWORD` | Database password |
| `DB_HOST` | Database hostname |
| `DB_PORT` | Database port |
| `DB_NAME` | Database name |
| `DB_SSL_CA` | Optional TLS CA certificate path or `certifi` |
| `SECRET_KEY` | Secret used to sign JWT tokens |
| `ALGORITHM` | JWT signing algorithm; default `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiration in minutes |
| `CORS_ORIGINS` | Allowed frontend origins |

Apply database migrations and start the backend:

```powershell
alembic upgrade head
uvicorn app.main:app --reload
```

Backend runs at `http://127.0.0.1:8000`.

API documentation: `http://127.0.0.1:8000/docs`

### 3. Configure the Frontend

Open a second terminal:

```powershell
cd frontend

npm install

copy .env.example .env
```

Set the API URL in `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

The frontend runs at `http://localhost:5173`.

### 4. Running Tests and Checks

Backend tests:

```powershell
cd backend
pytest
```

Frontend lint:

```powershell
cd frontend
npm run lint
```

Frontend production build:

```powershell
npm run build
```

Dependency security audits:

```powershell
# Backend, from the backend folder
pip-audit -r requirements.txt

# Frontend, from the frontend folder
npm audit
```

## Continuous Integration

GitHub Actions automatically runs checks for pushes and pull requests targeting the `main` branch.

The workflow includes:

- Backend tests using Python 3.13.
- Backend dependency vulnerability audit using pip-audit.
- Frontend lint checks using Node.js 22.
- Frontend production build.
- Frontend dependency audit using npm audit.

## Future Improvements

- Email verification and password recovery.
- Background renewal reminders and email notifications.
- Redis-backed rate limiting for multi-worker deployments.
- More detailed subscription price-history analytics.
- Budget limits and spending goals.
- Improved forecasting and savings recommendations.

---

**SubTrack** is a full-stack project demonstrating frontend development, REST API design, authentication, database management, financial calculations, automated testing, security practices and cloud deployment.
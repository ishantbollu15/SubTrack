# SubTrack

A full-stack subscription tracker. Add what you pay for once, and SubTrack
totals it per month and per year, per currency.

**Live demo:** https://subtrack-app-2026.netlify.app
**API docs:** https://subtrack-api-i06l.onrender.com/docs

> The backend runs on a free tier and sleeps when idle, so the first request
> after a quiet period can take about a minute.

## Features

- Register and log in (JWT, Argon2 password hashing)
- Add, edit, pause, cancel, reactivate and delete subscriptions
- Monthly and yearly cost per subscription (weekly, monthly, quarterly, yearly billing)
- Dashboard totals per currency with a category breakdown
- Price changes are recorded automatically when an amount is edited
- Each user can only see and change their own data
- Login attempts and sign-ups are rate limited.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, TanStack Query |
| Backend | Python, FastAPI, SQLAlchemy, Alembic |
| Database | TiDB Cloud (MySQL-compatible); MySQL locally |
| Hosting | Netlify (frontend), Render (backend) |
| Tests | pytest |

## Design decisions

- Money is stored as exact decimals, never floats.
- Totals are kept per currency; there is no currency conversion.
- Only active subscriptions count toward totals.
- Schema changes go through Alembic migrations.

## Limitations

- Rate limits are held in memory and reset when the server restarts.
- Login tokens are stored in the browser's `localStorage` and expire after a set time.

## Run locally

Backend:

    cd backend
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    copy .env.example .env      # then fill in the values
    alembic upgrade head
    uvicorn app.main:app --reload

Frontend:

    cd frontend
    npm install
    copy .env.example .env
    npm run dev

Tests: `pytest` (from the backend folder).

## Roadmap

Renewal dates and upcoming-renewal reminders, spending charts,
unused-subscription detection, budget limits, a what-if savings calculator.
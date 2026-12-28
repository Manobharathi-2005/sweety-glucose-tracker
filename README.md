# Sweety – Blood Glucose Tracker

A clean, full-stack web application where a diabetes patient can register, log in, record up to 4 blood-glucose readings per day, edit or delete readings, and view daily, month-to-date, and previous-month reports.

> Built with **React + Express + PostgreSQL** (`pg` with plain SQL — no MongoDB/Mongoose).

## Features

- User registration, login, session persistence, and logout using `bcrypt` + JWT (`Authorization: Bearer <token>`)
- Strict user isolation: every user can view, edit, and delete only their own readings
- Four fixed daily reading slots:
  - `morning` — Morning (fasting)
  - `after_breakfast` — After breakfast
  - `after_lunch` — After lunch
  - `after_dinner` — After dinner
- Full CRUD for readings (date picker, 4 slot cards, add/edit form, delete confirmation)
- Server-side validation as the source of truth with clear inline UI error messages
- Daily, month-to-date, and previous calendar month summary reports (`highest`, `lowest`, `average` rounded to 1 decimal place, `count`) with friendly empty states
- Idempotent seed script with fictional demo data relative to today (never future dates)
- Automated backend tests with Jest + Supertest using a separate test database

## Tech Stack

- **Frontend:** React 18, Vite 5, JavaScript, React Router 6, plain CSS, `fetch`
- **Backend:** Node.js, Express 4, JavaScript (CommonJS)
- **Database:** PostgreSQL (`pg` package with parameterized plain SQL)
- **Auth:** `bcrypt` + `jsonwebtoken`
- **Testing:** Jest + Supertest

## Folder Structure

```text
sweety-glucose-tracker/
├── client/
│   ├── src/
│   │   ├── api/
│   │   │   ├── authApi.js
│   │   │   ├── readingsApi.js
│   │   │   └── reportsApi.js
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── ReadingCard.jsx
│   │   │   ├── ReadingForm.jsx
│   │   │   └── ReportCard.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   └── ReportsPage.jsx
│   │   ├── utils/
│   │   │   ├── dateUtils.js
│   │   │   └── slotLabels.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── migrations/
│   │   └── 001_create_tables.sql
│   ├── scripts/
│   │   ├── migrate.js
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── readingsController.js
│   │   │   └── reportsController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js
│   │   │   └── validateReading.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── readingsRoutes.js
│   │   │   └── reportsRoutes.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── readingsService.js
│   │   │   └── reportsService.js
│   │   ├── utils/
│   │   │   ├── dateUtils.js
│   │   │   ├── httpError.js
│   │   │   └── reportRanges.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── auth.test.js
│   │   ├── readings.test.js
│   │   ├── reports.test.js
│   │   └── testDb.js
│   ├── .env.example
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **PostgreSQL** (local service running on port `5432`)
- **Git**

## Setup Instructions

### 1. Create PostgreSQL Databases

Open `psql` (SQL Shell) or pgAdmin and create two separate databases (one for development, one for automated tests):

```sql
CREATE DATABASE sweety_db;
CREATE DATABASE sweety_test_db;
```

### 2. Configure Environment Variables

Copy the example files (never commit real `.env` files):

**Windows PowerShell:**
```powershell
cd server
Copy-Item .env.example .env

cd ..\client
Copy-Item .env.example .env
```

**macOS / Linux:**
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env` with your local PostgreSQL credentials and a strong random `JWT_SECRET`.

### 3. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend (in another terminal or after cd ..)
cd ../client
npm install
```

### 4. Run Database Migrations

From `server/`:

```bash
# Development database
npm run migrate

# Test database (PowerShell)
$env:NODE_ENV="test"; npm run migrate; Remove-Item Env:NODE_ENV

# Test database (macOS / Linux)
NODE_ENV=test npm run migrate
```

### 5. Seed Demo Data (Optional but Recommended)

From `server/`:

```bash
npm run seed
```

Running `npm run seed` more than once is safe and will not create duplicate rows (`ON CONFLICT DO NOTHING`).

**Demo Login Credentials (fictional):**
- **Email:** `demo@sweety.local`
- **Password:** `Demo@123`

## Running the App

### Backend (Terminal 1)

```bash
cd server
npm run dev
```

- API base URL: `http://localhost:5000/api`
- Server health check: `http://localhost:5000/api/health`
- Database health check: `http://localhost:5000/api/health/db`

### Frontend (Terminal 2)

```bash
cd client
npm run dev
```

- App URL: `http://localhost:5173`

## Running Tests & Production Build

```bash
# Backend tests (uses sweety_test_db, never touches sweety_db)
cd server
npm test

# Frontend production build
cd ../client
npm run build
```

## API Endpoint Summary

All API JSON uses **camelCase**; PostgreSQL columns use **snake_case**. Errors always return `{ "message": "..." }`.

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | No | Checks Express server status |
| `GET` | `/api/health/db` | No | Checks PostgreSQL connectivity |

### Authentication
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | No | Registers a new user (`201`, returns `{ token, user }`) |
| `POST` | `/api/auth/login` | No | Logs in an existing user (`200`, returns `{ token, user }`) |
| `GET` | `/api/auth/me` | Bearer JWT | Returns current user without `password_hash` |

### Readings
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/readings?date=YYYY-MM-DD` | Bearer JWT | Lists logged-in user's readings for a date |
| `POST` | `/api/readings` | Bearer JWT | Creates a reading (`201`) |
| `PUT` | `/api/readings/:id` | Bearer JWT | Updates user's own reading (`200`) |
| `DELETE` | `/api/readings/:id` | Bearer JWT | Deletes user's own reading (`200`) |

**Example reading payload:**
```json
{
  "readingDate": "2026-12-28",
  "slot": "after_lunch",
  "valueMgDl": 150
}
```

### Reports
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Bearer JWT | Returns `daily`, `monthToDate`, and `monthly` reports |

## Validation Rules & Status Codes

| Rule | Status | Message |
| --- | --- | --- |
| Missing glucose value | `400` | `Please enter a glucose value.` |
| Non-integer or outside `40–600` | `400` | `Value must be between 40 and 600 mg/dl.` |
| Future date | `400` | `Date cannot be in the future.` |
| Missing or invalid calendar date | `400` | `Please provide a valid date in YYYY-MM-DD format.` |
| Missing or invalid slot | `400` | `Please select a valid slot: morning, after_breakfast, after_lunch, or after_dinner.` |
| Duplicate slot on same date | `409` | `You already have an After lunch reading for this date.` *(slot label matches selection)* |
| More than 4 readings in one day | `400` | `You can add only 4 readings per day.` |
| Duplicate registration email | `409` | `An account with this email already exists.` |
| Wrong login email/password | `401` | `Invalid email or password.` |
| Missing/invalid JWT | `401` | `Authentication required. Please log in.` / `Invalid or expired token. Please log in again.` |
| Missing or another user's reading | `404` | `Reading not found.` |

## Report Definitions

Given a selected date `YYYY-MM-DD`, `GET /api/reports?date=YYYY-MM-DD` returns:

- **`daily`**: Selected date only (includes `readings` array with `slotLabel`).
- **`monthToDate`**: First day of the selected month through the selected date.
- **`monthly`**: Complete **previous calendar month** (not the last 30 days).

Example for `2026-10-15`:
- `daily`: `2026-10-15` to `2026-10-15`
- `monthToDate`: `2026-10-01` to `2026-10-15`
- `monthly`: `2026-09-01` to `2026-09-30`

January edge case (`2027-01-15`):
- `monthly`: `2026-12-01` to `2026-12-31`

Each report object contains `startDate`, `endDate`, `count`, `highest`, `lowest`, and `average` (rounded to 1 decimal place). When no readings exist, `count` is `0` and `highest`/`lowest`/`average` are `null`.

## Screenshots

*Add screenshots of the Login page, Dashboard (4 slot cards), Validation error state, and Reports page inside `docs/screenshots/` and link them here before final submission.*

<!-- Example once added:
![Dashboard](docs/screenshots/dashboard.png)
![Reports](docs/screenshots/reports.png)
-->

## Notes & Assumptions

- **Local calendar dates:** Reading dates are stored as PostgreSQL `DATE` values and handled as `YYYY-MM-DD` strings in local calendar time (using `TO_CHAR` in SQL and local date formatting in JS) to prevent UTC off-by-one shifts around midnight.
- **One user + one date + one slot = one reading:** Enforced both in backend validation and via PostgreSQL's `UNIQUE (user_id, reading_date, slot)` constraint.
- **Maximum 4 readings per day:** The `CHECK` constraint allows only the four fixed slots (`morning`, `after_breakfast`, `after_lunch`, `after_dinner`). Together with the unique constraint, the database itself guarantees no more than 4 readings per user per day.
- **Monthly means previous calendar month:** For example, any date in January reports the full prior December.
- **Disclaimer:** All seeded data is fictional. This application is a take-home engineering project and is not medical advice.

## What I Would Improve With More Time

- Add pagination/history filtering on readings across a date range
- Add Docker Compose for one-command PostgreSQL + backend + frontend startup
- Add frontend tests (Vitest + React Testing Library)
- Add optional trend charts and CSV export for reports
- Add refresh tokens / HTTP-only cookies for enhanced session security
- Add rate limiting on `/api/auth/*` endpoints

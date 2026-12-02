# HireATech — College Project

Home-services marketplace prototype connecting customers in **Birtamod, Jhapa**
with local technicians (plumbers, electricians, carpenters, cleaners, appliance
repair, painters).

This repository holds the whole project in three parts:

| Folder | What it is | Stack |
|---|---|---|
| [`backend/`](./backend/) | The REST API | Node.js 20+ · Express 5 · PostgreSQL 16 · raw SQL (`pg`, no ORM) |
| [`frontend/`](./frontend/) | The web app | React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router 7 |
| [`context/`](./context/) | All project documentation | Markdown |

Original requirement: [`HireATech_College_Project_Scope.md`](./HireATech_College_Project_Scope.md)

---

## Quick start

### 1. Backend (port 4000)

```bash
cd backend
npm install
cp .env.example .env       # set DB_PASSWORD + the four EMAILJS_* values
npm run db:setup           # creates the DB, 15 tables and the seed data
npm run dev                # http://localhost:4000
```

Health check: `GET http://localhost:4000/api/health`

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`, so the browser
only ever sees one origin and the `httpOnly` session cookie works without any
CORS configuration.

### 3. Tests

```bash
cd backend
npm run test:api           # 144/144 integration checks against a real database
```

---

## Demo accounts

All three are pre-verified and log in directly.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@hireatech.local` | `Admin@123` |
| Technician | `tech@hireatech.local` | `Tech@123` |
| Customer | `customer@hireatech.local` | `Customer@123` |

---

## What is implemented

- **Auth** — customer/technician signup, 6-digit email verification (EmailJS),
  login, forgot/reset password (OWASP enumeration-proof responses), server-side
  session cookie, role guards, rate limiting, account lockout.
- **Catalog** — areas, categories, predefined services, ranked fuzzy + phonetic
  technician search (`pg_trgm` + `fuzzystrmatch`), filters, pagination, public
  technician profile.
- **Technician** — profile, visit charge, up to 3 categories, offerings with
  per-service prices, weekly schedule, incoming requests, accept/reject,
  start/complete, cancel, stats.
- **Customer** — booking creation with price snapshots, own booking list and
  detail, cancellation rules, reviews of completed bookings.
- **Admin** — user status management, technician approval queue, category and
  service CRUD, booking oversight with audited cancellation, dashboard stats.
- **Safety** — database-level double-booking prevention, booking expiry
  (cron + lazy check), SQL-level contact privacy, price snapshots, audit trail.

52 endpoints · 15 tables · 144/144 integration checks passing.

---

## Documentation

| File | Purpose |
|---|---|
| [`context/README.md`](./context/README.md) | Backend setup, scripts, structure, design decisions |
| [`context/API.md`](./context/API.md) | Full endpoint contract (request bodies, responses, errors) |
| [`context/ERD.md`](./context/ERD.md) | Mermaid ER diagram and cardinalities |
| [`context/DBMS_NOTES.md`](./context/DBMS_NOTES.md) | Viva notes: normalization, transactions, locking, indexing |
| [`context/TECHNICAL.md`](./context/TECHNICAL.md) | Original technical specification + as-built notes |
| [`context/HANDOFF.md`](./context/HANDOFF.md) | Full project journal and decisions |

---

## Out of scope (college prototype)

Online payments, platform commission, in-app chat, GPS/maps, multi-city,
job bidding, native mobile app, notifications, visit-only bookings and
technician days-off are not implemented.

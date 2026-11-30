# HireATech — Backend (College Prototype)

Express 5 + PostgreSQL backend for the HireATech home-services marketplace
(Birtamod, Jhapa). Scope source:
[`HireATech_College_Project_Scope.md`](../HireATech_College_Project_Scope.md).

> **Status: backend complete.** 48 endpoints across 6 modules, 112/112 integration
> checks passing (session-cookie auth, role guards, rate limiting, lockout,
> fuzzy + phonetic search, cancellation audit, contact privacy).
> Frontend is intentionally out of scope for this repository.
>
> College prototype only: no payments, no chat, no maps, no native app.

---

## Feature checklist

| Area | Delivered |
|---|---|
| Auth | customer signup, technician signup, login, server-side session cookie, `me`, edit own account, logout revocation, lockout + rate limiting |
| Roles | `customer`, `technician`, `admin` guards on every protected route |
| Admin | user status management, technician approve/reject/suspend, category CRUD, service CRUD, booking oversight, audited cancellation, dashboard stats |
| Catalog | areas, categories, services, ranked fuzzy search (exact → alias → keyword → phonetic → typo), category/service/area/price filters, pagination, public technician profile |
| Technician | profile + visit charge, up to 3 categories, offerings/prices, weekly schedule, incoming requests, accept/reject, start/complete, cancel an accepted job, stats |
| Customer | booking creation, own booking list/detail, cancel rules, review completed bookings |
| Privacy | phone + landmark revealed only after a booking is accepted — enforced in the SQL query |
| Reviews | one per completed booking, 1–5 rating, public list with average |
| Database | 14 tables, constraints, indexes, triggers, view, audit history, seed data, `pg_trgm` + `fuzzystrmatch` search extensions |
| Booking safety | DB-enforced double-booking prevention, price snapshots, configurable expiry + cron sweep + lazy expiry |

---

## Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 20+ (tested on 24) |
| Framework | Express 5 |
| Database | PostgreSQL 16 (local; SSL switch for remote) |
| DB access | `pg` with **parameterized raw SQL** — no ORM |
| Auth | server-side sessions + httpOnly cookie, SHA-256 token hashes, bcrypt passwords |
| Validation | `express-validator` |
| Security | helmet, role guards, CORS with credentials, login rate limit, account lockout |
| Background work | `node-cron` booking expiry sweep + session cleanup |

---

## Quick start

**Prerequisites:** Node.js 20+, PostgreSQL 16 running locally.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env: set DB_PASSWORD (session/auth settings have safe defaults)

# 3. Create database, tables and seed data (one command)
npm run db:setup

# 4. Run
npm run dev            # http://localhost:4000
```

Health check: `GET http://localhost:4000/api/health`

If PostgreSQL is installed but stopped:

```bash
sudo service postgresql start
```

### Demo accounts (from seed)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hireatech.local | Admin@123 |
| Technician | tech@hireatech.local | Tech@123 |
| Customer | customer@hireatech.local | Customer@123 |

Seed also includes 10 Birtamod areas, 6 categories, 31 predefined services, and
one approved technician with 5 offerings and a Mon–Sat schedule.

---

## Environment variables

| Key | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | environment mode |
| `PORT` | `4000` | API port |
| `CORS_ORIGIN` | `http://localhost:5173` | allowed frontend origin(s), comma-separated |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `postgres` | database user |
| `DB_PASSWORD` | `postgres` | database password |
| `DB_NAME` | `hireatech` | database name |
| `DB_SSL` | `false` | `true` for a remote/managed Postgres |
| `SESSION_COOKIE_NAME` | `hat_session` | name of the httpOnly session cookie |
| `SESSION_TTL_HOURS` | `168` | session lifetime (7 days) |
| `COOKIE_SECURE` | `false` | force `Secure` cookies (auto-on in production) |
| `AUTH_MAX_FAILED_LOGINS` | `5` | failed passwords before lockout |
| `AUTH_LOCKOUT_MINUTES` | `15` | lockout duration |
| `AUTH_RATE_LIMIT_MAX` | `50` | login requests per IP per 15 minutes |
| `AUTH_REGISTER_LIMIT_MAX` | `50` | registration requests per IP per hour |
| `BOOKING_RESPONSE_TIMEOUT_MINUTES` | `120` | technician response window |
| `BOOKING_EXPIRY_CRON` | `*/30 * * * * *` | sweep interval |

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | start with auto-reload (`node --watch`) |
| `npm start` | start normally |
| `npm run db:setup` | create DB (if missing) + run schema + seed using `.env` credentials |
| `npm run db:schema` | apply `database/schema.sql` via `psql` |
| `npm run db:seed` | apply `database/seed.sql` via `psql` |
| `npm run db:reset` | re-run schema + seed (drops all app tables) |
| `npm run test:api` | start API on :4100 and run all integration suites |

> `schema.sql` and `db:reset` drop and recreate all application tables. Use them
> in development only.

---

## Project structure

```
HireATech_College_Project/
├── package.json
├── .env / .env.example
├── README.md                   # short pointer to context/
├── HireATech_College_Project_Scope.md
│
├── context/                    # all project docs, kept together
│   ├── README.md               # main project README
│   ├── HANDOFF.md              # full project journal / handoff
│   ├── API.md                  # full endpoint contract
│   ├── ERD.md                  # Mermaid ER diagram + cardinalities
│   └── DBMS_NOTES.md           # viva notes: normalization, transactions, locking
│
├── database/
│   ├── create_database.sql
│   ├── schema.sql              # 14 tables, constraints, indexes, view, trigger
│   └── seed.sql                # areas, catalog, aliases, settings, demo users
│
├── scripts/
│   └── setup-db.js             # npm run db:setup
│
├── src/
│   ├── app.js                  # Express wiring (helmet, cors, json, routes)
│   ├── server.js               # startup, cron, graceful shutdown
│   │
│   ├── config/
│   │   ├── env.js              # env parsing + validation
│   │   └── db.js               # pg Pool, query(), withTransaction()
│   │
│   ├── middleware/
│   │   ├── auth.js             # session cookie -> req.user (DB status re-check)
│   │   ├── authorize.js        # role guard
│   │   ├── rateLimit.js        # per-IP caps on login/register
│   │   ├── validate.js         # express-validator -> 422
│   │   ├── errorHandler.js     # HttpError + PostgreSQL error mapping
│   │   └── notFound.js
│   │
│   ├── modules/
│   │   ├── auth/               # routes / controller / service / validation
│   │   ├── catalog/            # areas, categories, services, technician search
│   │   ├── admin/              # users, approvals, catalog CRUD, bookings, stats
│   │   ├── technicians/        # profile, offering, schedule, requests
│   │   ├── bookings/           # customer bookings + expiry service
│   │   └── reviews/            # public review list
│   │
│   ├── jobs/
│   │   ├── bookingExpiry.job.js
│   │   └── sessionCleanup.job.js
│   │
│   ├── routes/
│   │   └── index.js            # mounts all modules under /api
│   │
│   └── utils/
│       ├── asyncHandler.js
│       ├── httpError.js
│       ├── session.js          # token generation/hash + cookie helpers
│       ├── pagination.js
│       └── password.js
│
└── tests/
    ├── run.js                  # starts API on :4100, runs all suites
    ├── admin.test.js           # 18 checks
    ├── technician.test.js      # 22 checks
    ├── bookings.test.js        # 23 checks
    └── auth.test.js            # 13 checks
```

Each module follows the same layer flow:

```
routes.js → controller.js → service.js → config/db.js (raw SQL)
                 ↑
           validation.js
```

---

## API overview

Full contract with request bodies and responses: [`API.md`](./API.md).

| Mount | Module | Auth | Endpoints |
|---|---|---|---|
| `/api` | health + root | public | 2 |
| `/api/auth` | auth | public + session cookie | 6 |
| `/api/catalog` | catalog | public | 5 |
| `/api/admin` | admin | session + admin | 15 |
| `/api/technician` | technician | session + technician | 14 |
| `/api/bookings` | bookings | session + customer | 5 |
| `/api/reviews` | reviews | public | 1 |

Search example:

```
GET /api/catalog/technicians?q=tap&category_id=1&area_id=1&min_price=300&max_price=1000&page=1&limit=10
```

`q` is fuzzy: exact names, service aliases (`faucet fitting`), typos
(`tap fixtur`) and sound-alikes (`toilett`) all match, and the response says
how (`match_rank`, `matched_via`, `matched_service`).

---

## Key design decisions

### Booking status machine

```
pending ──accept──> accepted ──start──> in_progress ──complete──> completed
   │                    │
   ├─reject──> rejected  └─cancel──> cancelled
   ├─cancel──> cancelled
   └─timeout─> expired
```

Every transition is written to `booking_status_history` with the actor and reason
(where applicable).

### Who closed the booking

A closed booking always names the actor in `bookings.cancelled_by`:

| `cancelled_by` | Set by |
|---|---|
| `customer` | `PATCH /api/bookings/:id/cancel` |
| `technician` | `PATCH /api/technician/bookings/:id/cancel` (accepted jobs only) |
| `admin` | `PATCH /api/admin/bookings/:id/cancel` |
| `system` | response timeout / automatic cancellation |

A `CHECK` constraint keeps the column consistent with the status: `cancelled`
and `expired` bookings must name the actor, live bookings must have `NULL`.

### Contact privacy

The phone number and the landmark (address hint) are only returned when the
booking is `accepted`, `in_progress` or `completed`. The gate is written **in
the SQL query**, not in JavaScript:

```sql
CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
     THEN tu.phone ELSE NULL END AS technician_phone
```

So a `pending` booking never carries a phone number in any response, and there
is no code path that can accidentally leak one.

### Double-booking prevention

A **partial unique index** covers only live bookings:

```sql
CREATE UNIQUE INDEX uq_bookings_active_slot
  ON bookings (technician_id, booking_date, slot)
  WHERE status IN ('pending', 'accepted', 'in_progress');
```

- Two simultaneous inserts for the same slot: PostgreSQL rejects the second with
  SQLSTATE `23505`, mapped to HTTP `409`.
- Rejected / cancelled / expired / completed rows fall outside the index, so the
  slot is automatically freed.
- Creation runs inside `withTransaction()` so availability checks, snapshots and
  insert are atomic.

### Response timeout

- Configurable in `.env` (`BOOKING_RESPONSE_TIMEOUT_MINUTES`, currently **120**;
  the scope's original 2-minute figure is a setting change away).
- Each booking stores `expires_at` at insert time.
- Expiry happens two ways:
  1. **Cron sweep** every 30 s (`src/jobs/bookingExpiry.job.js`) — bulk update +
     audit rows.
  2. **Lazy check** (`expireIfDue`) on booking reads, so the API never returns a
     stale `pending`.
- Expiring removes the row from the partial unique index, releasing the slot.

### Price snapshots

`bookings` stores `service_price_snapshot`, `visit_charge_snapshot` and
`estimated_total`. Later price edits never change historical totals.

### Auth

- Passwords: bcrypt, cost 10.
- Login creates a row in `sessions`; the browser gets a random 256-bit token in
  an `httpOnly`, `SameSite=Lax` cookie (Secure in production). Only the token's
  SHA-256 hash is stored, so a database leak cannot be replayed.
- `authenticate` joins the session to the user on every request, so logout,
  expiry and suspended/deleted accounts take effect immediately.
- Logout deletes the session row and clears the cookie.
- After 5 failed passwords the account is locked for 15 minutes (`429`), and
  login/register endpoints are rate-limited per IP (see env table).

### Soft deletes

Categories and services are deactivated (`is_active = false`) instead of hard
deleted, because historical bookings reference them. Deleting a category also
deactivates its services. Technician offerings behave the same way.

### Ownership and authorization

- Role guards run in `routes/index.js`.
- Ownership checks run in services (a customer can only read/cancel/review their
  own booking; a technician can only act on their own bookings).
- Admin cancellation requires a reason and records the acting admin.

---

## Database

14 tables: `areas`, `users`, `technician_profiles`, `categories`, `services`,
`service_aliases`, `technician_categories`, `technician_services`,
`technician_schedules`, `bookings`, `reviews`, `platform_settings`,
`booking_status_history`, `sessions`.

DBMS concepts demonstrated: primary/foreign keys, UNIQUE, NOT NULL, CHECK,
1:N and M:N relationships, junction tables, normalization, JOINs, GROUP BY
aggregates, transactions, indexes, CRUD, a view, a trigger, and PostgreSQL
extensions (`pg_trgm`, `fuzzystrmatch`) for fuzzy + phonetic search.

Details: [`ERD.md`](./ERD.md) and [`DBMS_NOTES.md`](./DBMS_NOTES.md).

---

## Tests

```bash
npm run test:api
```

Starts the API on port `4100`, runs five integration suites against the real
database, then shuts the server down. Each suite creates its own data and cleans
it up.

| Suite | Covers | Checks |
|---|---|---|
| `admin.test.js` | approval flow, catalog CRUD, user status, audited cancellation | 20 |
| `technician.test.js` | profile, max-3 categories, offerings, schedule, job progression, technician cancellation, expiry | 26 |
| `bookings.test.js` | create, 409 double-booking, snapshots, cancel rules, reviews, lazy expiry, contact privacy | 35 |
| `auth.test.js` | registration, bcrypt hash, session cookie, logout revocation, lockout | 13 |
| `catalog.test.js` | ranked fuzzy search: exact, alias, keyword, phonetic, typo, injection | 18 |
| **Total** | | **112** |

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL is not running: `sudo service postgresql start` |
| `28P01` password authentication failed | update `DB_PASSWORD` in `.env` or reset it: `sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'new';"` |
| `database "hireatech" does not exist` | run `npm run db:setup` |
| `EADDRINUSE :4000` | change `PORT` in `.env` or stop the other process |
| Seed fails with duplicate key | run `npm run db:reset` (drops and recreates tables) |
| `/api/health` returns 503 | API is up but the DB connection failed; check `.env` and that PostgreSQL is running |

---

## Out of scope

Online payments, platform commission, in-app chat, GPS/maps/live tracking,
multi-city expansion, job bidding, native mobile app, semantic (embedding)
search, production monitoring/scaling.

The React frontend is handled separately and is not part of this repository.

---

## Handoff notes

- `node_modules/` is installed; `npm install` is only needed on a fresh machine.
- `.env` is local and gitignored; copy `.env.example` and fill it in elsewhere.
- PostgreSQL 16 is enabled at boot on this machine (`systemctl enable postgresql`).
- Run `npm run test:api` after any change to confirm the core flows still pass.
- The folder is not a git repository yet; run `git init` if version control is
  wanted (`.gitignore` is already in place).

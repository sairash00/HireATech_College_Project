# HireATech — Backend (College Prototype)

Express 5 + PostgreSQL backend for the HireATech home-services marketplace
(Birtamod, Jhapa). Scope source:
[`HireATech_College_Project_Scope.md`](../HireATech_College_Project_Scope.md).

> **Status: backend complete for the delivered feature set.**
> 52 endpoints across 6 modules, 15 tables, **144/144 integration checks passing**.
> Implemented: session-cookie auth, registration email verification and
> password reset through **EmailJS**, role guards, rate limiting, account
> lockout, ranked fuzzy + phonetic search, cancellation audit (`cancelled_by`),
> SQL-level contact privacy, booking guardrails and expiry.
>
> College prototype only: no payments, no chat, no maps, no native app.
> The React frontend lives in [`../frontend/`](../frontend/) in this repository
> (added 2026-12-02).

**Jump to:** [What is implemented](#what-is-implemented) ·
[What is not implemented](#what-is-not-implemented--future-improvements) ·
[EmailJS setup](#emailjs-setup-registration-codes) ·
[API](#api-overview) · [Tests](#tests)

---

## What is implemented

| Area | Delivered |
|---|---|
| Auth | customer/technician signup, **6-digit email verification (EmailJS)**, login, **forgot/reset password via OTP**, server-side session cookie, `me`, edit own account, logout revocation, lockout + rate limiting |
| Email verification | opaque `challenge_id`, bcrypt-hashed code, 10-minute expiry, 5 attempts, single use, resend with 60 s cooldown and old-code invalidation, generic resend response (no account enumeration) |
| Password reset | OTP code by email, **uniform responses (OWASP — no account enumeration)**, resets the hash, clears the lockout, **deletes every session** so all devices are logged out |
| Roles | `customer`, `technician`, `admin` guards on every protected route |
| Admin | user status management, technician approve/reject/suspend, category CRUD, service CRUD, booking oversight, audited cancellation, dashboard stats |
| Catalog | areas, categories, services, ranked fuzzy search (exact → alias → keyword → phonetic → typo), category/service/area/price filters, pagination, public technician profile |
| Technician | profile + visit charge, up to 3 categories, offerings/prices, weekly schedule, incoming requests, accept/reject, start/complete, cancel an accepted job, stats |
| Customer | booking creation, own booking list/detail, cancel rules, review completed bookings |
| Privacy | phone + landmark returned only once a booking is `accepted`/`in_progress`/`completed` — enforced **in the SQL query** |
| Reviews | one per completed booking, 1–5 rating, public list with average |
| Notifications | *not implemented* — see [future improvements](#what-is-not-implemented--future-improvements) |
| Database | 15 tables, constraints, indexes, updated-at triggers, a ratings view, audit history, seed data, `pg_trgm` + `fuzzystrmatch` |
| Booking safety | DB-enforced double-booking prevention, price snapshots, configurable expiry + cron sweep + lazy expiry, status history |
| Email | **EmailJS REST API** (`service_id` / `template_id` / public key / private key); no Nodemailer, no SMTP — used for registration verification **and password reset** |

---

## What is not implemented / future improvements

These are real gaps against [`TECHNICAL.md`](./TECHNICAL.md). None of them block
the delivered flows, but they are the honest "what's left" list.

| # | Improvement | Reference | Current state |
|---|---|---|---|
| 1 | **Two-step OTP login** (password step → emailed code → session) | §4, §5 | Login is still email + password. The `otp_codes` table, hashing helpers and EmailJS sender now exist, so only the two challenge endpoints are missing. |
| 2 | ~~**Password reset**~~ | §5 | ✅ **Delivered 2026-12-02** — `POST /auth/forgot-password` + `POST /auth/reset-password`, uniform (non-enumerable) responses. See Section 22 of the handoff. |
| 3 | **Notifications table + `GET /api/notifications` + polling bell** | §3, §6, §9 | No `notifications` table; booking changes do not produce in-app notifications yet. |
| 4 | **Visit-only bookings** (`booking_type = 'visit'`, no service attached) | §6 | Every booking currently needs a `technician_service_id`. |
| 5 | **Technician days off** (`technician_days_off`) + auto-cancel on that date | §3, §6 | No table; booking creation cannot check days off. |
| 6 | **Auto-cancel on suspension** (technician/customer) with `cancelled_by = 'system'` | §6 | Suspension immediately blocks login, but open bookings stay alive. |
| 7 | **DB triggers for row-count and cross-table rules** (max 3 categories, max 5 services per category, service offered by the booking's technician, review/status guards) | §7 | Max 3 categories and "service in a selected category" are backend checks only; **max 5 services per category is not enforced at all**; the other rules are application-level. |
| 8 | **Customer slot unique index** `(customer_id, booking_date, slot)` | §6, §10 | Only the technician-side index exists. |
| 9 | **Include `completed` in the active-slot index** | §6 | Index covers `pending, accepted, in_progress` only. |
| 10 | **Numbered migration files** (`001_…` … `00N_…`) | §2 | A single drop-and-recreate `database/schema.sql` + `seed.sql`. |
| 11 | **24-hour session lifetime** | §4 | Default is 168 h (`SESSION_TTL_HOURS`); it is a config change, not code. |
| 12 | **Centralised constants / split `admin.service.js`** | — | Currency strings and limits are repeated; `admin.service.js` is the largest module. |
| 13 | **Frontend (React)** | §1 | ✅ **Started 2026-12-02** — the React + TypeScript + Vite + Tailwind app lives in [`../frontend/`](../frontend/). Built module by module, starting with auth. |
| 14 | Payments, commission, in-app chat, GPS/maps, multi-city, bidding, native app | Scope doc | Explicitly out of scope for the college prototype. |
| 15 | **Password change endpoint** for a logged-in user (as opposed to reset) | §4 | A reset invalidates all sessions; there is no `PATCH /auth/password` to change the password while signed in. |
| 16 | **Folder/layout alignment** (`routes/`, `controllers/`, `queries/`, `db/*.sql`) | §2 | Uses feature modules (`src/modules/<name>`) and `database/*.sql`; functionally equivalent. |

`otp_codes.purpose` already accepts `login` and `password_reset`, so items 1
and 2 can reuse the same table, hashing helpers and EmailJS sender.

---

## Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 20+ (tested on 24) |
| Framework | Express 5 |
| Database | PostgreSQL 16 (local; SSL switch for remote) |
| DB access | `pg` with **parameterized raw SQL** — no ORM |
| Auth | server-side sessions + httpOnly cookie, SHA-256 token hashes, bcrypt passwords |
| Email | **EmailJS REST API** called with `fetch` (no SDK, no Nodemailer) |
| Validation | `express-validator` |
| Security | helmet, role guards, CORS with credentials, login/register/OTP rate limits, account lockout |
| Background work | `node-cron` booking expiry sweep + session cleanup |

---

## Quick start

**Prerequisites:** Node.js 20+, PostgreSQL 16 running locally, and an EmailJS
account (free tier is enough) for registration codes.

```bash
# 0. Move into the backend package (the API lives in backend/)
cd backend

# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env: DB_PASSWORD + the four EMAILJS_* values

# 3. Create database, tables and seed data (one command)
npm run db:setup

# 4. Run
npm run dev            # http://localhost:4000
```

Health check: `GET http://localhost:4000/api/health`

The React app runs separately from [`../frontend/`](../frontend/):

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (proxies /api -> :4000)
```

If PostgreSQL is installed but stopped:

```bash
sudo service postgresql start
```

### Demo accounts (from seed)

All three are pre-verified, so they log in directly.

| Role | Email | Password |
|---|---|---|
| Admin | admin@hireatech.local | Admin@123 |
| Technician | tech@hireatech.local | Tech@123 |
| Customer | customer@hireatech.local | Customer@123 |

Seed also includes 10 Birtamod areas, 6 categories, 31 predefined services,
95 search aliases, one approved technician with 5 offerings, a Mon–Sat schedule,
and landmarks for the demo technician/customer.

---

## EmailJS setup (registration codes)

Registration creates the account but the user cannot log in until a 6-digit
code proves ownership of the email. The code is sent with EmailJS.

### 1. Create the service and template

1. Sign up at <https://www.emailjs.com>.
2. **Email Services** → add a service (Gmail works on the free tier).
3. **Email Templates** → create a template containing:
   - `To Email`: `{{email}}` (dynamic recipient),
   - subject/body using `{{passcode}}` and optionally `{{app_name}}`,
     `{{expiry_minutes}}`.

   Example body:

   ```
   Your HireATech verification code is {{passcode}}.
   It expires in {{expiry_minutes}} minutes.
   ```

   Both `{{email}}` and `{{passcode}}` are sent by the backend. Extra aliases
   (`{{to_email}}`, `{{otp}}`, `{{code}}`, `{{user_email}}`) are also included,
   so an existing template usually needs no changes.
4. **Account → General** → copy the **Service ID**, **Template ID** and
   **Public Key**.
5. **Account → Security** → enable API access for server-side / non-browser
   applications, then copy the **Private Key**.

> Without the server-side API toggle, EmailJS answers
> `403 API access from server-side environments is disabled` and the backend
> reports `email_sent: false`. The code is then printed in the console when
> `PRINT_CODES_TO_CONSOLE=true` (development only).

### 2. Fill `.env`

```ini
EMAILJS_SERVICE_ID=service_xxxxxxx
EMAILJS_TEMPLATE_ID=template_xxxxxxx
EMAILJS_PUBLIC_KEY=xxxxxxxxxxxxxxxx
EMAILJS_PRIVATE_KEY=xxxxxxxxxxxxxxxx
OTP_EMAIL_TTL_MINUTES=10
OTP_MAX_ATTEMPTS=5
OTP_RESEND_COOLDOWN_SECONDS=60
PRINT_CODES_TO_CONSOLE=false
```

`.env` is gitignored. `.env.example` only contains placeholders.

### 3. Try it

```bash
curl -X POST http://localhost:4000/api/auth/register/customer \
  -H 'Content-Type: application/json' \
  -d '{"full_name":"Test User","email":"you@example.com","password":"Secret@123","area_id":1}'
```

The `201` response contains `data.verification.challenge_id` and
`data.verification.email_sent`. Submit the code:

```bash
curl -X POST http://localhost:4000/api/auth/verify-email \
  -H 'Content-Type: application/json' \
  -d '{"challenge_id":"<from the response>","code":"<from the email>"}'
```

Success sets the session cookie and returns the user — no separate login needed.

### 4. Tests

`npm run test:api` sets `OTP_TEST_CODE=246810` for the API process, so the
suites can complete verification without a mailbox. EmailJS is not called in
tests.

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
| `AUTH_OTP_LIMIT_MAX` | `30` | verify/resend requests per IP per 15 minutes |
| `AUTH_FORGOT_PASSWORD_LIMIT_MAX` | `10` | forgot-password requests per IP per hour |
| `AUTH_RESET_PASSWORD_LIMIT_MAX` | `20` | reset-password attempts per IP per 15 minutes |
| `EMAILJS_SERVICE_ID` | — | EmailJS service |
| `EMAILJS_TEMPLATE_ID` | — | EmailJS template |
| `EMAILJS_PUBLIC_KEY` | — | EmailJS public key (`user_id` in the API) |
| `EMAILJS_PRIVATE_KEY` | — | EmailJS private key (`accessToken`) |
| `EMAILJS_API_URL` | `https://api.emailjs.com/api/v1.0/email/send` | override for a mock/proxy |
| `OTP_EMAIL_TTL_MINUTES` | `10` | verification-code lifetime |
| `OTP_RESET_TTL_MINUTES` | `10` | password-reset-code lifetime |
| `OTP_MAX_ATTEMPTS` | `5` | wrong codes before the code dies |
| `OTP_RESEND_COOLDOWN_SECONDS` | `60` | minimum gap between verification resends |
| `OTP_RESET_COOLDOWN_SECONDS` | `60` | minimum gap between reset requests |
| `PRINT_CODES_TO_CONSOLE` | `false` | dev fallback: print codes when EmailJS is unavailable |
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
├── README.md                   # project root readme (backend + frontend)
├── HireATech_College_Project_Scope.md
│
├── context/                    # all project docs, kept together
│   ├── README.md               # this file (backend documentation)
│   ├── HANDOFF.md              # full project journal / handoff
│   ├── API.md                  # full endpoint contract
│   ├── ERD.md                  # Mermaid ER diagram + cardinalities
│   ├── DBMS_NOTES.md           # viva notes: normalization, transactions, locking
│   └── TECHNICAL.md            # original technical specification
│
├── backend/                    # Express 5 + PostgreSQL API
│   ├── package.json
│   ├── .env / .env.example
│   │
│   ├── database/
│   │   ├── create_database.sql
│   │   ├── schema.sql          # 15 tables, constraints, indexes, view
│   │   └── seed.sql            # areas, catalog, aliases, settings, demo users
│   │
│   ├── scripts/
│   │   └── setup-db.js         # npm run db:setup
│   │
│   ├── src/
│   │   ├── app.js              # Express wiring (helmet, cors, json, routes)
│   │   ├── server.js           # startup, cron, graceful shutdown
│   │   │
│   │   ├── config/
│   │   │   ├── env.js          # env parsing (DB, session, EmailJS, OTP, booking)
│   │   │   └── db.js           # pg Pool, query(), withTransaction()
│   │   │
│   │   ├── middleware/
│   │   │   ├── auth.js         # session cookie -> req.user (DB status re-check)
│   │   │   ├── authorize.js    # role guard
│   │   │   ├── rateLimit.js    # per-IP caps on login/register/OTP
│   │   │   ├── validate.js     # express-validator -> 422
│   │   │   ├── errorHandler.js # HttpError + PostgreSQL error mapping
│   │   │   └── notFound.js
│   │   │
│   │   ├── modules/
│   │   │   ├── auth/           # routes / controller / service / otp.service / validation
│   │   │   ├── catalog/        # areas, categories, services, technician search
│   │   │   ├── admin/          # users, approvals, catalog CRUD, bookings, stats
│   │   │   ├── technicians/    # profile, offering, schedule, requests
│   │   │   ├── bookings/       # customer bookings + expiry service
│   │   │   └── reviews/        # public review list
│   │   │
│   │   ├── jobs/
│   │   │   ├── bookingExpiry.job.js
│   │   │   └── sessionCleanup.job.js
│   │   │
│   │   ├── routes/
│   │   │   └── index.js        # mounts all modules under /api
│   │   │
│   │   └── utils/
│   │       ├── asyncHandler.js
│   │       ├── emailjs.js      # EmailJS REST sender + console fallback
│   │       ├── httpError.js
│   │       ├── otp.js          # code/challenge generation + bcrypt hashing
│   │       ├── session.js      # token generation/hash + cookie helpers
│   │       ├── pagination.js
│   │       └── password.js
│   │
│   └── tests/
│       ├── run.js              # starts API on :4100, runs all suites
│       ├── admin.test.js       # 20 checks
│       ├── technician.test.js  # 26 checks
│       ├── bookings.test.js    # 35 checks
│       ├── auth.test.js        # 45 checks (email verification + password reset)
│       └── catalog.test.js     # 18 checks
│
└── frontend/                   # React 19 + TypeScript + Vite + Tailwind CSS
    ├── package.json
    ├── vite.config.ts          # dev proxy /api -> http://localhost:4000
    └── src/
        ├── main.tsx
        ├── App.tsx             # router
        ├── lib/                # api client, formatters
        ├── components/         # shared UI kit + layout
        ├── features/           # one folder per module (auth, catalog, …)
        └── pages/              # route-level pages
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
| `/api/auth` | auth | public + session cookie | 10 |
| `/api/catalog` | catalog | public | 5 |
| `/api/admin` | admin | session + admin | 15 |
| `/api/technician` | technician | session + technician | 14 |
| `/api/bookings` | bookings | session + customer | 5 |
| `/api/reviews` | reviews | public | 1 |
| **Total** | | | **52** |

### Complete endpoint inventory

**Auth — `/api/auth` (10)**

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/register/customer` | public | create a customer, send verification code |
| POST | `/register/technician` | public | create a technician + pending profile, send code |
| POST | `/verify-email` | public (code) | confirm the code, set the session cookie |
| POST | `/resend-verification` | public | send a new code, generic response |
| POST | `/forgot-password` | public | request a reset code, always the same 200 |
| POST | `/reset-password` | public | submit the code + new password, uniform errors |
| POST | `/login` | public | password login for verified accounts |
| POST | `/logout` | session | delete the session row, clear cookie |
| GET | `/me` | session | own profile (including `email_verified_at`) |
| PATCH | `/me` | session | edit own name, phone, area, landmark |

**Catalog — `/api/catalog` (5, public)**

| Method | Path | Purpose |
|---|---|---|
| GET | `/areas` | active Birtamod localities |
| GET | `/categories` | active categories + service count |
| GET | `/categories/:categoryId/services` | services in one category |
| GET | `/technicians` | ranked search + filters + pagination |
| GET | `/technicians/:technicianId` | public technician profile |

**Customer bookings — `/api/bookings` (5, customer session)**

| Method | Path | Purpose |
|---|---|---|
| POST | `/` | create a booking (price snapshots, 409 on taken slot) |
| GET | `/` | own bookings, filter by status, paginated |
| GET | `/:bookingId` | own booking detail + status history |
| PATCH | `/:bookingId/cancel` | cancel pending/accepted |
| POST | `/:bookingId/review` | review a completed booking (once) |

**Technician — `/api/technician` (14, technician session)**

| Method | Path | Purpose |
|---|---|---|
| GET | `/profile` | own profile + approval status |
| PATCH | `/profile` | bio / visit charge |
| PUT | `/categories` | replace categories (max 3) |
| GET | `/services` | services available in chosen categories |
| POST | `/services` | add/update an offering + price |
| PATCH | `/services/:technicianServiceId` | edit offering price/active flag |
| DELETE | `/services/:technicianServiceId` | deactivate an offering |
| GET | `/schedule` | weekly day × slot grid |
| PUT | `/schedule` | replace the weekly grid |
| GET | `/bookings` | incoming jobs, filter by status |
| PATCH | `/bookings/:bookingId/respond` | accept / reject a pending request |
| PATCH | `/bookings/:bookingId/status` | start / complete a job |
| PATCH | `/bookings/:bookingId/cancel` | cancel an accepted job |
| GET | `/stats` | pending/active/completed counts + review count + average rating |

**Admin — `/api/admin` (15, admin session)**

| Method | Path | Purpose |
|---|---|---|
| GET | `/users` | list users, filter role/status/search |
| PATCH | `/users/:userId/status` | activate / suspend / deactivate (not self) |
| GET | `/technicians` | approval queue + technician list |
| PATCH | `/technicians/:technicianId/approval` | approve / reject / suspend |
| GET | `/categories` | all categories (incl. inactive) |
| POST | `/categories` | create category |
| PATCH | `/categories/:categoryId` | rename / deactivate |
| DELETE | `/categories/:categoryId` | soft-delete + deactivate its services |
| GET | `/services` | all services, filters |
| POST | `/services` | create service |
| PATCH | `/services/:serviceId` | edit / deactivate service |
| DELETE | `/services/:serviceId` | soft-delete service |
| GET | `/bookings` | every booking, filters + pagination |
| PATCH | `/bookings/:bookingId/cancel` | audited cancellation (reason required) |
| GET | `/stats` | users by role, bookings by status, technicians by approval, review count/average, completed jobs + completed value |

**Reviews and misc (3, public)**

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/reviews/technician/:technicianId` | public reviews + average rating |
| GET | `/` | service banner / links |
| GET | `/api/health` | API + database health |

### Request/response conventions

- Success: `{ "success": true, "data": { ... } }`; error:
  `{ "success": false, "error": { "message": "...", "details": [...] } }`.
- Lists are paginated: `?page=1&limit=20` (default 20, max 100) and return
  `{ items, page, limit, total }`.
- Auth is the `hat_session` httpOnly cookie; no `Authorization` header and no
  token in the body.
- `400` business rule, `401` missing/expired session, `403` wrong role or
  unverified/suspended account, `404` not found/not owned, `409` duplicate or
  slot taken, `422` validation, `429` rate limit/lockout, `503` DB down.
- `NUMERIC` columns (`price`, totals, rating averages) come back as strings,
  e.g. `"700.00"`; clients should parse them.
- Booking filters: `status`, `page`, `limit`. Search filters: `q`,
  `category_id`, `area_id`, `min_price`, `max_price`, `page`, `limit`.

Search example:

```
GET /api/catalog/technicians?q=tap&category_id=1&area_id=1&min_price=300&max_price=1000&page=1&limit=10
```

`q` is fuzzy: exact names, service aliases (`faucet fitting`), typos
(`tap fixtur`) and sound-alikes (`toilett`) all match, and the response says
how (`match_rank`, `matched_via`, `matched_service`).

---

## Auth and email verification

```
POST /auth/register/customer
        │  creates user (email_verified_at = NULL) + otp_codes row
        │  sends 6-digit code via EmailJS
        ▼
   { challenge_id, expires_at, email_sent }
        │
        │  user reads the inbox
        ▼
POST /auth/verify-email { challenge_id, code }
        │  code is single-use, expires in 10 min, dies after 5 wrong tries
        ▼
   200 + Set-Cookie: hat_session=...   (logged in, email_verified_at set)
```

Password recovery reuses the same code mechanism:

```
POST /auth/forgot-password { email }        → always the same 200 + message
POST /auth/reset-password { email, code, new_password }
                                             → same 400 for every failure
```

Details:

- The response **never** contains the code; only `challenge_id` (stored as
  SHA-256) and the masked delivery status.
- The code itself is bcrypt-hashed in `otp_codes.code_hash`.
- A wrong code increments `attempts` atomically; the 5th wrong try burns the code.
- Resending replaces the previous code (the hash is swapped and the attempt
  counter resets) while keeping the same `challenge_id`, so the client can
  still verify the code that was just emailed. The response stays generic, and
  resends are throttled to one per 60 s per account.
- `POST /auth/login` returns `403` until `email_verified_at` is set, even with
  the right password.
- Seeded demo accounts are pre-verified.

### Password reset (OWASP, no account enumeration)

```
POST /auth/forgot-password { email }
        │  always the SAME 200 + SAME message, whatever the address is
        │  (unknown / suspended / existing all look identical)
        ▼
   "If an account with that email exists, a password reset code has been sent."
        │
        │  code emailed only when the account exists (never revealed)
        ▼
POST /auth/reset-password { email, code, new_password }
        │  EVERY failure returns the SAME 400:
        │  "Invalid or expired reset code"
        ▼
   success → password re-hashed, lockout cleared, ALL sessions deleted
```

Why it is enumeration-proof:

| Defence | Where |
|---|---|
| Identical body + status for known and unknown addresses | `requestPasswordReset` always returns the same message |
| No `challenge_id` in the response | a challenge id would itself leak existence |
| No `otp_codes` row for unknown addresses | the table only holds codes for real users |
| Constant-ish response time | a dummy bcrypt compare runs when the account is unknown |
| Identical error for wrong code / unknown email / expired code | one `GENERIC_RESET_ERROR` string |
| Rate limits on both steps | `AUTH_FORGOT_PASSWORD_LIMIT_MAX`, `AUTH_RESET_PASSWORD_LIMIT_MAX` |
| Per-code attempt limit + 60 s resend cooldown | `otp_codes.attempts`, `OTP_RESET_COOLDOWN_SECONDS` |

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
  1. **Cron sweep** every 30 s (`backend/src/jobs/bookingExpiry.job.js`) — bulk update +
     audit rows.
  2. **Lazy check** (`expireIfDue`) on booking reads, so the API never returns a
     stale `pending`.
- Expiring removes the row from the partial unique index, releasing the slot.

### Price snapshots

`bookings` stores `service_price_snapshot`, `visit_charge_snapshot` and
`estimated_total`. Later price edits never change historical totals.

### Auth internals

- Passwords: bcrypt, cost 10.
- Login creates a row in `sessions`; the browser gets a random 256-bit token in
  an `httpOnly`, `SameSite=Lax` cookie (Secure in production). Only the token's
  SHA-256 hash is stored, so a database leak cannot be replayed.
- `authenticate` joins the session to the user on every request, so logout,
  expiry and suspended/deleted accounts take effect immediately.
- Logout deletes the session row and clears the cookie.
- After 5 failed passwords the account is locked for 15 minutes (`429`), and
  login/register/OTP endpoints are rate-limited per IP.

### Search

`pg_trgm` + `fuzzystrmatch` rank candidates inside one SQL query:

| Rank | Rule | Example |
|---|---|---|
| 1 | exact service name | `Leaking Tap Repair` |
| 2 | alias | `faucet fitting` |
| 3 | keyword / category | `plumbing` |
| 4 | phonetic (`soundex`, `dmetaphone`) | `toilett` |
| 5 | trigram similarity / typo | `tap fixtur` |

Only approved, active technicians are returned; each row includes the price,
visit charge and average rating.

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

**15 tables:** `areas`, `users`, `technician_profiles`, `categories`, `services`,
`service_aliases`, `technician_categories`, `technician_services`,
`technician_schedules`, `bookings`, `reviews`, `platform_settings`,
`booking_status_history`, `sessions`, `otp_codes`.

DBMS concepts demonstrated: primary/foreign keys, UNIQUE, NOT NULL, CHECK,
1:N and M:N relationships, junction tables, normalization, JOINs, GROUP BY
aggregates, transactions, indexes, CRUD, a view, updated-at triggers, and
PostgreSQL extensions (`pg_trgm`, `fuzzystrmatch`) for fuzzy + phonetic search.

Notable objects:

- `platform_settings` stores runtime values such as the booking response timeout.
- `v_technician_ratings` is a **view** with review count + average rating per
  technician (aggregates are computed, never stored on the profile).
- `booking_status_history` is the audit trail; `sessions` and `otp_codes`
  cascade-delete with their user.

Details: [`ERD.md`](./ERD.md) and [`DBMS_NOTES.md`](./DBMS_NOTES.md).

### Where each detail lives

| Question | Document |
|---|---|
| What is implemented / not implemented, setup, EmailJS, env vars, endpoints | this README |
| Exact request bodies, field rules, response shapes, error cases per endpoint | [`API.md`](./API.md) |
| Diagram, cardinalities, column-level constraints | [`ERD.md`](./ERD.md) |
| Normalization, transactions, locking, hashing, viva answers | [`DBMS_NOTES.md`](./DBMS_NOTES.md) |
| Chronological decisions, every delivery, test counts, remaining gaps | [`HANDOFF.md`](./HANDOFF.md) |
| Original requirements | [`TECHNICAL.md`](./TECHNICAL.md) |

---

## Tests

```bash
npm run test:api
```

Starts the API on port `4100`, runs five integration suites against the real
database, then shuts the server down. Each suite creates its own data and cleans
it up. The API is started with `OTP_TEST_CODE=246810`, so email verification is
exercised end to end without sending mail.

| Suite | Covers | Checks |
|---|---|---|
| `admin.test.js` | approval flow, catalog CRUD, user status, audited cancellation | 20 |
| `technician.test.js` | profile, max-3 categories, offerings, schedule, job progression, technician cancellation, expiry | 26 |
| `bookings.test.js` | create, 409 double-booking, snapshots, cancel rules, reviews, lazy expiry, contact privacy | 35 |
| `auth.test.js` | **email verification (challenge, hashed code, single use, expiry, attempt limit, resend)**, **password reset (uniform responses, password replaced, sessions killed, code single-use)**, registration, bcrypt hash, session cookie, logout revocation, lockout | 45 |
| `catalog.test.js` | ranked fuzzy search: exact, alias, keyword, phonetic, typo, injection | 18 |
| **Total** | | **144** |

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
| Registration returns `email_sent: false` | check `EMAILJS_*`; EmailJS must have **server-side API access enabled** (Account → Security). The 403 error text says so. |
| Code never arrives but `email_sent: true` | check the EmailJS template `To Email` is `{{email}}` and the service is active; check spam |
| `403 Email address is not verified` on login | complete `POST /auth/verify-email`; demo seed accounts are already verified |
| Tests fail with unknown OTP | run `npm run test:api` (it sets `OTP_TEST_CODE`); a direct `node tests/auth.test.js` needs the same env var on the server |

---

## Out of scope

Online payments, platform commission, in-app chat, GPS/maps/live tracking,
multi-city expansion, job bidding, native mobile app, semantic (embedding)
search, and production monitoring/scaling.

---

## Handoff notes

- `node_modules/` is installed; `npm install` is only needed on a fresh machine.
- `.env` is local and gitignored; copy `.env.example` and fill it in elsewhere.
- PostgreSQL 16 is enabled at boot on this machine (`systemctl enable postgresql`).
- Run `npm run test:api` after any change to confirm the core flows still pass.
- `context/HANDOFF.md` keeps the full chronological journal, including the three
  `TECHNICAL.md` feature deliveries and the email-verification section.

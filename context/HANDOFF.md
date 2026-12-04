# HireATech Backend — Complete Handoff & Project Journal

> **Read this first in a new chat.** It contains the full history, decisions,
> requirements, implementation details, every test executed, and the current
> state. Secrets are deliberately excluded — they live in `.env`.
>
> Session date: 2026-11-28 · Location:
> `/home/sairash00/Desktop/HireATech_College_Project`

---

## 1. TL;DR — where we are

| Item | State |
|---|---|
| Backend scope | **Complete** for the delivered feature set (no frontend in this repo) |
| Endpoints | **52** across 6 modules + health/root |
| Auth | **Server-side sessions + httpOnly cookie** (switched from JWT on 2026-11-30) |
| Email verification | **6-digit code at registration via EmailJS**, added 2026-12-01 |
| Password reset | **OTP recovery via EmailJS with uniform (OWASP) responses**, added 2026-12-02 |
| Search | **Fuzzy + phonetic** (`pg_trgm` + `fuzzystrmatch`), added 2026-11-30 |
| Cancellation audit | **`bookings.cancelled_by`** (`customer`/`technician`/`admin`/`system`), added 2026-11-30 |
| Contact privacy | **phone + landmark gated in SQL** until a booking is accepted, 2026-11-30 |
| Integration tests | **144/144 passing** (`npm run test:api`) |
| Final smoke check | **51/51 passing** (routes, auth, tokens, guards, headers, DB objects) |
| Database | PostgreSQL 16, database `hireatech`, **15 tables**, schema + seed applied |
| PostgreSQL service | Running and **enabled at boot** |
| Docs | README, API, ERD, DBMS notes, this handoff — all grouped in `context/` |
| Git | Folder **is a git repository** (first commit `e617b02`) |
| Frontend | **React app in this repo** — `frontend/` (React 19 + TS + Vite + Tailwind), started 2026-12-02 |
| Known blockers | None |

Demo accounts are in section 11.

---

## 2. What the user asked for (chronological)

These were the actual requests, in order. Future sessions should respect them.

1. **"Analyze the md file… we will start a new backend project… read the md for all the scope."**
   → Read `HireATech_College_Project_Scope.md` and produce a full scope analysis
   (roles, 12 tables, booking state machine, double-booking, timeout, modules).

2. **Database: use PostgreSQL, not MySQL.**
   - "leave whatever is written there… we use postgres"
   - "we have it locally and leave room for remote postgres server"
   → Do not edit the original scope doc to say Postgres; implement in Postgres.
   - `.env` must support a remote Postgres (`DB_SSL` switch).

3. **Auth: JWT for now.**
   - "lets go with jwt for now we will discuss if we will need some upgrade"
   → Stateless bearer tokens; logout is client-side.

4. **Timeout: defer the 2-minute rule, use 2 hours for now.**
   - "hard code a specific time like 2hr if not responded within it then just
     remove the request… we will use… lazy check on access + cron sweep"
   → Configurable `BOOKING_RESPONSE_TIMEOUT_MINUTES=120`, enforced by both a
     cron sweep and a lazy check. The 2-minute scope value is a one-line change.

5. **Scaffold the entire backend structure first.**
   - "make the structure now we using express js and postgres sql… make the
     structure all of it"
   → Feature-module structure, config, middleware, utils, jobs, SQL, seed.

6. **Full autonomy, section by section.**
   - "you have full access do what shall come next… break it into sections and
     complete each section at a time and what features are complete for now
     first tell me that"
   → Work in sections (Admin → Technician → Bookings/Reviews), report after each.

7. **No frontend.**
   - "we are not making the frontend just the backend… backend is in hand of
     another member"
   → Do not scaffold React. Documentation and handoff matter more.

8. **Show the full folder structure.**
   → Done; one empty leftover folder (`src/modules/users`) was removed.

9. **Update all README/docs.**
   → `context/README.md` rewritten; `context/API.md` expanded; stale `501`/scaffolded
     references removed; links verified.

10. **Rate the backend out of 100 (20 per topic).**
    → Scores and critique are in section 9.

11. **Record everything in this handoff file.**
    → This document.

12. **Review `context/TECHNICAL.md` and implement the main security items.**
    - "just the main main things like those hashing and main things security,
      database conventions lets use that session and cookie one rate limiting
      role checks lets leave email for now"
    → Switched JWT to DB-backed sessions with an httpOnly cookie, hashed session
      tokens, login lockout + per-IP rate limiting; kept role guards and DB
      conventions. Email/OTP/notifications left out deliberately.

13. **Implement the remaining `TECHNICAL.md` features — one section at a time.**
    - "deliver one feature per section… update the context docs after each
      section and test the affected endpoints"
    → Section 1 (search) delivered on 2026-11-30 — see Section 17. Section 2
      (`cancelled_by`) delivered on 2026-11-30 — see Section 18. Section 3
      (phone/landmark privacy gating) delivered on 2026-11-30 — see Section 19.

14. **Add OTP registration authentication with EmailJS (not Nodemailer).**
    - "add the nodemailer otp registration authentication use emailjs as the
      emailing agent not nodemailer… ask me when you need [the keys]"
    → Email-verification flow delivered on 2026-12-01 — see Section 21.
      Two-step OTP login and password reset remain future work.

15. **Implement password reset with OTP + OWASP account-enumeration prevention.**
    - "implement password reset thing with otp authentication and implement it
      with account enumeration prevention using the generic response/uniform
      response thats recommended by owasp"
    → Delivered on 2026-12-02 — see Section 22. Two-step OTP *login* remains
      future work.

---

## 3. Decisions and deviations from the original scope

| # | Scope said | We did | Reason |
|---|---|---|---|
| 1 | MySQL/MariaDB | **PostgreSQL 16** | User decision; supports partial indexes |
| 2 | Session **or** JWT | **Sessions + httpOnly cookie** (was JWT until 2026-11-30) | User decision after TECHNICAL.md review |
| 3 | 2-minute technician timeout | **120 minutes**, configurable | User decision for demos |
| 4 | Choose timeout mechanism | **Cron sweep + lazy check** | Reliability + fresh reads |
| 5 | Delete categories/services | **Soft delete** (`is_active=false`) | Preserve booking history |
| 6 | Prevent double booking | **Partial unique index** | DB-safe, race-proof |
| 7 | Max 3 categories (backend and/or trigger) | **Backend logic** | Allowed by scope |
| 8 | Admin suspend technician (optional) | **Implemented** | Time allowed |
| 9 | Online payments | **Not implemented** | Out of scope |
| 10 | Notifications | **Not implemented** | Out of scope |
| 11 | React frontend | **Not built** | User: another member |

Other implementation choices not dictated by the scope:

- **CommonJS**, not ESM — simpler for a college codebase, no import-extension
  issues.
- **`express-validator`** for request validation.
- **`bcryptjs`** (pure JS) instead of native `bcrypt`.
- **`node-cron`** for the expiry sweep.
- **`helmet`, `cors`, `morgan`** for baseline HTTP hygiene.
- Numeric DB columns are returned as strings by `pg` (e.g. `"700.00"`) — kept
  as-is for fidelity; clients should parse.

---

## 4. How the work was done (process)

### Phase 0 — Analysis
- Read the 327-line scope.
- Mapped: 3 roles, 12 tables, 7-state booking machine, 6 backend modules,
  DBMS concepts, definition of done.
- Asked 4 blocking questions (DB, auth, timeout, whether to scaffold now).

### Phase 1 — Scaffold
- Created the folder layout:
  `src/{config,middleware,modules,jobs,utils,routes}`, `database/`, `context/`,
  `tests/`, `scripts/`.
- Wrote `package.json`; installed:
  `express@5`, `pg`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`, `helmet`,
  `morgan`, `express-validator`, `node-cron`.
- Wrote env/db config, utils, middleware, app, server, route mounts.
- Wrote the full PostgreSQL schema and seed.
- Wrote a Node-based `scripts/setup-db.js` so setup does not depend on `psql`
  auth quirks.

### Phase 2 — Database bring-up
- PostgreSQL 16 was installed but the service was stopped and `sudo` required a
  password. The user supplied it; the service was started and enabled at boot.
- Set the `postgres` role password to match `.env`.
- `npm run db:setup` created `hireatech`, applied schema, applied seed.

### Phase 3 — Verification of the foundation
- `GET /` and `GET /api/health` → healthy.
- Seeded technician returned by search.
- Admin login + `/auth/me` worked.
- Role guard: customer hitting `/api/admin/users` → `403`.
- Validation: bad registration → structured `422`.
- **DB-level checks:** second insert for the same slot → SQLSTATE `23505`;
  expired pending booking → swept to `expired`.

### Phase 4 — Section A: Admin
Built users, technician approval, category/service CRUD, booking oversight,
stats. Wrote and ran 18 integration checks.
**Bug found:** PostgreSQL `42P08` (`$2` used as both `varchar` and `text`) in
technician approval. Fixed with explicit casts.

### Phase 5 — Section B: Technician
Built profile, max-3 categories, offerings/prices, weekly schedule, booking
requests, accept/reject, start/complete, stats. 22 checks.
**Gap found:** a suspended technician could still accept pending requests.
Fixed by checking `approval_status = 'approved'` inside the respond transaction.

### Phase 6 — Section C: Bookings + Reviews
Built transactional booking creation (snapshots, schedule check, expiry),
customer list/detail/cancel, review creation, public review list. 23 checks.
Also verified snapshot immutability, slot release after cancellation, lazy expiry.

### Phase 7 — Test permanence
Moved the three ad-hoc scripts into `tests/`, made `API_BASE` configurable, and
added `tests/run.js`, which starts the API on port 4100 and runs all suites.
Added `npm run test:api`.

### Phase 8 — Documentation
- Rewrote `context/README.md` to final state.
- Expanded `context/API.md` with every request body, rule and error code.
- Added `context/ERD.md` (Mermaid).
- Updated `context/DBMS_NOTES.md`.
- Removed the unused `notImplemented` helper and the empty `src/modules/users`.

### Phase 9 — Final audit
- Confirmed no stubs/`501` remain.
- Re-ran the full suite: **63/63**.
- Verified the DB is back to seed state.
- Enabled PostgreSQL at boot.

---

## 5. What was built (inventory)

### 5.1 Modules and endpoints (48 total)

| Mount | Module | Auth | Count | Key capabilities |
|---|---|---|---|---|
| `/api` | health/root | public | 2 | health with DB check |
| `/api/auth` | auth | public + session cookie | 6 | register customer/technician, login, logout, me, edit me |
| `/api/catalog` | catalog | public | 5 | areas, categories, services, technician search/detail |
| `/api/admin` | admin | admin | 15 | users, approvals, category/service CRUD, bookings, stats |
| `/api/technician` | technicians | technician | 14 | profile, categories, offerings, schedule, requests, cancel, stats |
| `/api/bookings` | bookings | customer | 5 | create, list, detail, cancel, review |
| `/api/reviews` | reviews | public | 1 | paginated reviews + average |

### 5.2 Source files

```
src/
  app.js, server.js
  config/       env.js, db.js
  middleware/   auth.js, authorize.js, rateLimit.js, validate.js, errorHandler.js, notFound.js
  modules/
    auth/       routes, controller, service, validation
    catalog/    routes, controller, service
    admin/      routes, controller, service, validation
    technicians/routes, controller, service, validation
    bookings/   routes, controller, service, validation, booking.expiry.service
    reviews/    routes, controller, service
  jobs/         bookingExpiry.job.js, sessionCleanup.job.js
  routes/       index.js
  utils/        asyncHandler.js, httpError.js, session.js, pagination.js, password.js
```

### 5.3 Data layer

```
database/
  create_database.sql
  schema.sql     # 15 tables, constraints, indexes, view, trigger
  seed.sql       # 10 areas, 6 categories, 31 services, 95 service aliases,
                 # 3 users, 5 offerings, 18 schedule rows
scripts/
  setup-db.js    # npm run db:setup
```

### 5.4 Documentation

```
README.md               # short pointer to context/
context/
  README.md             # main project README
  HANDOFF.md            # this file
  API.md                # endpoint contract
  ERD.md                # ER diagram
  DBMS_NOTES.md         # viva notes
```

### 5.5 Architecture / conventions

- Feature-based modules, each with `routes → controller → service → SQL`.
- Controllers are thin; services own business rules and SQL.
- Validation lives beside the module; `validate` middleware converts errors to 422.
- All SQL is **parameterized**; no string concatenation of user input.
- Multi-table writes use `withTransaction()`.
- Auth middleware joins the session to the user row, so logout/expiry/suspension take effect immediately.
- Ownership checks are in services, role checks in route mounts.
- Soft deletes for catalog rows referenced by history.
- Errors are normalized by `errorHandler` (maps PG `23505/23503/23514/23502`).

---

## 6. Database design summary

15 tables: `areas`, `users`, `technician_profiles`, `categories`, `services`,
`service_aliases`, `technician_categories`, `technician_services`,
`technician_schedules`, `bookings`, `reviews`, `platform_settings`,
`booking_status_history`, `sessions`, `otp_codes`.

Key points:

- `users` holds all roles; `technician_profiles` is a 1:1 extension.
- `technician_categories` and `technician_services` are M:N junctions; the latter
  carries `price`.
- `bookings` stores `service_price_snapshot`, `visit_charge_snapshot`,
  `estimated_total`, `expires_at`, and lifecycle timestamps.
- `bookings.cancelled_by` records who closed the booking
  (`customer`/`technician`/`admin`/`system`), enforced against the status by a
  `CHECK` constraint.
- **Partial unique index** is the concurrency guard:
  ```sql
  CREATE UNIQUE INDEX uq_bookings_active_slot
    ON bookings (technician_id, booking_date, slot)
    WHERE status IN ('pending', 'accepted', 'in_progress');
  ```
- `reviews.booking_id` is UNIQUE (one review per booking).
- `booking_status_history` is the audit trail.
- `platform_settings` stores the timeout in minutes.
- `v_technician_ratings` view aggregates rating per technician.
- `set_updated_at()` trigger keeps `updated_at` accurate.
- `service_aliases` maps customer wording to service names; searched with the
  same fuzzy/phonetic rules (GIN trigram index).

State machine:

```
pending ──accept──> accepted ──start──> in_progress ──complete──> completed
   │                    │
   ├─reject──> rejected  └─cancel──> cancelled
   ├─cancel──> cancelled
   └─timeout─> expired
```

---

## 7. Complete test inventory

### 7.1 Foundation checks (manual, before sections)

| Check | Result |
|---|---|
| `GET /api/health` with DB | `200` connected |
| `GET /api/health` without DB | `503` (verified earlier) |
| Seeded technician in search | PASS |
| Admin login + `/auth/me` | PASS |
| Customer hitting admin route | `403` PASS |
| Invalid registration payload | `422` with field details PASS |
| Duplicate slot insert (direct SQL) | SQLSTATE `23505` PASS |
| Expiry sweep on past `expires_at` | status `expired` PASS |

### 7.2 `tests/admin.test.js` — 20/20 PASS

1. admin login
2. admin stats
3. technician register
4. pending technician in approval queue
5. pending technician hidden from public search
6. approve technician
7. approved technician visible in public search
8. create category
9. create service
10. update service
11. soft-delete category
12. deactivated category hidden from public catalog
13. list users by role
14. admin cannot suspend self
15. cancel requires reason
16. admin cancels booking
17. admin cancellation records cancelled_by = admin
18. admin cancelled_by stored in the database
19. cancellation audited in history
20. cannot cancel twice

### 7.3 `tests/technician.test.js` — 26/26 PASS

1. technician login
2. get own profile
3. update bio + visit charge
4. select 3 categories
5. reject 4 categories
6. reject unknown category
7. add offered service
8. add service within selected category
9. update offered price
10. deactivate offering
11. replace weekly schedule
12. reject invalid slot
13. reject duplicate schedule entry
14. list incoming requests
15. accept request
16. cannot answer twice
17. start job
18. complete job
19. status history recorded
20. technician stats
21. expired request cannot be accepted
22. expired request marked expired
23. expired request records cancelled_by = system
24. technician cancels an accepted booking
25. technician cancelled_by stored in the database
26. technician cannot cancel a pending booking

### 7.4 `tests/bookings.test.js` — 35/35 PASS

1. seed offering available
2. technician blocked from customer bookings
3. create booking
4. estimate = service + visit
5. new booking is pending
6. pending booking hides the technician phone
7. pending booking hides the technician landmark
8. pending booking hides the customer phone from the technician
9. pending booking hides the customer landmark from the technician
10. double booking rejected with 409
11. price snapshot unchanged after price edit
12. unavailable slot rejected
13. past date rejected
14. unknown offering rejected
15. list own bookings
16. booking detail includes history
17. cancel pending booking
18. customer cancellation records cancelled_by = customer
19. cancelled_by is stored in the database
20. cannot cancel twice
21. cancelled booking frees the slot
22. a live booking has no cancelled_by
23. cannot review a pending booking
24. accepted booking reveals the technician phone
25. accepted booking reveals the technician landmark
26. accepted booking reveals the customer phone to the technician
27. accepted booking reveals the customer landmark to the technician
28. job completed
29. review completed booking
30. one review per booking
31. rating must be 1-5
32. public reviews list with average
33. completed booking cannot be cancelled
34. lazy expiry on booking detail
35. timeout records cancelled_by = system

### 7.5 `tests/auth.test.js` — 13/13 PASS
1. register customer
2. password stored as bcrypt hash
3. login succeeds
4. no raw token in response body
5. cookie is httpOnly + SameSite=Lax
6. session token stored hashed
7. session cookie authenticates `/auth/me`
8. request without cookie is rejected
9. role guard blocks customer from admin route
10. expired session rejected and removed
11. logout revokes the session
12. failed logins recorded and account locked
13. correct password rejected while locked

### 7.6 `tests/catalog.test.js` — 18/18 PASS

1. browse lists approved technicians
2. browse items have no match metadata
3. exact service name matches (rank 1)
4. exact match is case-insensitive
5. alias search finds the technician (rank 2)
6. alias search reports the canonical service
7. category keyword matches (rank 3)
8. phonetic match finds the technician (rank 4)
9. typo match finds the technician (rank 5)
10. unknown term returns no technicians
11. alias of an unoffered service does not match
12. sql injection string does nothing
13. second technician registered
14. pending technician is hidden from search
15. exact match is ranked above alias match
16. alias match is still returned behind the exact match
17. filters combine with the search term
18. service filter combines with the search term

### 7.7 How tests run

```bash
npm run test:api
```

- `tests/run.js` spawns `src/server.js` on port **4100** (separate from dev 4000)
  with `NODE_ENV=test`, so the per-IP limiter does not trip during repeated runs.
- Sets `BOOKING_EXPIRY_CRON` far in the future to avoid interference.
- Passes `API_BASE` to each suite.
- Suites log in once and reuse the returned `Set-Cookie` value as their auth header.
- Suites create their own rows and clean them up; the seeded technician (id 2)
  and customer (id 3) are reused and restored.
- Final line: `ALL TESTS PASSED` (**112/112**).

### 7.8 Final end-to-end smoke — 51/51 PASS

> Run against the JWT build before the 2026-11-30 session upgrade. The
> token-specific checks below are now covered by `tests/auth.test.js` (cookie
> login, `/auth/me`, logout revocation, guards).

Run manually against `npm start` on port 4000, in addition to the suites.

**Infrastructure / DB (7)**
1. health 200 + database connected
2. root API banner
3. direct `SELECT 1`
4. exactly 14 base tables (12 at the time of that run; `sessions` added later,
   `service_aliases` added on 2026-11-30)
5. `v_technician_ratings` view exists
6. `uq_bookings_active_slot` partial index exists
7. `trg_bookings_updated_at` trigger exists

**Public routes (7)**
8. `GET /catalog/areas`
9. `GET /catalog/categories`
10. `GET /catalog/categories/1/services`
11. `GET /catalog/technicians`
12. `GET /catalog/technicians/2`
13. `GET /reviews/technician/2`
14. unknown route → 404

**Auth and tokens (12)**
15. login admin
16. login technician
17. login customer
18. JWT has 3 parts
19. JWT verifies with the server secret
20. wrong password → 401
21. invalid email → 422
22. duplicate email registration → 409
23. protected route without token → 401
24. tampered token → 401
25. expired token → 401
26. `/auth/me` returns the correct role for all three

**Role guards (7)**
27. admin → technician area → 403
28. admin → customer area → 403
29. technician → admin area → 403
30. technician → customer area → 403
31. customer → admin area → 403
32. customer → technician area → 403
33. customer → admin stats → 403

**Authorized route access (12)**
34–39. admin: users, technicians, categories, services, bookings, stats
40–44. technician: profile, services, schedule, bookings, stats
45. customer: bookings

**Validation (3)**
46. booking body → 422
47. approval status → 422
48. user status → 422

**Headers (2)**
49. CORS allow-origin matches configured origin
50. helmet `X-Content-Type-Options: nosniff`

**Expiry engine (1)**
51. pending booking past `expires_at` swept to `expired`

After the run: no `500`s in the server log, and the DB returned to
`users=3, bookings=0, reviews=0`.

---

## 8. Bugs found and fixed (do not reintroduce)

| Bug | Symptom | Fix |
|---|---|---|
| PG parameter type conflict | `42P08 inconsistent types deduced for parameter $2` on approval | Explicit `$2::varchar` in both places |
| Suspended technician could accept | Existing pending request still answerable | Check `approval_status = 'approved'` in the respond transaction |
| Test cleanup FK failure | `services_category_id_fkey` on deleting a category | Delete services before the category in cleanup |
| Wrong audit table usage | Technician decision written into `booking_status_history` | Removed; that table is booking-only |
| Stale server after edits | Tests hit old code | Restart the API process after code changes (`node --watch` in dev) |

---

## 9. Ratings given (20 per topic)

| Topic | Score | Why |
|---|---|---|
| Modules | 16/20 | Clean boundaries; `admin.service.js` too large; some duplicated SQL |
| Database | 17/20 | Strong constraints + partial index; no migrations, seed not idempotent |
| Utilities | 15/20 | Correct but thin: no logger, response helper, date helper |
| Middlewares | 16/20 | Auth/roles/validation/errors solid; no rate limiting or request IDs |
| Written code | 16/20 | Consistent, parameterized, readable; magic strings and repetition |
| **Total** | **80/100** | College-grade: ~88–90. Production-grade: ~75–80 |

Improvements that would push toward 90:

1. Split `admin.service.js`; extract shared technician-detail SQL.
2. Add `src/constants/` for roles, statuses, slots, days.
3. Add numbered migrations and idempotent seeding.
4. Add rate limiting, request IDs, structured logging.
5. Add `totalPages` to pagination; normalize numerics.
6. Add unit tests for pure helpers alongside integration tests.

---

## 10. Current database state (verified after tests)

```
users                 3
bookings              0
reviews               0
otp_codes             0
categories            6
services             31
service_aliases      95
technician_services   5
technician_schedules 18
```

The test suites cleaned up after themselves; the database is in seed state.
`pg_tables` reports **15** application tables (the 14 previous ones plus
`otp_codes`).

---

## 11. Demo accounts and commands

| Role | Email | Password |
|---|---|---|
| Admin | admin@hireatech.local | Admin@123 |
| Technician | tech@hireatech.local | Tech@123 |
| Customer | customer@hireatech.local | Customer@123 |

```bash
cd backend
npm install        # fresh machine only
npm run db:setup   # DESTRUCTIVE: drops/recreates tables, applies seed
npm run dev        # API on :4000
npm run test:api   # suites on :4100
```

Health: `GET http://localhost:4000/api/health`

Frontend (separate package, same repo):

```bash
cd frontend
npm install
npm run dev        # React app on :5173, proxies /api -> :4000
```

`.env` keys: `PORT`, `CORS_ORIGIN`, `DB_*`, `DB_SSL`, `SESSION_COOKIE_NAME`,
`SESSION_TTL_HOURS`, `COOKIE_SECURE`, `AUTH_MAX_FAILED_LOGINS`,
`AUTH_LOCKOUT_MINUTES`, `AUTH_RATE_LIMIT_MAX`, `AUTH_REGISTER_LIMIT_MAX`,
`AUTH_OTP_LIMIT_MAX`, `AUTH_FORGOT_PASSWORD_LIMIT_MAX`,
`AUTH_RESET_PASSWORD_LIMIT_MAX`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`,
`EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, `EMAILJS_API_URL`,
`OTP_EMAIL_TTL_MINUTES`, `OTP_RESET_TTL_MINUTES`, `OTP_MAX_ATTEMPTS`,
`OTP_RESEND_COOLDOWN_SECONDS`, `OTP_RESET_COOLDOWN_SECONDS`,
`PRINT_CODES_TO_CONSOLE`, `BOOKING_RESPONSE_TIMEOUT_MINUTES`,
`BOOKING_EXPIRY_CRON`.
Secrets are **not** recorded here.

Demo accounts are seeded with `email_verified_at = now()`, so they log in
without a code.

---

## 12. Known limitations / next steps

- No migration tool — `schema.sql` is drop-and-recreate.
- `seed.sql` is not idempotent; use `npm run db:reset`.
- Slots are date + label with no timezone conversion; fine for one city.
- Numeric columns come back as strings from `pg`.
- Tests are integration-only and depend on seed ids 2 and 3.
- `admin.service.js` is large; constants are repeated.
- EmailJS must have **server-side/hybrid API access** enabled. If it does not,
  registration still succeeds but returns `email_sent: false`; the code is only
  printed when `PRINT_CODES_TO_CONSOLE=true` (development).
- `npm run test:api` pins `OTP_TEST_CODE=246810`; running a suite directly needs
  the same value on the API process.
- Git history starts at `e617b02`; commit after this upgrade if desired.

Resolved on 2026-11-30: login/register rate limiting, account lockout, and
server-side logout (sessions) are now implemented.

Nothing here blocks the college deliverable.

---

## 13. Instructions for the next chat

1. Read this file, `README.md`, and `API.md` (all in `context/`) before changing code.
2. Do **not** scaffold a frontend.
3. Run `npm run test:api` before and after any change.
4. Keep SQL parameterized and keep the partial unique index.
5. If changing the timeout, update `.env` only — the code reads it.
6. If adding tables, update `schema.sql`, `context/ERD.md`, and seed together.
7. Never paste `.env` contents or system passwords into chat or commits.

---

## 14. Documentation changelog

| File | State |
|---|---|
| `context/README.md` | Rewritten for final backend; setup, env, scripts, structure, API map, decisions, troubleshooting, handoff |
| `context/API.md` | Full contract with bodies, rules, error codes, pagination, no `501` |
| `context/ERD.md` | Added Mermaid ERD + cardinalities + design notes |
| `context/DBMS_NOTES.md` | Viva notes: normalization, transactions, locking, indexes, view |
| `context/HANDOFF.md` | This document |
| `context/` | All project docs grouped here (README, HANDOFF, API, ERD, DBMS notes) |
| `HireATech_College_Project_Scope.md` | Original requirement, untouched |

---

## 15. 2026-11-30 — Session/cookie security upgrade

Trigger: `context/TECHNICAL.md` was added. The user asked for only the main
security/database items, explicitly deferring email/OTP and the rest.

### Changed

| Area | Before | After |
|---|---|---|
| Auth transport | JWT bearer header | random session token in an `httpOnly` cookie |
| Session storage | stateless | `sessions` table; only SHA-256 hash stored |
| Logout | client discards token | server deletes the row + clears cookie |
| Brute force | none | 5 failed passwords → 15-minute account lockout (`429`) |
| Endpoint flooding | none | per-IP limiter on login/register (`express-rate-limit`) |
| DB tables | 12 | 13 (`sessions`) + `failed_login_attempts`, `locked_until` on `users` |
| Dependencies | `jsonwebtoken` | removed; `express-rate-limit` added |

### Kept deliberately

- bcrypt password hashes (cost 10).
- Role guards (`authenticate` + `authorize`) on every protected mount.
- Parameterized SQL, partial unique index, snapshots, soft deletes, audit history.
- CommonJS + feature-module layout (no folder restructure).

### New/changed files

- `database/schema.sql` — `sessions` table, users lockout columns, drop order.
- `src/utils/session.js` — token generation, SHA-256 hash, cookie parsing/options.
- `src/middleware/auth.js` — session lookup + user status re-check.
- `src/middleware/rateLimit.js` — login/register limiters.
- `src/jobs/sessionCleanup.job.js` — hourly expired-session purge.
- `src/modules/auth/*` — login creates session + sets cookie; logout revokes.
- `src/app.js` — CORS `credentials: true`.
- `src/config/env.js` — session/auth env values; JWT config removed.
- `tests/*` — suites send the cookie instead of a bearer token; new `auth.test.js`.
- Docs: `README.md`, `API.md`, `ERD.md`, `DBMS_NOTES.md`, this file.

### Verification

- `npm run test:api` → **76/76 PASS** (18 admin, 22 technician, 23 bookings, 13 auth).
- Manual limiter check (development mode): 50 login attempts allowed, 51st
  returned `429` with `RateLimit: "50-in-15min"; r=0; t=...`.
- `auth.test.js` confirms the raw token is absent from the JSON body and that the
  DB stores a 64-character SHA-256 hash.

### Frontend note

Cross-origin requests must send credentials:

```js
fetch('http://localhost:4000/api/auth/login', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
```

`CORS_ORIGIN` must list the exact frontend origin (default
`http://localhost:5173`), and the server responds with
`Access-Control-Allow-Credentials: true`.

### Still intentionally out of scope (Candidate Upgrades)

Email OTP login, password-reset emails, notifications table/endpoints, visit
bookings, day-off auto-cancel, extra DB triggers, and the `server/src/...` +
`db/00x.sql` folder convention from `TECHNICAL.md`. See Section 16 for the
detailed upgrade roadmap. (`pg_trgm`/`fuzzystrmatch` search was delivered on
2026-11-30 — see Section 17.)

---

## 16. Upcoming Upgrade Roadmap

This section documents all planned upgrades and feature enhancements identified from `context/TECHNICAL.md` and codebase architectural reviews. **No code changes are to be executed until explicitly requested.**

### Phase 1: Authentication & Communication Enhancements
1. **Email OTP Verification & Password Reset**
   - ✅ **Registration email verification delivered 2026-12-01** with the
     `otp_codes` table and **EmailJS** (not Nodemailer) — see Section 21.
   - Still to do: 2-step login (password → emailed code → session) and the
     password-reset flow, reusing the same table and sender.

### Phase 2: Search Engine & Catalog Upgrades
2. **Trigram & Phonetic Search (`TECHNICAL.md` Section 8)** — ✅ **delivered 2026-11-30**
   - Enabled Postgres extensions `pg_trgm` and `fuzzystrmatch`.
   - Added the `service_aliases` table (95 seeded aliases, e.g. "burst pipe" → "Pipe Leak Repair").
   - Relevance ranking combines exact match, service alias match, keyword, phonetic (soundex/dmetaphone) and trigram typo match.
   - See Section 17 for the details.

### Phase 3: Booking System & Technician Availability Extensions
3. **Visit-Only Bookings**
   - Support `visit` booking type in addition to `service` (charge visit fee without attaching a predefined service).
   - Explicit `cancelled_by` audit column (`customer`, `technician`, `admin`, `system`) — ✅ **delivered 2026-11-30**, see Section 18.
4. **Technician Day-Off System**
   - `technician_days_off` table to let technicians mark specific calendar dates as unavailable.
   - Automatic cancellation and customer notifications for any existing bookings falling on newly marked days off.

### Phase 4: In-App Notifications
5. **Notification System**
   - `notifications` table storing real-time alerts per user.
   - Same-transaction notification dispatch on booking creation, status changes, and cancellations.
   - `GET /api/notifications` endpoint with unread counters and mark-as-read capability.

### Phase 5: Privacy & Database-Level Enforcements
6. **Contact Privacy Gating**
   - Strict gating of technician/customer phone numbers; contact info revealed only after a booking status reaches `accepted`.
   - ✅ **delivered 2026-11-30** (phone **and** landmark, gated inside the SQL) — see Section 19.
7. **Database Triggers & Deep Constraints**
   - Trigger-enforced maximum of 3 categories per technician profile.
   - Trigger-enforced service-category consistency on offerings and bookings.

### Phase 6: Architecture & Codebase Refactoring
8. **Codebase Restructure & Migration Tools**
   - Numbered SQL migration files (`database/migrations/001_...`).
   - Centralized domain constants (`src/constants/`).
   - Split oversized services (e.g. `admin.service.js`).

---

## 17. 2026-11-30 — Fuzzy + phonetic search (TECHNICAL.md section 8)

The user asked for the `TECHNICAL.md` features to be delivered **one section at
a time**, each with a commit, doc updates and endpoint tests. This section
covers the **first** one: the search engine.

### Changed

| Area | Before | After |
|---|---|---|
| Extensions | none | `pg_trgm` + `fuzzystrmatch` (`CREATE EXTENSION IF NOT EXISTS` in `schema.sql`) |
| Aliases | no table | `service_aliases(service_id, alias)` + 95 seeded rows |
| Indexes | plain b-tree only | GIN trigram indexes on `services.service_name` and `service_aliases.alias` |
| `GET /catalog/technicians?q=` | `ILIKE '%term%'` on name/service/category | ranked match: exact → alias → keyword → phonetic → typo |
| Response | flat technician list | adds `match_rank`, `match_score`, `matched_via`, `matched_label`, `matched_service` |
| Tables | 13 | 14 |

### The ranking (all inside one SQL query)

The search term is always bound as `$1`; a shared CTE (`SEARCH_CTE` in
`src/modules/catalog/catalog.service.js`) builds the candidate strings of every
technician (name, offered services, selected categories, service aliases),
scores them and keeps the best one:

| Rank | Rule | Feature used |
|---|---|---|
| 1 | exact service / technician name | `lower(label) = term` |
| 2 | service alias | `service_aliases.alias` + `ILIKE` |
| 3 | keyword | `ILIKE '%term%'` |
| 4 | sounds-like | `soundex()` / `dmetaphone()` per word |
| 5 | typo | `similarity() >= 0.30` / `word_similarity() >= 0.60` |

Two implementation details that are easy to get wrong:

- **Phonetic matching is per word.** `soundex('Leaking Tap Repair')` only
  reflects the first word, so both sides are split into words
  (`regexp_split_to_array(..., '[^a-z0-9]+')`) and compared word by word; every
  word of the search term must sound like some word of the candidate.
- **Truncated-prefix comparison** makes inflections work: `soundex('wash')` =
  `W200` but `soundex('washing')` = `W252`, while `soundex(left('washing', 4))`
  = `W200` — so "wash" finds "Washing Machine Repair".

### Verified behaviour (seeded technician offers *Leaking Tap Repair*)

| Query | Rank | Matched via |
|---|---|---|
| `Leaking Tap Repair` | 1 | service (exact) |
| `faucet fitting` | 2 | alias |
| `plumbing` | 3 | category (keyword) |
| `toilett` | 4 | phonetic (`soundex`) |
| `tap fixtur` | 5 | typo (trigram) |
| `burst pipe` | 2 | alias of *Pipe Leak Repair* |
| `chimney cleaning` | — | no result (the technician does not offer that service) |
| `'; DROP TABLE users; --` | — | no result, nothing executed |

### Files

- `database/schema.sql` — extensions, `service_aliases` table, GIN trigram indexes.
- `database/seed.sql` — 95 alias rows.
- `src/modules/catalog/catalog.service.js` — `SEARCH_CTE` + ranked query.
- `tests/catalog.test.js` — new suite (18 checks), registered in `tests/run.js`.
- Docs: `context/API.md`, `context/README.md`, `context/ERD.md`,
  `context/DBMS_NOTES.md`, this file.

### Verification

- `npm run db:setup` — schema + seed apply cleanly (extensions included).
- `npm run test:api` → **94/94 PASS** (18 admin, 22 technician, 23 bookings,
  13 auth, 18 catalog).
- Database back in seed state after the run
  (`users=3, bookings=0, reviews=0, services=31, service_aliases=95`).

### Note for the next session

`database/schema.sql` is still drop-and-recreate, so the schema change requires
`npm run db:setup` on a fresh machine. The extensions are created by the
script, so no manual `CREATE EXTENSION` is needed anymore.

---

## 18. 2026-11-30 — `cancelled_by` audit column (TECHNICAL.md section 6)

Second section of the same delivery: every closed booking now names the actor
that closed it.

### Changed

| Area | Before | After |
|---|---|---|
| `bookings` | `cancelled_at`, `cancellation_reason` | plus `cancelled_by` (`customer|technician|admin|system`) |
| DB rule | none | `CHECK` that ties `cancelled_by`/`cancelled_at` to the status |
| Customer cancel | reason only | also sets `cancelled_by = 'customer'` |
| Admin cancel | reason only | also sets `cancelled_by = 'admin'` |
| Timeout (cron + lazy + accept path) | status only | sets `cancelled_by = 'system'`, `cancelled_at`, reason |
| Technician cancel | **did not exist** | new `PATCH /api/technician/bookings/:bookingId/cancel` → `cancelled_by = 'technician'` |
| Endpoints | 47 | 48 |

### The constraint

```sql
cancelled_by VARCHAR(20)
  CHECK (cancelled_by IN ('customer', 'technician', 'admin', 'system')),
CONSTRAINT bookings_cancelled_by_matches_status
  CHECK (
    (status IN ('cancelled', 'expired') AND cancelled_by IS NOT NULL AND cancelled_at IS NOT NULL)
    OR
    (status NOT IN ('cancelled', 'expired') AND cancelled_by IS NULL AND cancelled_at IS NULL)
  )
```

It is a cross-column `CHECK`, so the database refuses a cancelled booking
without an actor and refuses a live booking that claims one. Verified directly:

```
ERROR: new row for relation "bookings" violates check constraint
       "bookings_cancelled_by_matches_status"      -- cancelled, cancelled_by = NULL
ERROR: new row for relation "bookings" violates check constraint
       "bookings_cancelled_by_matches_status"      -- pending,  cancelled_by = 'customer'
```

### Why a technician cancel endpoint was added

`cancelled_by` has four values, but the API only had three ways to close a
booking (customer, admin, timeout). `TECHNICAL.md` §6 allows
`accepted → cancelled` by the technician, so the endpoint was added to make the
`technician` value reachable and to complete the state machine:

- only an `accepted` booking can be cancelled by the technician (`400`
  otherwise — a `pending` request is answered, an `in_progress` job needs an
  admin),
- row locking (`FOR UPDATE`), history row, slot released.

### Where the value comes from

| Path | `cancelled_by` |
|---|---|
| `PATCH /api/bookings/:id/cancel` | `customer` |
| `PATCH /api/technician/bookings/:id/cancel` | `technician` |
| `PATCH /api/admin/bookings/:id/cancel` | `admin` |
| expiry sweep, lazy expiry, accept-after-timeout | `system` |
| future day-off / suspension auto-cancel | `system` |

`cancelled_by` is exposed in the customer booking list + detail, the technician
booking list and the admin booking list.

### Files

- `database/schema.sql` — `cancelled_by` column + the status/actor `CHECK`.
- `src/modules/bookings/bookings.service.js` — customer cancel, list, detail.
- `src/modules/bookings/booking.expiry.service.js` — system timeouts.
- `src/modules/admin/admin.service.js` — admin cancel + booking list.
- `src/modules/technicians/technician.service.js` — technician cancel (new),
  expiry branch, booking list.
- `src/modules/technicians/technician.{routes,controller,validation}.js` —
  new `PATCH /bookings/:bookingId/cancel` route.
- Tests: `tests/admin.test.js`, `tests/technician.test.js`,
  `tests/bookings.test.js` (10 new checks).
- Docs: `context/API.md`, `context/README.md`, `context/ERD.md`,
  `context/DBMS_NOTES.md`, this file.

### Verification

- `npm run db:setup` — schema + seed apply cleanly with the new constraint.
- `npm run test:api` → **104/104 PASS** (20 admin, 26 technician, 27 bookings,
  13 auth, 18 catalog).
- Database back in seed state after the run (`users=3, bookings=0, reviews=0`).

---

## 19. 2026-11-30 — Contact privacy gating (TECHNICAL.md section 6)

Third and last section of this delivery: the phone number and the landmark are
only returned once a booking is `accepted`, `in_progress` or `completed`.

### Changed

| Area | Before | After |
|---|---|---|
| `users` | phone only | plus `landmark VARCHAR(200)` (address hint) |
| Customer booking detail | `technician_phone` always | `CASE WHEN b.status IN ('accepted','in_progress','completed') THEN tu.phone ELSE NULL END` |
| Customer booking list | no phone | same gated `technician_phone` |
| Technician booking list | `customer_phone` always | same gated `customer_phone` + gated `customer_landmark` |
| Registration / profile | — | optional `landmark` on `POST /auth/register/*` and `PATCH /auth/me` |
| Seed | — | landmarks for the demo technician and customer |

### The rule, written in SQL

```sql
CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
     THEN tu.phone ELSE NULL END AS technician_phone,
CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
     THEN tu.landmark ELSE NULL END AS technician_landmark
```

`TECHNICAL.md` §6 insists that the check lives in the query, not in the
controller, so the value is never selected and then hidden — there is no code
path that can leak a phone number by forgetting a condition.

The same pattern is used in the technician booking list for the customer's
`customer_phone` / `customer_landmark`.

### What is *not* gated (on purpose)

- `GET /auth/me` and `PATCH /auth/me` — the caller's **own** phone and landmark.
- `GET /admin/users` / `GET /admin/technicians` — admins are trusted and need
  the contact details to run the platform.
- The public catalog (`GET /catalog/technicians*`) never contained a phone
  number in the first place.

### Verified behaviour

| Booking status | customer sees `technician_phone` | technician sees `customer_phone` |
|---|---|---|
| `pending` | `null` | `null` |
| `rejected` / `cancelled` / `expired` | `null` | `null` |
| `accepted` | `9800000002` | `9800000003` |
| `in_progress` / `completed` | `9800000002` | `9800000003` |

The landmark follows exactly the same rule (`null` while pending, the seed
value afterwards).

### Files

- `database/schema.sql` — `users.landmark`.
- `database/seed.sql` — landmarks for the demo accounts.
- `src/modules/bookings/bookings.service.js` — gated `technician_phone` /
  `technician_landmark` in the detail and the list.
- `src/modules/technicians/technician.service.js` — gated `customer_phone` /
  `customer_landmark` in the booking list.
- `src/modules/auth/auth.{service,controller,validation}.js` — `landmark` on
  registration and profile edit, returned by `GET /auth/me`.
- Tests: `tests/bookings.test.js` (8 new checks).
- Docs: `context/API.md`, `context/README.md`, `context/ERD.md`, this file.

### Verification

- `npm run db:setup` — schema + seed apply cleanly with the new column.
- `npm run test:api` → **112/112 PASS** (20 admin, 26 technician, 35 bookings,
  13 auth, 18 catalog).
- Manual run: pending → both sides `null`; accepted → both sides revealed.
- Database back in seed state after the run (`users=3, bookings=0, reviews=0`).

---

## 20. Remaining `TECHNICAL.md` gaps (not implemented yet)

The three sections above are done, and registration email verification was added
on 2026-12-01 (Section 21). The rest of `context/TECHNICAL.md` is still open:

1. **Two-step OTP login** — password step → emailed code → session
   (`TECHNICAL.md` §4). The `otp_codes` table, hashing helpers and EmailJS
   sender already exist; only the two challenge endpoints are missing.
2. ~~**Password reset**~~ — ✅ **delivered 2026-12-02**, see Section 22.
3. **Notifications** table + `GET /api/notifications` + same-transaction writes.
4. **Visit-only bookings** (`booking_type = 'visit'`, no service attached).
5. **Technician days off** (`technician_days_off` + auto-cancel with
   `cancelled_by = 'system'` — the column now exists, the table does not).
6. **Auto-cancel on suspension** (technician/customer) — suspension blocks
   login today, but open bookings are not cancelled or notified.
7. **Extra DB triggers** (max 3 categories / max 5 services per category
   enforced by triggers instead of backend logic; max 5 is not enforced at all).
8. **Customer slot unique index** `(customer_id, booking_date, slot)` and
   adding `completed` to `uq_bookings_active_slot`.
9. **Numbered migration files** (`database/migrations/001_...`) instead of the
   drop-and-recreate `schema.sql`.
10. **24-hour session lifetime** (currently `SESSION_TTL_HOURS=168`).
11. **Centralised constants** (`src/constants/`) and splitting the oversized
    `admin.service.js`.

---

## 21. 2026-12-01 — Registration email verification (EmailJS)

The user asked for "OTP registration authentication" using **EmailJS instead of
Nodemailer**, and supplied a service id, template id, public key and private key.
Scope for this delivery: **verify the email address at registration**; the
existing password login stays, and two-step OTP login / password reset were
explicitly left for later.

### Flow

```
POST /auth/register/{customer,technician}
  ├─ withTransaction: INSERT users + INSERT otp_codes
  ├─ send 6-digit code through EmailJS (after commit)
  └─ 201 { user, verification: { challenge_id, expires_at, email_sent } }

POST /auth/verify-email { challenge_id, code }
  ├─ SHA-256(challenge_id) lookup, bcrypt(code) compare
  ├─ single-use conditional UPDATE + attempts counter
  ├─ UPDATE users SET email_verified_at = now()
  └─ 200 + Set-Cookie (the user is logged in)

POST /auth/resend-verification { email }
  ├─ always the same generic 200 message
  ├─ 60 s cooldown per account
  └─ new code invalidates the previous one (the challenge_id is reused)
```

`POST /auth/login` now returns `403` until `email_verified_at` is set, even when
the password is correct.

### Database

| Change | Detail |
|---|---|
| `users.email_verified_at` | `TIMESTAMPTZ NULL`; the single source of truth |
| `otp_codes` (new, table 15) | `user_id`, `purpose`, `challenge_hash CHAR(64) UNIQUE`, `code_hash`, `expires_at`, `attempts`, `max_attempts`, `used_at`, `created_at` |
| indexes | `(user_id, purpose, created_at DESC)` and partial `(expires_at) WHERE used_at IS NULL` |
| constraint | `purpose IN ('email_verification','login','password_reset')` — future flows can reuse the table |
| seed | the three demo accounts are inserted with `email_verified_at = now()` |

### Security decisions

- Only hashes are stored: challenge id = SHA-256, code = bcrypt (cost 10).
- The code is never returned by the API.
- Single use: `UPDATE ... WHERE used_at IS NULL AND expires_at > now()`.
- Attempt limit: one atomic `UPDATE` increments and burns the code at 5.
- Resend: invalidates old rows, 60 s cooldown, identical response for every
  email address (no account enumeration).
- Verify/resend add a per-IP limit (`AUTH_OTP_LIMIT_MAX`, 30 / 15 min).
- `PRINT_CODES_TO_CONSOLE=true` is a **development** fallback when EmailJS is
  unreachable; production refuses to silently leak codes.

### EmailJS integration

`src/utils/emailjs.js` calls
`https://api.emailjs.com/api/v1.0/email/send` with:

```json
{
  "service_id": "...",
  "template_id": "...",
  "user_id": "<public key>",
  "accessToken": "<private key>",
  "template_params": {
    "email": "...", "to_email": "...", "user_email": "...",
    "passcode": "123456", "otp": "123456", "code": "123456",
    "app_name": "HireATech", "purpose": "email verification",
    "expiry_minutes": 10, "message": "..."
  }
}
```

The template only needs `{{email}}` (To Email) and `{{passcode}}` (body) — both
were confirmed with the user. No npm package and no Nodemailer.

**Live verification:** EmailJS initially answered `403` because server-side API
access was disabled; the user enabled **hybrid API access**. A real registration
to `sairash7248@gmail.com` then returned `email_sent: true`. (The test account
was deleted afterwards.)

### Tests

`tests/run.js` pins `OTP_TEST_CODE=246810` for the API process and
`tests/auth.test.js` was rewritten. New coverage:

1. registration returns a challenge and no session
2. the response never contains the code
3. `email_verified_at` starts `NULL`
4. code is bcrypt-hashed and the raw code is not stored
5. challenge id is stored as SHA-256
6. login is refused before verification
7. a wrong code is rejected and counted
8. the correct code verifies and logs in
9. the code is single-use
10. login works after verification
11. expired codes are rejected
12. five wrong attempts burn the code
13. resend is generic, throttled, invalidates the old challenge

### Files

- `database/schema.sql` — `users.email_verified_at`, `otp_codes`, indexes.
- `database/seed.sql` — demo accounts pre-verified.
- `src/config/env.js`, `.env.example` — `EMAILJS_*`, `OTP_*`, `AUTH_OTP_LIMIT_MAX`.
- `src/utils/otp.js` — code/challenge generation + hashing.
- `src/utils/emailjs.js` — EmailJS REST sender + console fallback.
- `src/modules/auth/otp.service.js` — issue/find/consume/attempts/resend.
- `src/modules/auth/auth.{service,controller,validation,routes}.js` — flow.
- `src/middleware/rateLimit.js` — `otpLimiter`.
- `src/modules/admin/admin.service.js` — `email_verified_at` in the user list.
- `tests/run.js`, `tests/auth.test.js` — pinned code + 33 checks.
- Docs: `context/README.md` (full rewrite incl. EmailJS setup and future work),
  `context/API.md`, `context/ERD.md`, `context/DBMS_NOTES.md`, this file.

### Verification

- `npm run db:setup` — schema + seed apply cleanly (15 tables).
- `npm run test:api` → **132/132 PASS** (20 admin, 26 technician, 35 bookings,
  33 auth, 18 catalog).
- Live EmailJS send: `email_sent: true` (after enabling hybrid API access).
- Database back in seed state (`users=3, bookings=0, otp_codes=0`).

---

## 22. 2026-12-02 — Password reset with OTP (OWASP enumeration-proof)

The user asked for "password reset thing with otp authentication and implement
it with account enumeration prevention using the generic response/uniform
response thats recommended by owasp". This closes the `TECHNICAL.md` §5 gap
that was left open by Section 21.

### Endpoints

| Method | Path | Body | Auth |
|---|---|---|---|
| POST | `/auth/forgot-password` | `{ email }` | public |
| POST | `/auth/reset-password` | `{ email, code, new_password }` | public |

### Flow

```
forgot-password { email }
   → always 200 + "If an account with that email exists, a password reset
      code has been sent."
   → code emailed via EmailJS with purpose 'password_reset' (only if the
      account exists and is active)

reset-password { email, code, new_password }
   → success 200, password re-hashed
   → EVERY failure returns the same 400 "Invalid or expired reset code"
```

### Account-enumeration defences (OWASP)

| # | Defence | Implementation |
|---|---|---|
| 1 | Uniform response body + status for every address | `requestPasswordReset` always returns the same message; the controller never branches on the result |
| 2 | No `challenge_id` returned | a challenge id would itself leak existence, so the reset step identifies the account by email and looks up its newest unused reset code (`findActiveForUser`) |
| 3 | No row written for unknown addresses | `otp_codes.user_id` is a FK, so nothing is stored for a non-account |
| 4 | Timing equalisation | a dummy bcrypt compare (`DUMMY_HASH`) runs when the address is unknown, so the response time does not differ |
| 5 | Uniform failure message | one `GENERIC_RESET_ERROR` constant for unknown email, wrong code, expired code, dead code and reused code |
| 6 | Per-IP rate limits | `AUTH_FORGOT_PASSWORD_LIMIT_MAX` (10/hour) and `AUTH_RESET_PASSWORD_LIMIT_MAX` (20 / 15 min) |
| 7 | Per-code attempt limit | 5 wrong attempts burn the code (existing `otp_codes.attempts` mechanism) |
| 8 | Resend cooldown | 60 s per account (`OTP_RESET_COOLDOWN_SECONDS`), silently skipped — the response stays identical |

### What a successful reset does (one transaction)

1. new bcrypt hash stored in `users.password_hash`;
2. `failed_login_attempts = 0` and `locked_until = NULL` (the lockout is
   cleared);
3. `DELETE FROM sessions WHERE user_id = $1` — **every device is logged out**,
   as required by `TECHNICAL.md` §4;
4. all other outstanding `password_reset` codes are marked used.

### Data model

No schema change. `otp_codes.purpose` already allowed `password_reset`; the
same table and hashing helpers are reused. New env keys:
`OTP_RESET_TTL_MINUTES` (10), `OTP_RESET_COOLDOWN_SECONDS` (60),
`AUTH_FORGOT_PASSWORD_LIMIT_MAX` (10), `AUTH_RESET_PASSWORD_LIMIT_MAX` (20).

### Tests — `tests/auth.test.js` (12 new checks, 45 total)

1. forgot-password answers 200 for an unknown address
2. identical response for known and unknown addresses (whole body compared)
3. exactly one reset code row is created (none for the unknown address)
4. the reset code is stored bcrypt-hashed
5. a wrong reset code is rejected
6. wrong code and unknown address return the identical error
7. the reset fixture can log in before the reset
8. the correct code resets the password
9. a password reset logs the user out everywhere (session row gone, old cookie 401)
10. the old password no longer works and the new one does
11. the reset code cannot be reused
12. the code is single-use and the hash was replaced

### Bug found and fixed along the way

`tests/bookings.test.js` and `tests/technician.test.js` had **hardcoded**
booking dates (`2026-12-01`, `2026-12-28`). When the calendar rolled over to
2026-12-02 the bookings suite started failing with "Booking date cannot be in
the past". Both are now computed relative to today (`nextBookableDate()` /
`futureDate()`, always a Monday–Saturday because the seeded technician works
ISODOW 1–6). This is a latent test-rot bug that would have broken the suite
again on any later date.

### Files

- `src/modules/auth/auth.service.js` — `requestPasswordReset`, `resetPassword`,
  `GENERIC_RESET_ERROR`.
- `src/modules/auth/auth.controller.js` — `forgotPassword`, `resetPassword`.
- `src/modules/auth/auth.validation.js` — `forgotPassword`, `resetPassword`.
- `src/modules/auth/auth.routes.js` — the two routes + limiters.
- `src/modules/auth/otp.service.js` — `findActiveForUser`, per-purpose TTL.
- `src/middleware/rateLimit.js` — `forgotPasswordLimiter`, `resetPasswordLimiter`.
- `src/config/env.js`, `.env.example` — the four new env keys.
- `tests/auth.test.js` — 12 new checks; `tests/bookings.test.js`,
  `tests/technician.test.js` — dynamic dates.
- Docs: `context/README.md`, `context/API.md`, `context/ERD.md`,
  `context/DBMS_NOTES.md`, this file.

### Verification

- `npm run test:api` → **144/144 PASS** (20 admin, 26 technician, 35 bookings,
  45 auth, 18 catalog).
- Manual run: known and unknown addresses return byte-identical bodies; wrong
  code and unknown address return byte-identical 400 bodies.
- Live EmailJS: a reset code was emailed to the account and stored as a bcrypt
  hash; the resend cooldown was confirmed (second request inside 60 s created
  no new row).
- Database back in seed state.

---

## 23. 2026-12-02 — Repository reorganisation + frontend start

The user asked to move on to the frontend and to keep the whole project in one
folder, split into two packages with the documentation outside both.

### Repository layout (new)

```
HireATech_College_Project/
├── context/      # all docs (unchanged location)
├── backend/      # the API that used to live at the repo root
│   ├── src/  database/  scripts/  tests/
│   └── package.json  package-lock.json  .env  .env.example
└── frontend/     # new React app
```

- The backend files were moved with `git mv`, so the history is preserved.
- `node_modules/` moved to `backend/node_modules` (it belongs to the backend
  `package.json`); the frontend installs its own dependencies.
- `.env` and `.env.example` moved into `backend/`.
- `.gitignore` stayed at the repo root and now also ignores `dist/`.
- Nothing in the backend code changed: `npm run test:api` was re-run from
  `backend/` and still reports **ALL TESTS PASSED (144/144)**.
- Docs updated: `context/README.md` (quick start, project tree), `ERD.md`
  (schema link), `DBMS_NOTES.md` (file paths), `TECHNICAL.md` (as-built note).

### Frontend stack and decisions

| Choice | Value |
|---|---|
| Framework | React 19 + TypeScript 7 + Vite 8 |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) |
| Routing | React Router 7 |
| HTTP | axios with `withCredentials: true`, base URL `/api` |
| Auth | server-side session cookie (`hat_session`) — restored with `GET /auth/me` |
| Dev proxy | Vite proxies `/api` → `http://localhost:4000` (same origin, so the cookie is first-party) |

Module order agreed with the user: **auth first**, then the rest, one module
at a time, covering every feature the backend already supports.

### Module 1 — auth (delivered)

Pages: login, register (customer / technician tabs), verify email, resend
verification, forgot password, reset password, account settings, plus the
role-aware header and route guards.

Files: `frontend/src/features/auth/*` (types, api, `AuthContext`, route
guards, six pages), `frontend/src/lib/api.ts` (axios client that normalises
the `{ success, data, message }` / `{ success, error }` envelopes),
`frontend/src/components/ui/*` (shared UI kit), `frontend/src/components/layout/*`
(header, footer), `frontend/src/types/common.ts`, `frontend/src/hooks/useAreas.ts`.

### Backend fix made while building the auth UI (resend verification)

**Problem.** `POST /auth/resend-verification` used to mark the old OTP row as
used and insert a **new** row with a **new** `challenge_id`, but the endpoint
returns only a generic message (no challenge id, on purpose, for OWASP
enumeration safety). The client therefore kept the old challenge id and could
never verify the code that had just been emailed — the resend button was a
dead end in every UI.

**Fix** (`backend/src/modules/auth/otp.service.js`, `issue()`): there is now one
live OTP row per account + purpose. Asking for a new code rotates the code
hash, expiry and attempt counter **inside that row** and keeps its
`challenge_hash`, so the challenge id the client already holds stays valid.
The old code stops working because its bcrypt hash is replaced.

- No endpoint response changed, so the enumeration guarantees are untouched.
- `tests/auth.test.js` was updated: the two checks that encoded the old
  behaviour ("resend invalidates the old code and issues a new one" and "the
  previous challenge stops working after a resend") became "resend rotates the
  code and keeps one live challenge" and "the challenge the client holds still
  works after a resend".
- `npm run test:api` → **ALL TESTS PASSED (144/144)** after the change.
- Docs updated: `context/API.md` (resend section), `context/README.md`.

### Frontend verification

- `npm run build` in `frontend/` → clean TypeScript build.
- Live check through the Vite proxy with the backend running: register →
  resend → verify (same challenge id) → `GET /auth/me` → `PATCH /auth/me` →
  logout → `401` afterwards; forgot/reset password; unknown-address and
  known-address reset responses are byte-identical; `422` validation shape.
- The database was returned to seed state afterwards (3 users, 0 bookings,
  0 otp rows).

### Gotchas recorded for the remaining modules

See `context/API.md` for the full contract. The traps that already bit the
auth module:

- `login` returns a user object **without** `landmark` / `created_at`
  (`GET /auth/me` has them) — the frontend type marks them optional.
- `POST /auth/verify-email` returns the `getMe` shape (with `area_name`,
  `bio`, `visit_charge`, `approval_status`).
- `POST /auth/register/technician` adds `approval_status: "pending"` to the
  returned user.
- `PATCH /auth/me` returns the smaller `USER_COLUMNS` shape (no `area_name`).
- `GET /catalog/areas` returns `{ areas: [...] }`, not a bare array.
- Validation failures are `422` with `error.details[] = { field, message }`.
- `POST /auth/forgot-password` and `POST /auth/reset-password` answer with a
  top-level `message` and **no** `data` key, on purpose (OWASP).
- `GET /catalog/technicians` items have **no `price`** field — the prices are
  only on `GET /catalog/technicians/:id` → `services[].price`.
- `service_count` / `review_count` are **strings** in the catalog endpoints but
  **numbers** in the admin / technician / review endpoints — always parse.
- `GET /bookings` (list) omits `customer_note`; the detail has it.
- `POST /bookings` returns the detail row **without** `history`.
- `POST /technician/services` returns no `service_name` — re-fetch the list.
- `PUT /technician/categories` and `PUT /technician/schedule` **replace** the
  whole selection / grid.

---

## 24. 2026-12-02 — Frontend module 2: catalog

Second frontend module, built on top of the delivered catalog API.

### Screens

| Route | Screen |
|---|---|
| `/browse` | Search + filters + ranked results |
| `/technicians/:technicianId` | Public technician profile |
| `/services` | Predefined service catalog (categories → services) |

### `/browse`

- Free-text search (`q`) — the backend ranks exact → alias → keyword →
  phonetic → typo, and every card shows **why** it matched
  (`matched_via`, `matched_label`, `matched_service`).
- Filters: category, service (inside the chosen category), area, min/max
  service price. All filters are stored in the query string, so a result set
  can be bookmarked or shared and the back button behaves.
- Result cards show the area, bio, visit charge and rating; pagination uses
  the backend's `{ items, page, limit, total }` shape.
- Empty state explains what was searched and offers a "clear filters" action.

### `/technicians/:technicianId`

- Header: name, area, approval badge, category chips, average rating (stars)
  and visit charge.
- Services table: name, category, price, **estimate** (price + visit charge)
  and a Book button. Guests get "Sign in to book"; a signed-in customer gets
  the booking route (`/book/new?technician_service_id=…`, built in module 3);
  technician/admin accounts see "Customer accounts only".
- Weekly availability grid (7 days × morning/noon/evening/night).
- Reviews with pagination, loaded from the public reviews endpoint.

### `/services`

- Category list with the service count; the first category opens automatically.
- The services of the selected category with their descriptions and a link
  into `/browse` pre-filtered by that category + service.

### Files

```
frontend/src/features/catalog/
├── types.ts                    # exact response shapes
├── api.ts                      # the five /catalog endpoints
├── components/TechnicianCard.tsx, ScheduleGrid.tsx
└── pages/BrowsePage.tsx, TechnicianProfilePage.tsx, ServicesPage.tsx

frontend/src/features/reviews/
├── types.ts, api.ts            # public review list (+ average_rating, review_count)
└── components/RatingStars.tsx, ReviewCard.tsx
```

### Verified

- `npm run build` → clean TypeScript build.
- Live checks against the running API through the Vite proxy: categories,
  category services, `q=tap` (alias match on “tap fitting”),
  `q=faucet fitting`, technician detail, public reviews.
- Screenshots taken with headless Chromium: `/browse?q=tap`,
  `/technicians/2`, `/services`, `/login`.

### Backend: unchanged in this module

No backend change was needed. Two contract details the UI had to absorb:

- `service_count` in `GET /catalog/categories` and `review_count` in
  `GET /catalog/technicians` arrive as **strings** (`COUNT` without a cast),
  while the admin / technician / review endpoints return numbers — the UI
  parses both.
- `match_score` comes back as a **number** (it is computed with `real`
  arithmetic), not a string like the other NUMERIC columns.

---

## 25. 2026-12-02 — Frontend module 3: customer bookings

Third frontend module. The customer can now book a service end to end.

### Screens

| Route | Screen |
|---|---|
| `/book/new` | Booking form (service, date, slot, note, live estimate) |
| `/dashboard` | "My bookings" — status filters, one card per booking, pagination |
| `/bookings/:bookingId` | Booking detail: price snapshot, status timeline, contact, cancel, review |

### `/book/new`

- The service dropdown and the estimate come from the technician's public
  profile (`GET /catalog/technicians/:id`), so the price shown is the price
  the backend will snapshot.
- The **available slots are derived from the technician's weekly schedule**:
  pick a date, and only the slots that are open on that ISO weekday can be
  selected. The next working days are offered as one-click buttons.
- The date picker is limited to today onwards (`min`), the slot is validated
  client-side before the request, and the backend re-checks everything.
- On success the app navigates to `/bookings/:id` (the booking id comes from
  the response, so a refresh cannot lose it).

### `/dashboard`

- Status filter (all / pending / accepted / in progress / completed /
  rejected / cancelled / expired) kept in the URL, pagination on the
  backend's `{ items, page, limit, total }` shape.
- Each card shows technician, date, slot, estimate and the state of the
  contact details (the phone number only appears once the booking is
  accepted — the backend enforces that, the UI just reflects it).

### `/bookings/:bookingId`

- Price snapshot (service + visit + total), the customer's note, the status
  history as a timeline, and the technician contact.
- **Cancel** (only while `pending` or `accepted`, with an optional reason).
- **Review** (only for a `completed` booking, once — a star picker plus a
  comment). A booking that already has a review says so instead.
- The status timeline, the cancel form and the review form all live in the
  same feature folder: `src/features/bookings/`.

### Backend change made while building this module

**`booking_date` now always comes back as a plain `YYYY-MM-DD` string.**

The column is a PostgreSQL `DATE` — a calendar day, not an instant — but the
pg driver turned it into a JavaScript `Date` at the server's *local* midnight
(`"2026-12-02T18:15:00.000Z"` for the 3rd of December, because the server
runs on `Asia/Kathmandu`). A browser that renders that instant in its own
timezone would show the **previous** day, and the day would also change if
the server timezone ever changed.

Fix: every endpoint that returns a booking now selects
`TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date` —
`GET /bookings`, `GET /bookings/:bookingId`, `GET /technician/bookings` and
`GET /admin/bookings`.

- No request shape changed; only the response format of one field.
- `npm run test:api` → **ALL TESTS PASSED (144/144)** after the change.
- `context/API.md` → new note at the top of the Bookings section.

### Frontend: timezone handling

- `lib/format.ts` gained `PLATFORM_TIME_ZONE` (`Asia/Kathmandu`);
  `formatDate` / `formatDateTime` render in that zone, and a plain
  `YYYY-MM-DD` value is never shifted.
- `todayIso()` returns the platform's today, not the browser's.
- `addDays()` and `isoWeekdayOfDate()` do calendar maths in UTC on the date
  strings, so they cannot drift across a timezone boundary.
- The booking form and the "next available days" list use them.

### Verified

- `npm run build` → clean TypeScript build.
- Live lifecycle through the Vite proxy: customer books → technician accepts
  (`PATCH /technician/bookings/:id/respond`) → starts → completes → customer
  reviews → the rating shows up on the public profile and in
  `GET /reviews/technician/:id`.
- Error paths checked: double booking (`409`), unavailable slot (`400`),
  past date (`400`), review twice (`409`), cancel twice (`400`).
- Contact privacy confirmed live: `technician_phone` is `null` while pending
  and appears after the acceptance.
- The booking form was driven in a headless browser: pick a date → the
  correct slots are enabled and `night` is disabled (the seed technician
  works Mon–Sat morning/noon/evening) → pick a slot → the estimate updates →
  submit → lands on `/bookings/:id`.

### Files

```
frontend/src/features/bookings/
├── types.ts                    # list item / detail / history / payload types
├── api.ts                      # the five /bookings endpoints
├── components/BookingCard.tsx, BookingStatusTimeline.tsx
└── pages/NewBookingPage.tsx, MyBookingsPage.tsx, BookingDetailPage.tsx

frontend/src/features/reviews/components/RatingInput.tsx   # the star picker
```

### User direction (from here on)

Styling is **not** the priority any more: the remaining modules are built for
functionality first, and the visual polish is done at the very end.

---

## 26. 2026-12-03 — Frontend module 4: technician dashboard

Fourth frontend module: the technician can now manage their whole side of the
platform.

### Screens

| Route | Screen |
|---|---|
| `/technician` | Dashboard (stats + incoming requests + shortcuts) |
| `/technician/jobs` | Job list with status filter and the action buttons |
| `/technician/profile` | Bio, visit charge and the category selector |
| `/technician/services` | Offered services and prices |
| `/technician/schedule` | Weekly availability grid |

### `/technician` (dashboard)

- Four stat cards from `GET /technician/stats`: pending requests, active
  jobs, completed jobs and the average rating (stars).
- The five newest pending requests, each linking into the job list.
- Shortcuts to the four management screens.

### `/technician/jobs`

- Status filter (all + the seven booking statuses) kept in the URL and
  pagination.
- Actions driven by the booking state machine:
  `pending → accept / reject`, `accepted → start / cancel`,
  `in_progress → complete`.
- The customer phone and landmark stay hidden until the job is accepted (the
  backend gate), and the card says so while the request is still pending.
- A completed job shows whether the customer has already reviewed it.

### `/technician/profile`

- Read-only account block (name, email, phone, area, approval status,
  rating) with a pointer to the shared account settings.
- Editable bio (2000 chars) and visit charge (`PATCH /technician/profile`).
- Category selector limited to 3, saved with `PUT /technician/categories`.
  Changing it deactivates the offerings outside the new selection — the UI
  happens to say so.

### `/technician/services`

- `GET /technician/services` lists every offering, active and inactive.
- "Add a service": the dropdown only contains the services of the
  technician's categories that are not offered yet; `POST /technician/services`
  does not return the service name, so the list is re-read afterwards.
- Inline price edit (`PATCH`), "Stop offering" (`DELETE`, a soft
  deactivation) and "Offer again" (`PATCH is_active: true`).

### `/technician/schedule`

- The 7 × 4 grid. The whole grid (all 28 cells, available or not) is sent to
  `PUT /technician/schedule`, because the endpoint **replaces** the schedule.
- Per-day "All / None" shortcuts.

### Verified

- `npm run build` → clean TypeScript build.
- Every write endpoint exercised live through the Vite proxy:
  profile patch, category replace, add service, price patch, deactivate,
  full schedule replace.
- The browser was driven through the real login form: the technician lands on
  `/technician`, all five screens render, and pressing **Accept** on the
  pending request moves it out of the pending list.
- The seeded technician data was restored afterwards (bio, 200 visit charge,
  5 offerings, 18 schedule cells, 3 users, 0 bookings).

### Files

```
frontend/src/features/technician/
├── types.ts                    # profile, offering, schedule, booking, stats
├── api.ts                      # the whole /technician/* surface
└── pages/
    ├── TechnicianJobsPage.tsx           # dashboard + job list (+ stats bar)
    ├── TechnicianProfileSettingsPage.tsx
    ├── TechnicianServicesPage.tsx
    └── TechnicianSchedulePage.tsx
```

### Note

The duplicate `/book/new` placeholder route was removed from `App.tsx` — the
real page inside the customer role guard was already the one being rendered.



## 27. 2026-12-03 — Frontend module 5: admin dashboard

Fifth frontend module: the admin can now oversee the whole platform and manage
the catalog that technicians pick from.

### Screens

| Route | Screen |
|---|---|
| `/admin` | Stats, pending-approval queue and management shortcuts |
| `/admin/users` | Account search, role/status filters and inline status changes |
| `/admin/technicians` | Approval queue and approve / reject / suspend |
| `/admin/categories` | Create, rename and deactivate catalog categories |
| `/admin/services` | Create, edit and deactivate predefined services |
| `/admin/bookings` | Booking oversight and administrative cancellation |

All six routes sit inside `RequireRole roles={['admin']}`, and the admin links
were added to `SiteHeader.tsx` (`/admin`, `/admin/users`,
`/admin/technicians`, `/admin/categories`, `/admin/services`,
`/admin/bookings`). The old `/admin` placeholder page was deleted.

### `/admin`

- No chart library: plain counters from `GET /admin/stats` — users by role,
  technicians by approval, bookings by status, review count + average rating,
  completed jobs and completed value.
- The five newest `pending` technicians, with a link into the filtered list.
- Shortcut cards to the five management screens.

### `/admin/users`

- `q` + `role` + `status` filters and `page` are all kept in the URL, so a
  filtered view is shareable.
- Each row has an account-status select (active / suspended / deactivated)
  wired to `PATCH /admin/users/:id/status`, followed by a re-read of the list.
- The backend refuses to change the signed-in admin's own status (400); the
  message is surfaced in the error alert.

### `/admin/technicians`

- `q` + `approval_status` filters and pagination.
- Each card shows area, phone, visit charge, service count, completed jobs,
  bio, the decision timestamp and both badges (approval + account status).
- **Approve / Reject / Suspend** call `PATCH /admin/technicians/:id/approval`.
  Only approved + active technicians appear in the public search.

### `/admin/categories` and `/admin/services`

- Both screens use the soft-delete semantics of the API: **DELETE deactivates**
  the row, and a separate `PATCH { is_active: true }` reactivates it.
  Deactivating a category also deactivates every service inside it.
- Category rows edit name + description inline; service rows edit name,
  description and category. The create forms only allow active categories.
- The service list can be filtered by `category_id` through the URL.

### `/admin/bookings`

- Status tabs plus `technician_id`, `customer_id`, `from` and `to` filters and
  pagination. `booking_date` is rendered as the plain `YYYY-MM-DD` string, so
  the day never shifts.
- An admin cancellation shows only for `pending`, `accepted` and
  `in_progress`, and the reason is mandatory client-side too
  (`PATCH /admin/bookings/:id/cancel` requires 3–500 characters). The card
  then shows who closed the booking and why.

### Verified

- `npm run typecheck` → clean; `npm run lint` → only the existing
  `react(set-state-in-effect)` warnings shared by every data-loading page.
- Read endpoints exercised live through the Vite proxy: stats, users,
  technicians, categories, services and bookings.
- Write endpoints exercised live: create/update/deactivate/reactivate a
  category and a service, suspend + reactivate a user, suspend + approve the
  technician, and an administrative booking cancellation (a real booking was
  created through the customer API and cancelled with a reason).
- The browser was driven through the real login form (admin demo account):
  all six screens render, a category and a service were created through the
  forms, the user-status select, the technician decision buttons and the
  booking cancel form were all used successfully.
- Test rows and sessions were deleted afterwards; seed state restored:
  3 users, 6 categories, 31 services, 5 offerings, 18 schedule cells,
  0 bookings / reviews / OTP codes / sessions.

### Note

- The backend has **no area CRUD**, so the admin module has no area screen.
- `GET /admin/stats` mixes types: the `COUNT(*)` maps are numbers, while
  `average_rating` and `completed_value` arrive as strings; `formatMoney`
  handles the latter.
- For admins the public "Find a technician" / "Services" links are hidden, so
  the workspace nav is Home + the six admin screens and fits on one line. The
  public catalog routes still exist and can be visited directly.
## 28. 2026-12-03 — Technician approval gate made explicit in the UI

The technician lifecycle has two separate gates:

1. **Email verification (OTP)** — issued at registration, proves the address
   and lets the technician sign in.
2. **Admin approval** — `technician_profiles.approval_status` stays `pending`
   until an administrator approves the account. Only `approved` + active
   technicians appear in customer search, and the technician API refuses
   booking acceptance with *"Your technician account is not approved to accept
   bookings"* while the status is not `approved`.

The backend already enforced this; the UI now makes it obvious. A shared
`features/technician/components/ApprovalNotice.tsx` is rendered on the
dashboard, jobs, services, schedule and profile screens:

- `pending` → amber "Waiting for admin approval" banner explaining that email
  is verified, setup is allowed, but search visibility and accepting bookings
  wait for the admin.
- `rejected` / `suspended` → red banner explaining the account is hidden and
  cannot take bookings.

The old one-off notice at the bottom of the profile page was replaced by this
shared banner.

### Verified

- Registered a new technician, verified the OTP, and logged in through the real
  form → `/technician` showed the pending banner.
- Approved the same technician through `PATCH /admin/technicians/:id/approval`
  and reloaded → the banner disappeared (the account was then `approved`).
- Test account and sessions deleted; seed restored (3 users, 1 profile,
  6 categories, 31 services, 18 schedule cells, 0 bookings/OTP/sessions).

### Module audit

Every backend route now has a frontend consumer:

- auth: register (customer/technician), login, verify, resend, forgot/reset,
  logout, me, update me;
- catalog: areas, categories, services by category, technician search,
  technician detail (+ schedule inside the detail);
- bookings: create, list, detail, cancel, review;
- technician: profile, categories, services CRUD, schedule, bookings/respond/
  status/cancel, stats;
- reviews: public list by technician;
- admin: users, technician approvals, categories, services, bookings, stats.

No functional module is left. The only remaining work is the visual design
pass.

## 29. 2026-12-03 — Visual design pass

The frontend now uses one warm, product-style design system instead of the
original blue template. Functionality and routes are unchanged.

### Theme

`src/index.css` defines the tokens in Tailwind's `@theme` block:

| Token | Value | Use |
|---|---|---|
| `background` | `#FCF8F4` | page background (mapped to `brand-50`) |
| `surface` | `#FFFFFF` | cards, inputs |
| `surface-alt` | `#EFE8E3` | quiet sections (mapped to `brand-100`) |
| `ink` | `#0B0B0B` | headings, primary text, dark panels |
| `muted` | `#5E5A57` | body and secondary text |
| `border` | `#E8E1DB` | 1px hairlines |
| `accent` | `#FF5A0A` | the single CTA / highlight colour |
| pastels | peach `#FBDDBF`, sky `#C9E4EA`, sage `#D5E6CF` | icon chips and sparing tints |

The old `brand-*` scale was remapped onto these warm neutrals, so existing
screens inherit the palette without a per-class rewrite. Typography is
**Inter Tight** for headings (700–800, tight tracking) and **Inter** for body,
loaded from Google Fonts in `index.html`.

Shared primitives live in `src/index.css` (`.card`, `.btn-primary`,
`.btn-secondary`, `.input`, `.page`, `.page-heading`, `.eyebrow`, `.badge`) and
`src/components/ui/` (`StatCard` was added for dashboard metrics).

### What was polished

- Public: home hero with photo card + category tiles, browse search/filter
  layout, service catalog, technician profile (photo, CTA, price table,
  availability), auth shell with a dark photo panel.
- Customer: bookings list, booking form, detail and review states.
- Technician: workbench dashboard with stat cards, jobs, services, schedule,
  profile; approval notice retained.
- Admin: overview with stat cards and quiet breakdown bars, users table,
  approvals, categories, services, bookings.
- Shell: sticky header (active pill nav, mobile menu), dark multi-column
  footer that is now auth/role aware.
- Details: orange `accent-color` on checkboxes, warm status badges, one accent
  CTA per screen, focus rings, reduced-motion support.

### Verified

- `npm run typecheck` and `npm run build` pass.
- Screenshotted public, auth, customer, technician and admin screens at
  1440px and the public screens at 390px.
- Role nav now uses `end` on dashboard links, so `/admin` and `/technician`
  no longer stay highlighted on their child routes.
- No functional code paths were changed; only markup/classes.


## 30. 2026-12-04 — Showcase seed data (accounts, catalog, reviews)

### What changed

- `backend/database/seed.sql` now seeds a full demo dataset in addition to the
  three original accounts:
  - **12 categories** (added AC & Cooling, Pest Control, Masonry & Tiling,
    Welding & Metalwork, Gardening & Yard Work, Moving & Shifting) and
    **61 services** with search aliases for the new catalog.
  - **10 more technicians** (`tech1…tech10@hireatech.local` / `Tech@123`).
    `tech1…tech8` are approved with bios, 1–3 categories, services, prices and
    a Mon–Sat schedule; `tech9` and `tech10` stay **pending** so the admin
    approval queue is populated.
  - **10 more customers** (`customer1…customer10@hireatech.local` /
    `Customer@123`), spread across the ten Birtamod areas.
  - **36 completed bookings + 36 reviews** so browse cards and profiles show
    real ratings (4.25–4.75) instead of "New".
  - **12 live bookings** (6 pending, 4 accepted, 2 in progress) so the customer,
    technician and admin dashboards all have work to show. Pending rows expire
    in 30 days, not 2 hours.
- Every approved technician covers at least one category, so all twelve home
  category tiles return results.
- `frontend/src/pages/HomePage.tsx`: added the six new category tiles, updated
  the hero copy, and corrected the stats to 61 services / 12 categories.
- `frontend/src/features/auth/pages/LoginPage.tsx`: demo card now hints at the
  numbered technician/customer accounts below the three primary buttons.
- `frontend/README.md`: added a Demo accounts table.

### Verified

- `npm run db:setup` completes cleanly.
- API: 9 approved technicians in search, 2 pending for approval, 12 categories,
  36 reviews, 36 completed + 12 live bookings, average rating 4.50.
- Search returns results for every category tile (`Pest`, `Moving`,
  `AC & Cooling`, `Masonry`, `Gardening`, `Welding`).
- Logged in as `tech1@hireatech.local` and `customer1@hireatech.local`;
  passwords match the seed hashes.
- `npm run typecheck` and `npm run build` pass.
- Screenshotted home, browse, services, admin dashboard, technician jobs and
  login at 1440px, plus home at 390px.

### Notes

- `npm run db:setup` (or `db:reset`) is destructive: it drops and re-seeds all
  app tables. Do not run it if real data has been entered.
- `npm run test:api` creates and cleans its own fixtures, but it touches the
  seeded technician (id 2); re-run `db:setup` afterwards if the demo data must
  be pristine.

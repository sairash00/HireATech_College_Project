# HireATech: TECHNICAL.md

This file explains **how** HireATech is built. For what the app does and its business rules, see `PRODUCT.md`. If the two ever disagree, fix them together.

The full database design (ER diagram, tables, columns) is written in the database design phase. This file only holds the rules the design must follow.

> **As-built note (2026-12-02).** The repository was reorganised into
> `backend/` (this Express + PostgreSQL API) and `frontend/` (the React app),
> with `context/` kept at the repository root. Two other planned deviations are
> already in force: the email sender is **EmailJS**, not Nodemailer, and the
> API uses **feature modules** (`backend/src/modules/<name>`) instead of the
> `routes/` + `controllers/` + `queries/` split shown in section 2. The
> database, security and business rules below are unchanged.

---

## 1. Stack

| Part | Choice |
|---|---|
| Frontend | React |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| DB access | `pg` library with plain SQL, **no ORM** |
| Password hashing | bcrypt |
| Email (login and reset codes only) | Nodemailer with a Gmail app password |
| Search | Postgres extensions `pg_trgm` and `fuzzystrmatch` |
| Sessions | Random token in an httpOnly cookie, saved in a `sessions` table |

- The app runs on localhost only and is not hosted. React runs through a dev proxy so the browser talks to one address (see section 4).

- All SQL is written by hand and lives in the backend or in `.sql` files.
- Every query that uses user input is **parameterized** (`$1, $2, ...`). SQL is never built by joining strings.

---

## 2. Project layout

```
hireatech/
  client/            React app
  server/
    src/
      routes/        URL definitions per module
      controllers/   request handling
      queries/       the SQL, grouped by module
      middleware/    auth, role check, validation, rate limit
      jobs/          booking expiry job
      db.js          pg connection pool
  db/
    001_extensions.sql
    002_tables.sql
    003_constraints_indexes.sql
    004_triggers.sql
    005_seed_static.sql      categories, services, areas, search words
    006_seed_test_data.sql
  PRODUCT.md
  TECHNICAL.md
```

- SQL files are numbered and run in order, so the database can be rebuilt from scratch at any time.
- Categories, services, areas and search words are only data in the seed file, so they can be added during development.

---

## 3. Database conventions

- Money uses `NUMERIC(10,2)`, never floating point.
- All times use `TIMESTAMPTZ`. Booking dates use `DATE`.
- Emails are stored in lowercase and are unique. Username and phone are unique too.
- Users, categories and services are never deleted. They have a status or `is_active` column.
- Fixed value lists (role, booking status, slot, booking type) use CHECK constraints or Postgres enums.
- Foreign keys use `ON DELETE RESTRICT`, so nothing referenced can be removed by accident.
- One `users` table holds all roles. Technician-only data goes in a separate `technician_profiles` table.

**Planned tables (preliminary, final design comes later)**
- `users`, `technician_profiles`, `areas`
- `categories`, `services`, `service_aliases`
- `technician_categories`, `technician_services`
- `technician_schedules` (weekday + slot), `technician_days_off` (date)
- `bookings`, `booking_status_history`
- `reviews`, `notifications`, `settings`
- `sessions` (logged-in browsers), `otp_codes` (login and password-reset codes)

---

## 4. Security

**Passwords**
- Hashed with bcrypt before saving. Plain passwords are never stored or logged.
- Password rules (minimum length) are checked on the server.

**Injection and input**
- Parameterized queries only.
- All input is validated on the server, whatever the frontend already checks.
- `helmet` for safe headers. Errors sent to the browser never include SQL or stack traces.

**Login (two steps, every role)**
- Three login pages (customer, technician, admin). Each only accepts accounts with its own role.
- **Step 1:** email and password. If correct, the server emails a 6-digit code and returns a random `challenge_id`. No access is given yet.
- **Step 2:** the user sends the `challenge_id` and the code. Only a correct code creates a session.
- A wrong email, wrong password or wrong role all give the same message: "Invalid email or password."
- Codes follow the rules in section 5 (hashed, short expiry, limited attempts).

**Sessions (token + cookie)**
- After step 2 the server makes a random 32-byte token. It saves only the **hash** of that token in the `sessions` table (user, expiry, created time) and sends the real token to the browser in a cookie.
- Cookie settings: `httpOnly` (scripts cannot read it), `SameSite=Lax` (not sent from other sites), `Secure` off on localhost and on in any hosted version, and a 24-hour expiry.
- On every request, middleware reads the cookie, hashes the token, finds the session, loads the user, and checks the user is active. No match means the request is rejected.
- Logout deletes the session row.
- Suspending a user, or a password change or reset, deletes all of that user's sessions, so they are logged out immediately.
- This is used instead of JWT because a session can be cancelled at any time, and it adds a real table to the database design.

**Running on localhost**
- The React dev server proxies `/api` calls to Express, so the browser sees one origin and cookies work without extra CORS settings.
- If the proxy is not used, Express needs CORS with the exact React origin and `credentials: true`, and React must send requests with `credentials: 'include'`.
- State-changing routes accept JSON only. Together with `SameSite`, this blocks cross-site request forgery.

**Role checks**
- Middleware `requireRole('admin')`, `requireRole('technician')` and so on runs on every protected route.
- Ownership is checked too: a customer can only see their own bookings, a technician only their own.
- Hiding a page in React is never treated as security.

**Admin access**
- The admin login is at a hidden URL that is not linked anywhere.
- The admin account is inserted manually into the database with a hashed password.
- Admin routes need the admin role, even if someone guesses the URL.
- The admin also logs in with the email code, so the admin account needs a real, working email address.

**Rate limiting**
- `express-rate-limit` on login, OTP request and OTP verify routes.
- Per-account failed login counter. After 5 failures the account is locked briefly.

---

## 5. Email codes (login and password reset)

One `otp_codes` table serves both uses. Columns include user, purpose (`login` or `password_reset`), code hash, expiry, attempt count and used time.

**Rules for every code**
- 6 random digits, stored only as a **hash**, never as plain text.
- Login codes expire in about 5 minutes, reset codes in about 10.
- A code works once. After 5 wrong attempts it is dead.
- Asking for a new code invalidates the old ones, and resends are limited (for example one per 60 seconds).
- Sent with Nodemailer through a Gmail app password.

**Login flow**
1. Step 1 checks email, password and role, creates a `login` code, and returns a `challenge_id`.
2. Step 2 checks the code against the challenge. On success the code is marked used and a session is created (section 4).

**Password reset flow**
1. User enters their email. The response is always "If the account exists, a code was sent," so account existence is never revealed.
2. A `password_reset` code is created and emailed.
3. The user submits email, code and new password. The server checks the hash, expiry, attempts and unused flag.
4. On success the password hash is replaced, the code is marked used, and all of that user's sessions are deleted.

**Demo setting**
- A development setting `PRINT_CODES_TO_CONSOLE=true` also prints each code in the server console, so a broken email connection cannot block a demo. It must be off in any real deployment.

---

## 6. Booking logic

**Creating a booking** (one transaction)
1. Check the customer is logged in and active.
2. Check the technician is approved and active.
3. For a service booking, check the technician really offers that service. For a visit booking, no service is needed.
4. Check the date is in the future, the weekday slot is in the technician's schedule, and the date is not a day off.
5. Read the current price and visit charge and **copy them into the booking row**.
6. Insert the booking as `pending`, write a `booking_status_history` row, and create notifications.

**Double-booking protection**
- A **partial unique index** on `(technician_id, booking_date, slot)` covering only active statuses (`pending`, `accepted`, `in_progress`, `completed`).
- Rejected, cancelled and expired bookings are outside the index, so their slot is free again.
- When two customers book at the same moment, the database allows one and fails the other with a unique-violation error (code `23505`), which the server turns into "That slot was just taken."
- The same kind of index on `(customer_id, booking_date, slot)` stops a customer from holding two active bookings in one slot.
- The database enforces this, not just the Express code.

**Status changes**
- Allowed moves: `pending` to `accepted`, `rejected`, `cancelled`, `expired`; `accepted` to `in_progress`, `cancelled`; `in_progress` to `completed`, `cancelled` (admin only).
- Each change is a single conditional `UPDATE ... WHERE id = $1 AND status = 'pending'`. If no row is updated, the move was not allowed or someone else got there first.
- Every change writes a `booking_status_history` row with who did it. Cancellations also store `cancelled_by` (customer, technician, admin or system).
- Who may do each move follows the cancellation table in `PRODUCT.md`. Only the technician can mark a booking completed.

**Expiry job**
- A small job in the Express server runs every 30 seconds with `setInterval`.
- It expires old pending bookings in **one SQL statement** that updates them and returns their ids, and in the same transaction inserts notifications for the customer and technician. A booking therefore cannot be expired twice.
- The timeout is read from the `settings` table (default 120 seconds).
- When the technician clicks Accept, the update also checks the booking is still pending and within the timeout, so an expired booking can never be accepted even if the job has not run yet.

**Contact details**
- The phone number and landmark are only returned when the booking status is `accepted`, `in_progress` or `completed`. The check lives in the SQL query itself (`CASE WHEN status IN (...)`), so the frontend never receives them early.

**Automatic cancellations** (each is one transaction)
- **Technician marks a day off:** cancel their pending and accepted bookings on that date, record `cancelled_by = system`, notify customers.
- **Technician suspended:** cancel their pending and accepted bookings, notify customers, hide them from search.
- **Customer suspended:** cancel their pending and accepted bookings, notify the technicians.
- In-progress bookings are never auto-cancelled.

---

## 7. Database rules that need triggers

CHECK constraints cannot count rows or look at other tables, so these use triggers (or checks inside the transaction):
- A technician has at most **3** categories.
- A technician has at most **5** services in each category.
- A technician can only pick services from categories they selected.
- A booking's service must be offered by that booking's technician.
- A review is only allowed for a completed booking, written by that booking's customer, with one review per booking (unique on booking id) and a rating from 1 to 5.
- Booking status can only follow the allowed moves above (a backup to the application check).

---

## 8. Search

- **Keyword:** match the search text against service names with `ILIKE`.
- **Alternative names:** the `service_aliases` table (service, alias) is searched the same way, so "faucet fitting" finds Tap installation.
- **Typos:** `pg_trgm` `similarity()` with a threshold, backed by GIN trigram indexes on service names and aliases.
- **Sounds-like:** `fuzzystrmatch` functions (`soundex`, `dmetaphone`) compare how words sound. These work best for English words, which matches the English-only scope.
- Results are ranked: exact match first, then alias, then phonetic, then typo match.
- Only approved, active technicians are returned.
- Each result joins the service price, visit charge and **average rating** (an `AVG` over reviews, never stored).

---

## 9. Notifications

- A `notifications` table: user, message, related booking, read flag, created time.
- Rows are created in the same transaction as the booking change they describe, so a notification cannot exist without the change.
- The React app polls the server every few seconds for unread notifications and shows them under the bell icon. No websockets are needed.
- The only emails the app sends are the login code and the password-reset code.

---

## 10. Indexes

- Bookings by technician and date, and by customer.
- Notifications by user and read flag.
- Trigram indexes on service names and aliases.
- Unique indexes for double-booking protection, email, username and phone.

---

## 11. Test checklist

- Two simultaneous bookings for the same slot: exactly one succeeds.
- Accepting an expired booking fails.
- A customer cannot book two technicians in one slot.
- A fourth category or a sixth service in a category is rejected.
- A review on a non-completed booking is rejected, and a second review on one booking is rejected.
- A customer cannot read another customer's booking, and a technician cannot reach admin routes.
- A suspended user is locked out and their open bookings are cancelled with notifications.
- A day off cancels pending and accepted bookings on that date.
- The phone number is missing from responses until the booking is accepted.
- SQL injection strings in search and login do nothing.
- A login code works once, expires, and dies after too many wrong attempts. A correct password alone gives no access.
- A password-reset code behaves the same way, and a reset logs the user out everywhere.
- Logging out, or suspending a user, makes their old cookie stop working immediately.
- A cookie from a customer account is rejected on technician and admin routes.
- A price change by the technician does not change old bookings.

# HireATech — College Project

Home-services marketplace prototype connecting customers in **Birtamod, Jhapa**
with local technicians (plumbers, electricians, carpenters, cleaners, appliance
and AC technicians, painters, gardeners, movers, pest-control and masonry
professionals).

This repository holds the whole project in three parts:

| Folder | What it is | Stack |
|---|---|---|
| [`backend/`](./backend/) | The REST API | Node.js 20+ · Express 5 · PostgreSQL 16 · raw SQL (`pg`, no ORM) |
| [`frontend/`](./frontend/) | The web app | React 19 · TypeScript · Vite · Tailwind CSS 4 · React Router 7 · axios |
| [`context/`](./context/) | Project documentation | Markdown |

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

- The EmailJS template needs `{{to_email}}` (recipient) and `{{passcode}}`
  (code). Enable non-browser / hybrid API access for the private key.
- `npm run db:setup` is destructive: it drops and recreates all application
  tables, then applies the seed.

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev                # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000`, so the browser
only ever sees one origin and the `httpOnly` session cookie works without any
CORS configuration.

Useful frontend checks:

```bash
npm run typecheck
npm run lint
npm run build
```

### 3. Tests

```bash
cd backend
npm run test:api           # 144/144 integration checks against a real database
```

The test runner starts its own API process on port 4100, uses the seeded
accounts, creates isolated fixtures and restores the seed state afterwards.

---

## Demo accounts

All seeded accounts are pre-verified and log in directly. The login screen has
one-click buttons for the three primary demo accounts and lists the numbered
accounts as well.

| Role | Emails | Password |
|---|---|---|
| Admin | `admin@hireatech.local` | `Admin@123` |
| Technician | `tech@hireatech.local`, `tech1…tech10@hireatech.local` | `Tech@123` |
| Customer | `customer@hireatech.local`, `customer1…customer10@hireatech.local` | `Customer@123` |

`tech9@hireatech.local` and `tech10@hireatech.local` are seeded as **pending**
approval, so they are ideal for demonstrating the admin approval queue. The
other nine technicians are approved and appear in public search.

**Seeded showcase data:** 10 areas, 12 categories, 61 predefined services,
155 search aliases, 11 technician profiles, 111 offered services, 198
availability cells, 36 completed bookings with 36 reviews, and 12 live
bookings (6 pending, 4 accepted, 2 in progress).

---

## What is implemented

### Authentication, accounts and email

- Customer and technician signup; admin accounts are seeded only (no public
  admin registration).
- **6-digit email verification via EmailJS** at registration: opaque
  `challenge_id`, bcrypt-hashed code, 10-minute expiry, 5-attempt limit,
  single-use consumption, 60-second resend cooldown, old-code invalidation.
- **Password reset via emailed OTP**: forgot-password and reset-password
  endpoints with OWASP account-enumeration protection — identical responses
  and timing for known/unknown addresses, no challenge id leaked, no rows
  created for unknown addresses, per-IP limits and per-code attempt limits.
- Password login for verified accounts, server-side sessions stored in the
  database, raw 256-bit token only in the `httpOnly` / `SameSite=Lax` session
  cookie (SHA-256 hash stored in `sessions`). Logout deletes the session row.
- Orphaned/expired sessions are purged hourly by a cleanup cron job.
- Passwords are bcrypt-hashed (cost 10). OTP codes are bcrypt-hashed; reset
  succeeds only once, clears the account lockout and **logs out every device**.
- Failed-password account lockout (5 attempts → 15-minute lock, `429`), plus
  per-IP rate limiting on login, registration, OTP verification/resend,
  forgot-password and reset-password endpoints.
- Signed-in users can read and update their own allowed account fields (name,
  phone, area, landmark); roles and account status are never client-editable.
- Frontend forms include a show/hide password toggle on all password fields.

### Catalog and discovery

- Public lists for active areas, categories and predefined services by
  category.
- **Ranked fuzzy + phonetic technician search** in PostgreSQL using
  `pg_trgm` and `fuzzystrmatch`:
  1. exact service / technician name
  2. service alias (`service_aliases`, e.g. “faucet fitting” → tap repair)
  3. keyword (`ILIKE`) on name, service or category
  4. phonetic match (`soundex` / `dmetaphone`, word-by-word with prefix
     handling so “wash” matches “washing”)
  5. typo-tolerant trigram similarity
- Filters for category, service, area and min/max service price; only
  `approved` + `active` technicians are returned; parameterized SQL throughout.
- Public technician profile with bio, area, categories, offered services and
  prices, visit charge, average rating / review count, weekly availability grid
  and paginated reviews.
- Frontend `/browse` keeps search and filters in the URL, shows why each card
  matched (`matched_via`, `matched_label`, `matched_service`) and pages through
  results; `/services` shows the catalog by category; the technician profile
  shows services, estimate (service price + visit charge), weekly grid, CTA to
  book and reviews.

### Customer experience

- Customer booking form pulls prices from the technician’s public profile and
  derives selectable slots from the technician’s weekly schedule, with a live
  estimate (service price + visit charge) and client-side date/slot checks
  backed by server validation.
- Bookings are created transactionally as `pending` with immutable
  `service_price_snapshot`, `visit_charge_snapshot` and `estimated_total`;
  booking creation rejects past dates, unavailable slots and inactive
  offerings/services.
- Customer “My bookings” list with URL-persisted status filters and
  pagination; booking detail shows price snapshot, customer note, status
  history timeline, contact details when permitted, cancel form and review
  form.
- Customer cancellation is allowed only while `pending` or `accepted`; every
  cancellation records who closed it and why.
- Reviews: one review per completed booking owned by the customer, 1–5 star
  rating with optional comment, immutable in the prototype; public paginated
  review list with average rating and count.
- Contact privacy: technician phone and landmark are hidden in SQL until the
  booking is `accepted`, `in_progress` or `completed`; likewise the customer’s
  phone and landmark are hidden from the technician until acceptance.
- Account settings page lets any signed-in role edit their own name, phone,
  area and landmark.

### Technician experience

- Technician dashboard (`/technician`) with stats and analytics, incoming
  pending requests and management shortcuts.
- Approval-aware UI: pending, rejected and suspended technicians see a clear
  notice; admin approval is required before appearing in search or accepting
  bookings (email verification alone is not enough).
- Job board (`/technician/jobs`) with status filters/URL state and actions
  driven by the booking state machine:
  `pending → accept / reject`, `accepted → start / cancel`,
  `in_progress → complete`.
- Profile/settings (`/technician/profile`): editable bio and visit charge,
  max 3 active categories; changing categories deactivates offerings outside
  the new selection rather than deleting them.
- Services page (`/technician/services`): add predefined services from selected
  categories with per-service prices, edit prices, deactivate/stop offering,
  reactivate; inactive offerings remain referenced by historical bookings.
- Schedule page (`/technician/schedule`): full 7-day × 4-slot weekly
  availability grid (`morning`, `noon`, `evening`, `night`), saved as a whole
  replacement.
- Technician stats: pending requests, active jobs, completed jobs, review
  count, average rating.
- Read/write endpoints for profile, categories, offerings, schedule, booking
  responses, job status transitions, cancellation of accepted bookings and
  stats.

### Admin experience

- Admin dashboard (`/admin`) with platform metrics, charts, approval queue and
  management shortcuts.
- **Corbel-style dashboard charts and metrics** shared by admin and technician
  dashboards: metric cards with mini bars/rings/sparklines, completion and
  customer-score gauges, weekly trend bars, status donuts, weekday × time-slot
  heatmaps and a 4/8/12-week range selector.
- Users management (`/admin/users`): search by name/email/phone, role and
  account-status filters, pagination, and inline active / suspended /
  deactivated status changes. Admins cannot change their own status.
- Technician approvals (`/admin/technicians`): search and approval-status
  filter, profile details (area, phone, visit charge, services, completed
  jobs, bio, decision timestamps), and **approve / reject / suspend** actions.
- Categories (`/admin/categories`): create, edit name/description, soft
  deactivate and reactivate. Deactivating a category also deactivates all of
  its services.
- Services (`/admin/services`): create within an active category, edit name,
  description and category, filter by category, soft deactivate and reactivate.
- Booking oversight (`/admin/bookings`): status tabs, technician/customer id
  and date-range filters, pagination, and administrative cancellation with a
  mandatory reason (3–500 characters). Admin cancellations record
  `cancelled_by = 'admin'` and an audit history entry.
- Dashboard stats: users by role, technicians by approval status, bookings by
  status, review count + average rating, completed jobs and completed value.

### Frontend screens and routes

| Area | Routes |
|---|---|
| Public | `/`, `/browse`, `/services`, `/technicians/:technicianId` |
| Auth | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` |
| Signed-in account | `/account` |
| Customer | `/dashboard`, `/book/new`, `/bookings/:bookingId` |
| Technician | `/technician`, `/technician/jobs`, `/technician/profile`, `/technician/services`, `/technician/schedule` |
| Admin | `/admin`, `/admin/users`, `/admin/technicians`, `/admin/categories`, `/admin/services`, `/admin/bookings` |
| Fallback | `*` → not-found page |

- Role-aware route guards and `RequireRole` boundaries; auth state is restored
  with `GET /auth/me` and every request sends credentials (`withCredentials`).
- Warm minimal design system (off-white canvas, white cards, dark ink panels,
  single orange accent, pastel icon chips, Inter Tight + Inter typography),
  responsive header/footer and mobile navigation.
- Platform timezone handling: the API returns `booking_date` as a plain
  `YYYY-MM-DD` string and timestamps are rendered in `Asia/Kathmandu`; calendar
  helpers operate on date strings so days do not drift across browser
  timezones.

### Data integrity and safety

- **15 PostgreSQL tables:** `areas`, `users`, `technician_profiles`,
  `categories`, `services`, `service_aliases`, `technician_categories`,
  `technician_services`, `technician_schedules`, `bookings`, `reviews`,
  `platform_settings`, `booking_status_history`, `sessions`, `otp_codes`.
- **Double-booking prevention** at the database level via a partial unique
  index on `(technician_id, booking_date, slot)` for live statuses
  (`pending`, `accepted`, `in_progress`); closed rows release the slot.
- Row locking (`FOR UPDATE`) + transactions for booking state changes,
  cancellations, reviews and OTP consumption.
- Configurable technician response timeout (default 120 minutes via
  `BOOKING_RESPONSE_TIMEOUT_MINUTES`, overrideable in `platform_settings`):
  enforced by a cron sweep (`*/30 * * * * *`), lazy checks on access and the
  accept path itself; expired requests record `cancelled_by = 'system'`.
- Cross-column `CHECK` constraint keeps `cancelled_by` (`customer`,
  `technician`, `admin`, `system`), `cancelled_at` and status consistent.
- `booking_status_history` audit trail, `reviews.booking_id` unique
  (one review per booking), price snapshot columns, soft deletes for catalog
  rows, `set_updated_at()` triggers, and reporting view
  `v_technician_ratings`.
- Search extensions and trigram indexes are created by `schema.sql`.
- Security middleware: Helmet, CORS with credentials, Morgan logging,
  parameterized SQL only, JSON body-size limit, uniform forgot/reset responses.

### API at a glance

**52 HTTP endpoints** (50 under `/api` plus root banner and health check).

| Module | Mount | Auth | Endpoints | Highlights |
|---|---|---|---|---|
| Auth | `/api/auth` | public + session cookie | 10 | register customer/technician, verify email, resend, login, logout, forgot/reset password, `me`, edit `me` |
| Catalog | `/api/catalog` | public | 5 | areas, categories, services by category, technician search, technician detail |
| Admin | `/api/admin` | admin | 15 | users/status, technician approvals, category CRUD, service CRUD, bookings/cancel, stats |
| Technician | `/api/technician` | technician | 14 | profile, categories, offerings, schedule, bookings/respond/status/cancel, stats |
| Bookings | `/api/bookings` | customer | 5 | create, list, detail, cancel, review |
| Reviews | `/api/reviews` | public | 1 | paginated reviews + average for a technician |

Health check: `GET /api/health` returns `database: connected` or `503`.

---

## Documentation

| File | Purpose |
|---|---|
| [`frontend/README.md`](./frontend/README.md) | Frontend setup, routes, modules, design system and auth model |
| [`context/README.md`](./context/README.md) | Backend setup, environment variables, architecture and design decisions |
| [`context/API.md`](./context/API.md) | Full endpoint contract (request bodies, responses, errors) |
| [`context/ERD.md`](./context/ERD.md) | Mermaid ER diagram and cardinalities |
| [`context/DBMS_NOTES.md`](./context/DBMS_NOTES.md) | Viva notes: normalization, transactions, locking, indexing |
| [`context/TECHNICAL.md`](./context/TECHNICAL.md) | Original technical specification + as-built notes |
| [`context/HANDOFF.md`](./context/HANDOFF.md) | Full project journal and decisions |

---

## Out of scope / known prototype limits

Not implemented (by design for the college prototype):

- Online payments, platform commission, in-app chat and notifications.
- GPS/maps/live tracking, multi-city expansion, native mobile app, job
  bidding, marketing automation and production monitoring.
- Two-step OTP **login** (login remains email + password after email
  verification; the `otp_codes` table already supports the purpose) and
  in-session password change (recovery is via forgot/reset password).
- Visit-only bookings without a predefined service.
- Technician days off (`technician_days_off`) and automatic cancellation of
  open bookings when an account is suspended.
- In-app notification table/endpoints and auto-cancellation on suspension.
- Database triggers for category/service count rules (max 3 categories and
  same-category service selection are enforced in backend logic; max 5
  services per category is not enforced).
- Numbered SQL migrations — `schema.sql` is drop-and-recreate for the
  prototype.
- Area CRUD in admin (areas are seeded) and frontend screens for areas.

# HireATech API Contract

Base path: `/api` · Content type: `application/json`

## Conventions

Success:

```json
{ "success": true, "data": { ... } }
```

Error:

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [{ "field": "email", "message": "A valid email is required" }]
  }
}
```

Authentication: server-side sessions delivered as an **httpOnly cookie**
(`hat_session`). Call `POST /auth/login` once; the browser stores the cookie and
sends it automatically (use `credentials: 'include'` on cross-origin fetches).
There is no token in the response body and no `Authorization` header.

New accounts must first prove ownership of their email with a 6-digit code sent
by EmailJS (`POST /auth/verify-email`). Only verified, active accounts can log in.

Password recovery uses the same code mechanism
(`POST /auth/forgot-password` → `POST /auth/reset-password`). Both steps answer
identically for known and unknown addresses, so neither can be used to find out
which emails are registered (OWASP account-enumeration prevention).

| Code | Meaning |
|---|---|
| `200` | OK |
| `201` | Created |
| `400` | Bad request / business rule / foreign key |
| `401` | Missing, invalid or expired session |
| `403` | Wrong role, inactive/suspended account, or suspended technician |
| `404` | Resource not found (or not owned by the caller) |
| `409` | Conflict (duplicate email, duplicate review, slot already booked) |
| `422` | Validation failed |
| `429` | Too many requests, or account temporarily locked after failed logins |
| `500` | Unexpected server error |
| `502` | Upstream email provider rejected the request |
| `503` | Database unavailable (health check only) |

Paginated responses (`GET` lists):

```json
{
  "success": true,
  "data": {
    "items": [],
    "page": 1,
    "limit": 20,
    "total": 0
  }
}
```

`page` defaults to 1, `limit` to 20, maximum 100.

---

## Health

### GET /health
`200` → `{ "status": "ok", "database": "connected" }`
`503` if PostgreSQL is unreachable.

---

## Auth

### POST /auth/register/customer

```json
{
  "full_name": "Sita Sharma",
  "email": "sita@example.com",
  "phone": "9800000000",
  "password": "secret123",
  "area_id": 1,
  "landmark": "Opposite Birtamod Durbar, blue two-storey house"
}
```

| Field | Rules |
|---|---|
| `full_name` | required, 2–120 chars |
| `email` | required, valid email, unique |
| `phone` | optional, 7–20 chars, unique |
| `password` | required, min 8 chars |
| `area_id` | optional, must exist in `areas` |
| `landmark` | optional, max 200 chars — address hint shown to the technician once the booking is accepted |

`201` → the account is created **but not yet usable**:

```json
{
  "success": true,
  "data": {
    "user": {
      "user_id": 4,
      "full_name": "Sita Sharma",
      "email": "sita@example.com",
      "role": "customer",
      "account_status": "active",
      "email_verified_at": null
    },
    "verification": {
      "required": true,
      "challenge_id": "3g5...opaque-43-char-id...",
      "expires_at": "2026-12-01T10:10:00.000Z",
      "email": "sita@example.com",
      "email_sent": true
    }
  },
  "message": "Account created. Check your email for the 6-digit verification code."
}
```

- The 6-digit code is emailed through EmailJS and is **never** returned in the
  response.
- `email_sent: false` means the provider was unavailable (or EmailJS API access
  is disabled); the account still exists and `POST /auth/resend-verification`
  can be used later.
- `409` if the email is already registered.

### POST /auth/register/technician

Same body plus optional `bio` (max 1000 chars). The response has the same
`verification` object.

Creates the user **and** `technician_profiles` row with
`approval_status = 'pending'` in one transaction. After the email is verified,
the technician still does not appear in public search until an admin approves
them.

### POST /auth/verify-email

```json
{ "challenge_id": "3g5...", "code": "482913" }
```

`200` verifies the address, sets the session cookie, and returns the same shape
as login (`user` + `session_expires_at`). The user is logged in immediately.

| Status | When |
|---|---|
| `400` | unknown challenge, wrong code, expired code, already used, or 5 wrong attempts |
| `403` | account suspended/deactivated |
| `422` | `challenge_id` missing or `code` is not exactly 6 digits |

The code is single-use, expires after 10 minutes (`OTP_EMAIL_TTL_MINUTES`) and
dies after 5 wrong attempts (`OTP_MAX_ATTEMPTS`).

### POST /auth/resend-verification

```json
{ "email": "sita@example.com" }
```

Always `200` with:

```json
{ "success": true, "message": "If the account exists and is not verified, a new code has been sent." }
```

The response is identical for unknown, already-verified and unverified accounts,
so the endpoint cannot be used to discover registered emails. A new code
invalidates the previous one (its bcrypt hash is replaced and the attempt
counter is reset). The **`challenge_id` stays the same**, so a client that
already holds it can verify the code that was just emailed — the resend
endpoint deliberately does not hand out a challenge id. Resends are throttled
to one per 60 seconds per account (`OTP_RESEND_COOLDOWN_SECONDS`).

### POST /auth/forgot-password

```json
{ "email": "sita@example.com" }
```

Always `200` with:

```json
{
  "success": true,
  "message": "If an account with that email exists, a password reset code has been sent."
}
```

**The response is identical for every email address** — known, unknown,
suspended or deactivated. This is the OWASP-recommended way to avoid account
enumeration: the endpoint cannot be used to discover which addresses are
registered.

Internally, when the account exists and is active, a 6-digit code with
`purpose = 'password_reset'` is emailed through EmailJS and stored as a bcrypt
hash. The response does **not** include a `challenge_id` (a challenge id would
reveal that the account exists); the reset step identifies the account by email
plus the emailed code.

- Resends are throttled to one per 60 s per account
  (`OTP_RESET_COOLDOWN_SECONDS`); inside that window no new code is sent, but
  the response is still the same `200`.
- The code lives for 10 minutes (`OTP_RESET_TTL_MINUTES`) and dies after 5
  wrong attempts (`OTP_MAX_ATTEMPTS`).
- Rate limited per IP (`AUTH_FORGOT_PASSWORD_LIMIT_MAX`, 10/hour).

### POST /auth/reset-password

```json
{ "email": "sita@example.com", "code": "482913", "new_password": "newSecret123" }
```

`200` → the password is replaced.

| Status | When |
|---|---|
| `400` | **every** failure: unknown email, wrong code, expired code, dead code, reused code |
| `422` | malformed body (`code` not 6 digits, `new_password` under 8 chars) |

All `400` responses carry the same message — `Invalid or expired reset code` —
so this endpoint cannot be used to probe for registered addresses either.

On success (in one transaction):

1. the new password is hashed with bcrypt and stored;
2. `failed_login_attempts` and `locked_until` are cleared;
3. **all sessions of that user are deleted**, so every logged-in device is
   logged out immediately;
4. any other outstanding reset codes are marked used.

The user then logs in normally with the new password.

### POST /auth/login

```json
{ "email": "customer@hireatech.local", "password": "Customer@123" }
```

`200` and a `Set-Cookie: hat_session=...; HttpOnly; SameSite=Lax; Path=/` header:

```json
{
  "success": true,
  "data": {
    "session_expires_at": "2026-12-07T09:00:00.000Z",
    "user": {
      "user_id": 3,
      "full_name": "Sita Sharma",
      "email": "customer@hireatech.local",
      "phone": "9800000003",
      "role": "customer",
      "area_id": 1,
      "account_status": "active",
      "technician_profile": null
    }
  }
}
```

The raw session token is only in the cookie; the database stores its SHA-256
hash. Technicians receive `technician_profile: { "approval_status": "pending|approved|rejected|suspended" }`.
`401` for unknown email or wrong password. `403` if the account is suspended or
if the email address has not been verified yet. `429` while the account is
locked after 5 failed passwords (15 minutes by default).

### POST /auth/logout

Requires the session cookie. Deletes the session row and clears the cookie, so
the old cookie is rejected on the next request. `200`.

### GET /auth/me

Requires the session cookie. Returns account fields (`full_name`, `email`,
`phone`, `landmark`, `email_verified_at`, `area_name`) and technician fields
(`bio`, `visit_charge`, `approval_status`) when applicable. This is the caller's
**own** data, so it is never gated.

### PATCH /auth/me

```json
{
  "full_name": "New Name",
  "phone": "9811111111",
  "area_id": 2,
  "landmark": "Next to the yellow temple"
}
```

All fields optional; omitted fields are unchanged. `role` and `account_status`
are never client-editable. `landmark` is how the customer tells the technician
where to come; it is only *shown to the other party* once a booking is
accepted.

---

## Catalog (public)

### GET /catalog/areas

Active localities: `area_id`, `area_name`.

### GET /catalog/categories

Active categories with `service_count`.

### GET /catalog/categories/:categoryId/services

Active predefined services for a category. `404` if the category is missing or
inactive.

### GET /catalog/technicians

Only **approved** technicians with **active** accounts are returned.

| Query param | Meaning |
|---|---|
| `q` | free-text search (see ranking below) |
| `category_id` | technician selected this category |
| `service_id` | technician offers this service |
| `area_id` | technician's area |
| `min_price` / `max_price` | offered service price range |
| `page` / `limit` | pagination |

Item fields: `technician_id`, `full_name`, `area_id`, `area_name`, `bio`,
`visit_charge`, `average_rating`, `review_count`.

#### Search ranking (`q`)

The term is matched against technician names, offered service names, selected
category names and the `service_aliases` table. Every candidate is scored and
the best one decides the technician's rank (`match_rank`, lower is better):

| `match_rank` | Match type | Example |
|---|---|---|
| 1 | exact service / technician name | `Leaking Tap Repair` |
| 2 | service alias | `faucet fitting` → *Leaking Tap Repair* |
| 3 | keyword (`ILIKE`) on name / service / category | `plumbing` |
| 4 | sounds-like (`soundex` / `dmetaphone`) | `toilett` → *Toilet Repair* |
| 5 | typo (`pg_trgm` `similarity()` / `word_similarity()`) | `tap fixtur` |

Extra fields when `q` is present: `match_rank` (1–5), `match_score` (0–1),
`matched_via` (`service` | `alias` | `category` | `technician`),
`matched_label` (the text that matched) and `matched_service` (the canonical
service name, when the match came from a service or an alias). Without `q`
these fields are `null`.

Sorted by match rank, then match score, then average rating (nulls last),
then name.

### GET /catalog/technicians/:technicianId

Approved technician only (`404` otherwise). Adds:

- `categories` — selected categories
- `services` — active offerings with `price`
- `schedule` — weekly grid
- `average_rating`, `review_count`

---

## Admin (session + role `admin`)

### GET /admin/users

Filters: `role` (`customer|technician|admin`), `status`
(`active|suspended|deactivated`), `q` (name/email/phone), `page`, `limit`.
Includes `area_name`, the `landmark` and the technician `approval_status`.
Admins keep full access to the contact details — the booking screens are the
only place where privacy is enforced.

### PATCH /admin/users/:userId/status

```json
{ "status": "suspended" }
```

Allowed: `active`, `suspended`, `deactivated`. An admin cannot change their own
status (`400`). Suspended users immediately lose access (auth re-checks the DB).

### GET /admin/technicians

Filters: `approval_status` (`pending|approved|rejected|suspended`), `q`,
`page`, `limit`.

Pending technicians are listed first. Each row includes `service_count` and
`completed_jobs`.

### PATCH /admin/technicians/:technicianId/approval

```json
{ "status": "approved" }
```

Allowed: `approved`, `rejected`, `suspended`. Records `approved_by`; sets
`approved_at` only on approval. Approving makes the technician visible in search.

### GET /admin/categories

All categories, including inactive, with `service_count` and
`active_service_count`.

### POST /admin/categories

```json
{ "category_name": "Plumbing", "description": "Pipes and water fittings" }
```

`409` if the name already exists.

### PATCH /admin/categories/:categoryId

```json
{ "category_name": "Plumbing & Water", "description": "...", "is_active": true }
```

All fields optional.

### DELETE /admin/categories/:categoryId

Soft delete: sets `is_active = false` and deactivates all its services.
Historical bookings keep their references. Returns `{ category_id, is_active: false }`.

### GET /admin/services

Optional `category_id` filter. Returns active and inactive services.

### POST /admin/services

```json
{ "category_id": 1, "service_name": "Leaking Tap Repair", "description": "..." }
```

`400` if the category is missing or inactive. `409` on duplicate
`(category_id, service_name)`.

### PATCH /admin/services/:serviceId

```json
{ "service_name": "Tap Repair", "description": "...", "is_active": true }
```

All fields optional.

### DELETE /admin/services/:serviceId

Soft delete (`is_active = false`).

### GET /admin/bookings

Filters: `status`, `technician_id`, `customer_id`, `from`, `to` (dates),
`page`, `limit`.

Rows include customer/technician names, service, category, totals and timestamps,
plus `cancellation_reason`, `cancelled_by` and `cancelled_at`.

### PATCH /admin/bookings/:bookingId/cancel

```json
{ "reason": "Customer requested cancellation by phone" }
```

`reason` is required (3–500 chars). Only `pending`, `accepted` or `in_progress`
bookings can be cancelled. Uses row locking, sets `cancelled_at`,
`cancelled_by = "admin"`, and writes a `booking_status_history` row with the
admin id and reason.

### GET /admin/stats

```json
{
  "users_by_role": { "customer": 1, "technician": 1, "admin": 1 },
  "technicians_by_status": { "approved": 1 },
  "bookings_by_status": {},
  "reviews": { "review_count": 0, "average_rating": 0 },
  "completed": { "completed_jobs": 0, "completed_value": "0.00" }
}
```

---

## Technician (session + role `technician`)

### GET /technician/profile

Own profile regardless of approval status, including categories, all offerings
(active and inactive), schedule, rating and review count.

### PATCH /technician/profile

```json
{ "bio": "8 years of experience", "visit_charge": 250 }
```

Both optional. `visit_charge >= 0`. Name/phone/area are edited through
`PATCH /auth/me`.

### PUT /technician/categories

```json
{ "category_ids": [1, 2] }
```

- Maximum **3** categories (`422` beyond that).
- All ids must exist and be active (`400`).
- Replaces the current selection in a transaction.
- Offerings outside the new selection are deactivated, not deleted.

### GET /technician/services

All own offerings, including inactive, with category and service names.

### POST /technician/services

```json
{ "service_id": 4, "price": 1200 }
```

- The service must be active and belong to one of the technician's selected
  categories (`400` otherwise) — technicians cannot invent service names.
- Re-adding an existing offering updates its price and reactivates it.

### PATCH /technician/services/:technicianServiceId

```json
{ "price": 1100, "is_active": true }
```

Ownership enforced (`404` if not theirs).

### DELETE /technician/services/:technicianServiceId

Soft delete (`is_active = false`).

### GET /technician/schedule

Weekly grid: `schedule_id`, `day_of_week` (1 = Monday … 7 = Sunday), `slot`,
`is_available`.

### PUT /technician/schedule

Replaces the entire grid:

```json
{
  "schedule": [
    { "day_of_week": 1, "slot": "morning", "is_available": true },
    { "day_of_week": 1, "slot": "noon", "is_available": false },
    { "day_of_week": 2, "slot": "evening", "is_available": true }
  ]
}
```

Slots: `morning`, `noon`, `evening`, `night`. Duplicate day/slot entries are
rejected (`400`); invalid slots or days fail validation (`422`).

### GET /technician/bookings

Filters: `status`, `page`, `limit`. Includes customer name, service, category,
snapshots, totals, timestamps, `cancelled_by` / `cancelled_at` /
`cancellation_reason` for closed bookings, and `review_id` when reviewed.

`customer_phone` and `customer_landmark` are `null` until the booking is
`accepted` — see [contact privacy](#contact-privacy).

### PATCH /technician/bookings/:bookingId/respond

```json
{ "action": "accept" }
```

`action`: `accept` or `reject`. Only `pending` requests can be answered, and the
technician's profile must be `approved`. Uses `FOR UPDATE` so the customer cannot
cancel at the same instant.

- `200` → booking now `accepted` / `rejected`
- `400` → already answered or wrong status
- `403` → technician account not approved
- `409` → the response window had already expired (booking is marked `expired`)

### PATCH /technician/bookings/:bookingId/status

```json
{ "action": "start" }
```

`start`: `accepted → in_progress` (sets `started_at`).
`complete`: `in_progress → completed` (sets `completed_at`).

Any other source status returns `400`. Both transitions write history.

### PATCH /technician/bookings/:bookingId/cancel

```json
{ "reason": "Not available on that day" }
```

`reason` optional (3–500 chars when provided), default
`"Cancelled by technician"`.

- Allowed only while the booking is `accepted`; `400` for every other status
  (a `pending` request is answered with `respond`, an `in_progress` job can only
  be cancelled by an admin).
- Sets `cancelled_at`, `cancelled_by = "technician"`, writes history and frees
  the slot.

### GET /technician/stats

```json
{
  "pending_requests": 0,
  "active_jobs": 0,
  "completed_jobs": 0,
  "review_count": 0,
  "average_rating": null
}
```

---

## Bookings (session + role `customer`)

> **`booking_date` is always a plain `YYYY-MM-DD` string.** The column is a
> PostgreSQL `DATE` — a calendar day, not an instant — so every endpoint that
> returns a booking renders it with `TO_CHAR(booking_date, 'YYYY-MM-DD')`.
> (Without that, the pg driver would turn it into a JavaScript `Date` at the
> server's local midnight and the day would shift whenever the server timezone
> changes. This applies to `GET /bookings`, `GET /bookings/:bookingId`,
> `GET /technician/bookings` and `GET /admin/bookings` alike.)

### POST /bookings

```json
{
  "technician_service_id": 5,
  "booking_date": "2026-12-01",
  "slot": "morning",
  "customer_note": "Please bring a ladder"
}
```

Validation and rules:

- `booking_date` must be `YYYY-MM-DD` and not in the past (`400`).
- `slot` must be `morning|noon|evening|night`.
- The offering must exist, be active, and belong to an approved, active technician.
- The technician must have an available schedule entry for that ISO weekday + slot
  (`400` otherwise).
- `service_price_snapshot` and `visit_charge_snapshot` are captured at creation;
  `estimated_total = service + visit`.
- `expires_at` = now + configured response timeout.
- Runs in a transaction; the partial unique index rejects a second live booking
  for the same technician/date/slot with `409`.
- Writes a `pending` row to `booking_status_history`.

`201` → full booking detail.

### GET /bookings

Own bookings, newest first. Filters: `status`, `page`, `limit`. Runs an expiry
sweep first so results are never stale.

`technician_phone` and `technician_landmark` are `null` until the booking is
`accepted` — see [contact privacy](#contact-privacy).

### GET /bookings/:bookingId

Own booking only (`404` otherwise). Applies lazy expiry, and includes a
`history` array (`old_status`, `new_status`, `reason`, `changed_at`).

### PATCH /bookings/:bookingId/cancel

```json
{ "reason": "Plans changed" }
```

`reason` optional (3–500 chars when provided).

- Allowed only while `pending` or `accepted`; `400` for `in_progress`,
  `completed`, `cancelled`, `rejected`, `expired`.
- Sets `cancelled_at`, `cancellation_reason`, `cancelled_by = "customer"`,
  writes history, and frees the slot.
- Expired pending bookings are expired first, then rejected.

#### `cancelled_by`

Every booking that is closed carries the actor that closed it:

| `cancelled_by` | Meaning |
|---|---|
| `customer` | the customer cancelled it (`PATCH /bookings/:id/cancel`) |
| `technician` | the technician cancelled an accepted job (`PATCH /technician/bookings/:id/cancel`) |
| `admin` | an admin cancelled it (`PATCH /admin/bookings/:id/cancel`) |
| `system` | nobody acted — the response timeout expired the booking (or an automatic cancellation such as a day off) |

The column is `NULL` while the booking is still live (`pending`, `accepted`,
`in_progress`, `completed`, `rejected`); a database `CHECK` constraint keeps
that invariant, so a cancelled booking can never be missing its actor.

#### Contact privacy

The phone number and the landmark are **only** returned once the booking is
`accepted`, `in_progress` or `completed`. The check lives in the SQL query
itself, so the frontend never receives them early:

```sql
CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
     THEN tu.phone ELSE NULL END AS technician_phone
```

| Response field | Owner | Revealed when |
|---|---|---|
| `technician_phone`, `technician_landmark` | customer booking list/detail | booking accepted / in progress / completed |
| `customer_phone`, `customer_landmark` | technician booking list | booking accepted / in progress / completed |

While the booking is still `pending` (or was `rejected`), both fields are
`null` — the customer cannot phone a technician who has not accepted yet, and
the technician cannot phone a customer before accepting.

`GET /auth/me` and `PATCH /auth/me` always return the caller's **own** phone
and landmark; that is not gated. Admin user lists keep full access.

### POST /bookings/:bookingId/review

```json
{ "rating": 5, "comment": "Fast and professional" }
```

- Booking must belong to the customer and be `completed` (`400` otherwise).
- `rating` integer 1–5 (`422` otherwise); `comment` optional, max 2000.
- One review per booking (`409` on duplicate).
- Reviews are immutable: no edit/delete endpoints.

`201` → `review_id`, `booking_id`, `rating`, `comment`, `created_at`.

---

## Reviews (public)

### GET /reviews/technician/:technicianId

Paginated (`page`, `limit`) list of reviews, newest first:

```json
{
  "items": [
    {
      "review_id": 1,
      "rating": 5,
      "comment": "Fast and professional",
      "created_at": "2026-11-28T...",
      "customer_name": "Sita Sharma",
      "service_name": "Leaking Tap Repair"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 1,
  "average_rating": 5,
  "review_count": 1
}
```

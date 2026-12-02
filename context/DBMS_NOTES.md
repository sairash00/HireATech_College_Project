# DBMS Notes (for the report / viva)

## Entities and relationships

| Relationship | Cardinality | Implementation |
|---|---|---|
| area — user | 1:N | `users.area_id` FK |
| user — technician profile | 1:1 | `technician_profiles.technician_id` PK/FK |
| category — service | 1:N | `services.category_id` FK |
| service — alias | 1:N | `service_aliases.service_id` FK |
| technician — category | M:N | `technician_categories` junction |
| technician — service | M:N + attribute | `technician_services` junction with `price` |
| technician — schedule | 1:N | unique `(technician_id, day_of_week, slot)` |
| customer — booking | 1:N | `bookings.customer_id` |
| technician — booking | 1:N | `bookings.technician_id` |
| booking — review | 1:1 | `reviews.booking_id UNIQUE` |
| booking — status history | 1:N | `booking_status_history.booking_id` |
| user — session | 1:N | `sessions.user_id` (cascade delete) |
| user — OTP code | 1:N | `otp_codes.user_id` (cascade delete) |

## Constraints to point at

- **PK / FK** everywhere; `ON DELETE` behaviour chosen deliberately
  (CASCADE for dependent profile/catalog links, RESTRICT for bookings/reviews
  so financial history cannot vanish).
- **UNIQUE**: email, phone, area name, category name, `(category_id, service_name)`,
  `(technician_id, service_id)`, `(technician_id, day_of_week, slot)`,
  `(service_id, alias)`, `reviews.booking_id`, `sessions.token_hash`,
  `otp_codes.challenge_hash`.
- **CHECK**: role, account status, approval status, booking status, slot,
  day 1–7, rating 1–5, non-negative prices, non-negative failed login count,
  `bookings.cancelled_by` actor and the status/actor consistency rule.
- **Partial unique index** for double-booking — the interesting one.
- **Security by hashing**: `users.password_hash` is bcrypt; `sessions.token_hash`
  is SHA-256 of the random cookie token (the raw token is never stored);
  `otp_codes.code_hash` is bcrypt of the 6-digit code and
  `otp_codes.challenge_hash` is SHA-256 of the public challenge id.

## Normalization

- `users` holds shared identity fields; technician-only fields are split into
  `technician_profiles` (1:1), avoiding nullable columns for customers/admins.
- `users.landmark` (free-text address hint) is nullable because most users do
  not fill it in; it is only revealed to the other party of a booking after
  acceptance.
- Categories and services are separated; service names are not duplicated per
  technician — the junction table stores only the relationship + price.
- Booking snapshots are an intentional, documented denormalization: historical
  totals must not change when prices change.
- Areas are a lookup table rather than free-text to prevent inconsistent locality
  strings.

## Transactions

`backend/src/config/db.js` exposes `withTransaction(fn)`. Used for:

- technician registration (user + profile atomically),
- customer/technician registration + first verification code (user + `otp_codes`
  atomically),
- booking creation (price lookup + insert + status history),
- expiry sweep (status update + audit rows),
- any multi-table admin operation.

## Double booking (the viva question)

> "Why not just check availability with a SELECT?"

Two customers can both SELECT "free" at the same time and both INSERT. A
frontend or app-level check is a race condition. The database must enforce it:

```sql
CREATE UNIQUE INDEX uq_bookings_active_slot
  ON bookings (technician_id, booking_date, slot)
  WHERE status IN ('pending', 'accepted', 'in_progress');
```

The second concurrent insert fails with SQLSTATE `23505`, which the API maps to
HTTP 409. The partial predicate is what lets cancelled/rejected/expired bookings
release the slot while still forbidding two live bookings.

## Timeout design

- Timeout length is a setting, not a hard-coded number in code.
- `expires_at` is computed on insert.
- Cron sweep handles the bulk case; lazy check handles read freshness.
- Both paths write to `booking_status_history` for auditability.

## Indexes

- FK columns used in joins/filters: `users.area_id`, `services.category_id`,
  `technician_services.*`, `bookings.customer_id`, `bookings.technician_id`,
  `reviews.technician_id`, `booking_status_history.booking_id`.
- Partial index on pending expiry for the cron query.
- Partial unique index for slot locking.
- `sessions.token_hash` is UNIQUE (login lookup is a single index probe) plus
  `sessions.user_id` and `sessions.expires_at` for cleanup.
- GIN trigram indexes `idx_services_name_trgm` and `idx_service_aliases_alias_trgm`
  back the typo-tolerant search (`gin_trgm_ops`).

## Search engine (pg_trgm + fuzzystrmatch)

Two PostgreSQL extensions are enabled in `backend/database/schema.sql`:

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;       -- similarity(), word_similarity()
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch; -- soundex(), dmetaphone()
```

The public technician search scores every candidate string a technician can be
found by — technician name, offered service names, selected category names and
`service_aliases` — and keeps the strongest one:

| Rank | Rule | PostgreSQL feature |
|---|---|---|
| 1 | exact service / technician name | `lower(label) = term` |
| 2 | service alias | `service_aliases.alias` + `ILIKE` |
| 3 | keyword | `ILIKE '%term%'` |
| 4 | sounds-like | `soundex()` / `dmetaphone()` per word (prefix-tolerant) |
| 5 | typo | `similarity() >= 0.30` or `word_similarity() >= 0.60` |

Two details worth mentioning in the viva:

- **Phonetic matching is per word, not per phrase.** `soundex('Leaking Tap Repair')`
  only reflects the first word, so the query splits both sides into words and
  compares them one by one; every word of the search term must sound like some
  word of the candidate.
- **Truncated-prefix comparison** makes inflections work: `soundex('wash')` =
  `W200` but `soundex('washing')` = `W252`, while `soundex(left('washing', 4))` =
  `W200`, so "wash" still finds "Washing Machine Repair".

The whole term is always bound as a parameter (`$1`), so a search string is
never concatenated into SQL.

## Session security
- Login generates a random 256-bit token, stores only its SHA-256 hash, and sends
  the token as an `httpOnly`, `SameSite=Lax` cookie (Secure in production).
- Every authenticated request joins `sessions` to `users`; logout deletes the row,
  so revocation is immediate. Expired rows are deleted lazily and by an hourly job.
- Five failed passwords set `users.locked_until` (15 minutes); login and register
  endpoints also have per-IP rate limits.

## Email verification (`otp_codes`)

Registration proves email ownership before the account can log in:

1. `INSERT INTO users` and `INSERT INTO otp_codes` run in **one transaction**, so
   an account can never exist without a usable code.
2. Two hashes are stored: `challenge_hash` = SHA-256 of the random
   `challenge_id` returned to the client, and `code_hash` = bcrypt of the
   6-digit code. Neither the code nor the challenge id can be read from a
   database dump.
3. Verification is a conditional update:
   `UPDATE otp_codes SET used_at = now() WHERE otp_id = $1 AND used_at IS NULL
   AND expires_at > now()`. If no row is updated, the code was already used or
   expired — two simultaneous verifications cannot both succeed.
4. A wrong code runs a single atomic
   `UPDATE ... SET attempts = attempts + 1, used_at = CASE WHEN attempts + 1 >=
   max_attempts THEN now() END`, so 5 wrong tries burn the code.
5. Resending marks the previous unused rows `used_at = now()` before inserting
   the new one; a partial index on `(expires_at) WHERE used_at IS NULL` keeps
   the cleanup query cheap.

`users.email_verified_at` is the single source of truth for "this address is
proven": login checks it after the password, and `/auth/me` returns it.

## Password reset without account enumeration

The same `otp_codes` table serves password recovery with
`purpose = 'password_reset'`. The difference from email verification is that
**no challenge id is handed out**, because a challenge id would itself reveal
that an account exists. The reset step therefore identifies the account by
email and looks up its newest unused reset code
(`findActiveForUser`, one row per account because `issue()` invalidates the
previous codes of the same purpose).

Defences against enumeration, all enforced in the service layer:

- `POST /auth/forgot-password` returns one fixed message for every address;
- no `otp_codes` row is written for an unknown address;
- a dummy bcrypt comparison runs when the address is unknown, so the response
  time does not differ;
- `POST /auth/reset-password` answers every failure — unknown email, wrong
  code, expired code, dead code — with the same `400` string;
- a successful reset runs in one transaction: new bcrypt hash, cleared
  `failed_login_attempts` / `locked_until`, `DELETE FROM sessions WHERE
  user_id = $1` (every device is logged out) and all other reset codes are
  marked used.

## Who closed the booking (`cancelled_by`)

A booking can end because of an action or because of a timeout, so the actor is
stored explicitly instead of being guessed from `booking_status_history`:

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

The second constraint is the interesting one: it is a *cross-column* check, so
the database itself refuses a cancelled booking without an actor and refuses a
live booking that claims one. Every `UPDATE` that closes a booking has to set
`cancelled_by`, `cancelled_at` and the reason together — that is why the expiry
sweep records `system` instead of silently flipping the status.

## Contact privacy in SQL

The phone number and the landmark are shared only after the booking is
`accepted`. The rule is implemented **inside the query**, not in JavaScript:

```sql
CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
     THEN tu.phone ELSE NULL END AS technician_phone,
CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
     THEN tu.landmark ELSE NULL END AS technician_landmark
```

Why in SQL rather than in the service layer:

- the column is never selected, so no later `if` can forget to hide it;
- one rule covers every consumer of the row (list, detail, future reports);
- the same expression can be reused in a view or a report.

`GET /auth/me` is not gated (it is the caller's own data) and the admin
screens keep full access, because the platform operator has to be able to call
both sides.

## View

`v_technician_ratings` aggregates review count and average rating per
technician with `LEFT JOIN` + `GROUP BY`, demonstrating that aggregates can be
encapsulated and reused by dashboards.

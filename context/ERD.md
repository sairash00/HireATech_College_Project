# ER Diagram

Text-based ERD (renders on GitHub, VS Code, and most Markdown viewers).
Source of truth for columns/constraints remains
[`backend/database/schema.sql`](../backend/database/schema.sql).

```mermaid
erDiagram
    AREAS {
        int area_id PK
        varchar area_name UK
        boolean is_active
    }

    USERS {
        int user_id PK
        varchar full_name
        varchar email UK
        varchar phone UK
        varchar landmark "address hint, revealed after acceptance"
        text password_hash
        varchar role "customer|technician|admin"
        int area_id FK
        varchar account_status
        timestamptz email_verified_at "NULL until the emailed code is confirmed"
        int failed_login_attempts
        timestamptz locked_until
        timestamptz created_at
        timestamptz updated_at
    }

    TECHNICIAN_PROFILES {
        int technician_id PK,FK
        text bio
        numeric visit_charge
        varchar approval_status
        int approved_by FK
        timestamptz approved_at
    }

    CATEGORIES {
        int category_id PK
        varchar category_name UK
        text description
        boolean is_active
    }

    SERVICES {
        int service_id PK
        int category_id FK
        varchar service_name
        text description
        boolean is_active
    }

    SERVICE_ALIASES {
        int alias_id PK
        int service_id FK
        varchar alias
        timestamptz created_at
    }

    TECHNICIAN_CATEGORIES {
        int technician_id PK,FK
        int category_id PK,FK
    }

    TECHNICIAN_SERVICES {
        int technician_service_id PK
        int technician_id FK
        int service_id FK
        numeric price
        boolean is_active
    }

    TECHNICIAN_SCHEDULES {
        int schedule_id PK
        int technician_id FK
        smallint day_of_week "1-7"
        varchar slot "morning|noon|evening|night"
        boolean is_available
    }

    BOOKINGS {
        int booking_id PK
        int customer_id FK
        int technician_id FK
        int technician_service_id FK
        date booking_date
        varchar slot
        numeric service_price_snapshot
        numeric visit_charge_snapshot
        numeric estimated_total
        varchar status
        text customer_note
        timestamptz expires_at
        timestamptz responded_at
        timestamptz started_at
        timestamptz completed_at
        timestamptz cancelled_at
        text cancellation_reason
        varchar cancelled_by "customer|technician|admin|system"
    }

    REVIEWS {
        int review_id PK
        int booking_id FK,UK
        int customer_id FK
        int technician_id FK
        smallint rating "1-5"
        text comment
    }

    PLATFORM_SETTINGS {
        varchar setting_key PK
        text setting_value
        text description
    }

    BOOKING_STATUS_HISTORY {
        int history_id PK
        int booking_id FK
        int changed_by FK
        varchar old_status
        varchar new_status
        text reason
        timestamptz changed_at
    }

    SESSIONS {
        uuid session_id PK
        int user_id FK
        char token_hash UK "SHA-256 of cookie token"
        text user_agent
        varchar ip_address
        timestamptz expires_at
        timestamptz created_at
    }

    OTP_CODES {
        int otp_id PK
        int user_id FK
        varchar purpose "email_verification|login|password_reset"
        char challenge_hash UK "SHA-256 of the public challenge id"
        text code_hash "bcrypt hash of the 6-digit code"
        timestamptz expires_at
        smallint attempts
        smallint max_attempts
        timestamptz used_at
        timestamptz created_at
    }

    AREAS ||--o{ USERS : "users.area_id"
    USERS ||--o{ SESSIONS : "login sessions"
    USERS ||--o{ OTP_CODES : "one-time codes"
    USERS ||--o| TECHNICIAN_PROFILES : "1:1 profile"
    USERS ||--o{ BOOKING_STATUS_HISTORY : "changed_by"
    USERS ||--o{ BOOKINGS : "customer_id"
    USERS ||--o{ REVIEWS : "customer_id"

    CATEGORIES ||--o{ SERVICES : "contains"
    CATEGORIES ||--o{ TECHNICIAN_CATEGORIES : "selected"
    SERVICES ||--o{ SERVICE_ALIASES : "also known as"
    TECHNICIAN_PROFILES ||--o{ TECHNICIAN_CATEGORIES : "selects (max 3)"
    TECHNICIAN_PROFILES ||--o{ TECHNICIAN_SERVICES : "offers"
    SERVICES ||--o{ TECHNICIAN_SERVICES : "offered as"

    TECHNICIAN_PROFILES ||--o{ TECHNICIAN_SCHEDULES : "weekly grid"
    TECHNICIAN_PROFILES ||--o{ BOOKINGS : "assigned jobs"
    TECHNICIAN_PROFILES ||--o{ REVIEWS : "receives"
    TECHNICIAN_SERVICES ||--o{ BOOKINGS : "booked offering"

    BOOKINGS ||--o| REVIEWS : "one review per booking"
    BOOKINGS ||--o{ BOOKING_STATUS_HISTORY : "audit trail"
```

## Cardinality summary

| Relationship | Cardinality |
|---|---|
| area → users | 1:N |
| user → technician_profile | 1:1 |
| user → session | 1:N (deleted on logout/expiry) |
| user → otp_code | 1:N (old codes are invalidated, never reused) |
| category → service | 1:N |
| service → alias | 1:N (`service_aliases`, search words) |
| technician ↔ category | M:N (junction `technician_categories`, max 3 by backend rule) |
| technician ↔ service | M:N + `price` attribute (junction `technician_services`) |
| technician → schedule | 1:N (unique day × slot) |
| customer → booking | 1:N |
| technician → booking | 1:N |
| booking → review | 1:1 (`reviews.booking_id UNIQUE`) |
| booking → status history | 1:N |

## Design notes

- **Snapshot columns** on `bookings` intentionally denormalize price at booking time.
- **Partial unique index** `uq_bookings_active_slot` is the concurrency guard; it is
  not expressible in the diagram but lives in `schema.sql`.
- **Soft deletes** (`is_active`) on categories/services preserve historical bookings.
- `ON DELETE RESTRICT` on booking/review references prevents losing financial history.
- `booking_status_history.changed_by` is nullable so the timeout sweep (system action)
  can be recorded without a user.
- `sessions` stores only the SHA-256 hash of the cookie token; the raw token never
  reaches the database. Sessions cascade-delete with the user and are purged hourly.
- `otp_codes` stores two hashes: the public `challenge_id` as SHA-256 and the
  6-digit code as bcrypt. A row is single-use (`used_at`), expires
  (`expires_at`) and dies after `max_attempts` wrong tries. Asking for a new code
  marks the previous ones used, so only the newest code can ever work.
- `users.email_verified_at` stays `NULL` until the code is confirmed; login
  refuses unverified accounts even when the password is correct.
- `otp_codes.purpose` distinguishes the flows: `email_verification` (signup),
  `password_reset` (recovery) and `login` (reserved for a future two-step
  login). Each purpose has its own lifetime and cooldown.
- `service_aliases` maps alternative customer wording to the official service name
  (`faucet fitting` → *Bathroom Fitting Installation*). It is searched with the same
  keyword / trigram / phonetic rules as `services.service_name` and is backed by a
  GIN trigram index.
- `bookings.cancelled_by` records who closed the booking (`customer`, `technician`,
  `admin`, `system`). A `CHECK` constraint ties it to the status: `cancelled` /
  `expired` bookings must name the actor, live bookings must not.
- `users.landmark` is the address hint shared with the other party of a booking.
  It is selected with a `CASE WHEN status IN ('accepted','in_progress','completed')`
  expression, so a pending booking never carries a phone number or an address.

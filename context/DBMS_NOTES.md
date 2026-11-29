# DBMS Notes (for the report / viva)

## Entities and relationships

| Relationship | Cardinality | Implementation |
|---|---|---|
| area — user | 1:N | `users.area_id` FK |
| user — technician profile | 1:1 | `technician_profiles.technician_id` PK/FK |
| category — service | 1:N | `services.category_id` FK |
| technician — category | M:N | `technician_categories` junction |
| technician — service | M:N + attribute | `technician_services` junction with `price` |
| technician — schedule | 1:N | unique `(technician_id, day_of_week, slot)` |
| customer — booking | 1:N | `bookings.customer_id` |
| technician — booking | 1:N | `bookings.technician_id` |
| booking — review | 1:1 | `reviews.booking_id UNIQUE` |
| booking — status history | 1:N | `booking_status_history.booking_id` |

## Constraints to point at

- **PK / FK** everywhere; `ON DELETE` behaviour chosen deliberately
  (CASCADE for dependent profile/catalog links, RESTRICT for bookings/reviews
  so financial history cannot vanish).
- **UNIQUE**: email, phone, area name, category name, `(category_id, service_name)`,
  `(technician_id, service_id)`, `(technician_id, day_of_week, slot)`,
  `reviews.booking_id`.
- **CHECK**: role, account status, approval status, booking status, slot,
  day 1–7, rating 1–5, non-negative prices.
- **Partial unique index** for double-booking — the interesting one.

## Normalization

- `users` holds shared identity fields; technician-only fields are split into
  `technician_profiles` (1:1), avoiding nullable columns for customers/admins.
- Categories and services are separated; service names are not duplicated per
  technician — the junction table stores only the relationship + price.
- Booking snapshots are an intentional, documented denormalization: historical
  totals must not change when prices change.
- Areas are a lookup table rather than free-text to prevent inconsistent locality
  strings.

## Transactions

`src/config/db.js` exposes `withTransaction(fn)`. Used for:

- technician registration (user + profile atomically),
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

## View

`v_technician_ratings` aggregates review count and average rating per
technician with `LEFT JOIN` + `GROUP BY`, demonstrating that aggregates can be
encapsulated and reused by dashboards.

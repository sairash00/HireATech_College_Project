'use strict';

const db = require('../../config/db');

/**
 * Flip every pending booking whose response window has passed to `expired`.
 * The unique index on active bookings only covers pending/accepted/in_progress,
 * so expiring a booking automatically releases the technician's slot.
 *
 * A timeout is a system-driven cancellation, so `cancelled_by` is set to
 * `system` and the reason is stored next to it.
 *
 * Runs inside one transaction and records an audit row per booking.
 *
 * @returns {Promise<number>} number of expired bookings
 */
async function expirePendingBookings() {
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE bookings
          SET status = 'expired',
              cancelled_at = now(),
              cancellation_reason = 'Response timeout exceeded',
              cancelled_by = 'system',
              updated_at = now()
        WHERE status = 'pending'
          AND expires_at < now()
        RETURNING booking_id`,
    );

    if (rows.length > 0) {
      const ids = rows.map((row) => row.booking_id);
      await client.query(
        `INSERT INTO booking_status_history
           (booking_id, changed_by, old_status, new_status, reason)
         SELECT b.booking_id, NULL, 'pending', 'expired', 'Response timeout exceeded'
           FROM bookings b
          WHERE b.booking_id = ANY($1::int[])`,
        [ids],
      );
    }

    return rows.length;
  });
}

/**
 * Lazy variant for read paths: expire this booking right now if due.
 * Call before returning a booking detail so the client never sees a stale
 * `pending` status just because the cron has not run yet.
 */
async function expireIfDue(bookingId, client = db) {
  const { rows } = await client.query(
    `UPDATE bookings
        SET status = 'expired',
            cancelled_at = now(),
            cancellation_reason = 'Response timeout exceeded',
            cancelled_by = 'system',
            updated_at = now()
      WHERE booking_id = $1
        AND status = 'pending'
        AND expires_at < now()
      RETURNING booking_id`,
    [bookingId],
  );

  if (rows.length > 0) {
    await client.query(
      `INSERT INTO booking_status_history
         (booking_id, changed_by, old_status, new_status, reason)
       VALUES ($1, NULL, 'pending', 'expired', 'Response timeout exceeded')`,
      [bookingId],
    );
    return true;
  }
  return false;
}

module.exports = { expirePendingBookings, expireIfDue };

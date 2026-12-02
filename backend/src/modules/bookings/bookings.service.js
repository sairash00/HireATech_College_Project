'use strict';

const db = require('../../config/db');
const env = require('../../config/env');
const HttpError = require('../../utils/httpError');
const { getPagination } = require('../../utils/pagination');
const { expirePendingBookings, expireIfDue } = require('./booking.expiry.service');

const SLOTS = ['morning', 'noon', 'evening', 'night'];
const CANCELLABLE_BY_CUSTOMER = ['pending', 'accepted'];

/**
 * Booking detail for the customer.
 *
 * Contact privacy (context/TECHNICAL.md section 6): the technician phone and
 * landmark are only revealed once the booking is accepted, in progress or
 * completed. The check lives in the SQL itself, so the frontend never receives
 * them early — there is no code path that can accidentally leak them.
 *
 * `booking_date` is a DATE column (a calendar day, not an instant). It is
 * rendered with TO_CHAR so the API always answers with a plain `YYYY-MM-DD`
 * string. Without that, the pg driver would turn it into a JavaScript Date at
 * local midnight and the day would shift whenever the server timezone does.
 */
const DETAIL_SELECT = `
  SELECT b.booking_id, b.status,
         TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date,
         b.slot,
         b.service_price_snapshot, b.visit_charge_snapshot, b.estimated_total,
         b.customer_note, b.created_at, b.expires_at,
         b.responded_at, b.started_at, b.completed_at,
         b.cancelled_at, b.cancellation_reason, b.cancelled_by,
         tu.user_id AS technician_id, tu.full_name AS technician_name,
         CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
              THEN tu.phone ELSE NULL END AS technician_phone,
         CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
              THEN tu.landmark ELSE NULL END AS technician_landmark,
         ta.area_name,
         s.service_name, c.category_name,
         (SELECT r.review_id FROM reviews r WHERE r.booking_id = b.booking_id) AS review_id
    FROM bookings b
    JOIN users tu ON tu.user_id = b.technician_id
    LEFT JOIN areas ta ON ta.area_id = tu.area_id
    JOIN technician_services ts ON ts.technician_service_id = b.technician_service_id
    JOIN services s ON s.service_id = ts.service_id
    JOIN categories c ON c.category_id = s.category_id
   WHERE b.booking_id = $1
`;

async function getTimeoutMinutes(client) {
  const { rows } = await client.query(
    `SELECT setting_value FROM platform_settings
      WHERE setting_key = 'booking_response_timeout_minutes'`,
  );
  const minutes = Number(rows[0]?.setting_value);
  return Number.isFinite(minutes) && minutes > 0 ? minutes : env.booking.responseTimeoutMinutes;
}

/**
 * Create a pending booking.
 *
 * All checks and the insert happen in one transaction. The partial unique index
 * on active bookings is the final guard against two customers grabbing the same
 * technician/date/slot; its 23505 error is translated to HTTP 409.
 */
async function createBooking(customerId, { technicianServiceId, bookingDate, slot, note }) {
  try {
    return await db.withTransaction(async (client) => {
      // 1. Resolve offering + technician + service in one query.
      const { rows } = await client.query(
        `SELECT ts.technician_service_id, ts.price, ts.is_active,
                tp.technician_id, tp.visit_charge, tp.approval_status,
                u.account_status, s.service_name, s.is_active AS service_active,
                c.is_active AS category_active
           FROM technician_services ts
           JOIN technician_profiles tp ON tp.technician_id = ts.technician_id
           JOIN users u ON u.user_id = tp.technician_id
           JOIN services s ON s.service_id = ts.service_id
           JOIN categories c ON c.category_id = s.category_id
          WHERE ts.technician_service_id = $1`,
        [technicianServiceId],
      );
      const offering = rows[0];
      if (!offering) throw HttpError.notFound('Offered service not found');
      if (!offering.is_active || !offering.service_active || !offering.category_active) {
        throw HttpError.badRequest('This service is not currently offered');
      }
      if (offering.approval_status !== 'approved' || offering.account_status !== 'active') {
        throw HttpError.badRequest('Technician is not available for bookings');
      }

      // 2. Date + slot availability.
      const dateInfo = await client.query(
        `SELECT ($1::date < CURRENT_DATE) AS is_past,
                EXTRACT(ISODOW FROM $1::date)::int AS day_of_week`,
        [bookingDate],
      );
      const { is_past: isPast, day_of_week: dayOfWeek } = dateInfo.rows[0];
      if (isPast) throw HttpError.badRequest('Booking date cannot be in the past');

      const schedule = await client.query(
        `SELECT is_available FROM technician_schedules
          WHERE technician_id = $1 AND day_of_week = $2 AND slot = $3`,
        [offering.technician_id, dayOfWeek, slot],
      );
      if (!schedule.rowCount || schedule.rows[0].is_available !== true) {
        throw HttpError.badRequest('Technician is not available for that day and time slot');
      }

      // 3. Snapshots + expiry.
      const minutes = await getTimeoutMinutes(client);
      const expiresAt = new Date(Date.now() + minutes * 60_000);
      const servicePrice = Number(offering.price);
      const visitCharge = Number(offering.visit_charge);
      const total = servicePrice + visitCharge;

      const inserted = await client.query(
        `INSERT INTO bookings
           (customer_id, technician_id, technician_service_id, booking_date, slot,
            service_price_snapshot, visit_charge_snapshot, estimated_total,
            customer_note, status, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10)
         RETURNING booking_id`,
        [
          customerId,
          offering.technician_id,
          offering.technician_service_id,
          bookingDate,
          slot,
          servicePrice,
          visitCharge,
          total,
          note || null,
          expiresAt,
        ],
      );
      const bookingId = inserted.rows[0].booking_id;

      await client.query(
        `INSERT INTO booking_status_history
           (booking_id, changed_by, old_status, new_status, reason)
         VALUES ($1, $2, NULL, 'pending', 'Booking created')`,
        [bookingId, customerId],
      );

      const detail = await client.query(DETAIL_SELECT, [bookingId]);
      return detail.rows[0];
    });
  } catch (error) {
    if (error.code === '23505') {
      throw HttpError.conflict('That technician is already booked for this date and slot');
    }
    throw error;
  }
}

async function listMyBookings(customerId, query) {
  // Sweep first so the customer never sees a stale "pending" row.
  await expirePendingBookings();

  const { page, limit, offset } = getPagination(query);
  const params = [customerId];
  const conditions = ['b.customer_id = $1'];

  if (query.status) {
    params.push(query.status);
    conditions.push(`b.status = $${params.length}`);
  }

  const limitParam = `$${params.push(limit)}`;
  const offsetParam = `$${params.push(offset)}`;

  const { rows } = await db.query(
    `SELECT b.booking_id, b.status,
            TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date,
            b.slot,
            b.service_price_snapshot, b.visit_charge_snapshot, b.estimated_total,
            b.created_at, b.expires_at,
            b.cancelled_at, b.cancelled_by, b.cancellation_reason,
            tu.user_id AS technician_id, tu.full_name AS technician_name,
            CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
                 THEN tu.phone ELSE NULL END AS technician_phone,
            CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
                 THEN tu.landmark ELSE NULL END AS technician_landmark,
            s.service_name, c.category_name,
            (SELECT r.review_id FROM reviews r WHERE r.booking_id = b.booking_id) AS review_id
       FROM bookings b
       JOIN users tu ON tu.user_id = b.technician_id
       JOIN technician_services ts ON ts.technician_service_id = b.technician_service_id
       JOIN services s ON s.service_id = ts.service_id
       JOIN categories c ON c.category_id = s.category_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY b.booking_date DESC, b.created_at DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  const count = await db.query(
    `SELECT COUNT(*)::int AS total FROM bookings b WHERE ${conditions.join(' AND ')}`,
    params.slice(0, params.length - 2),
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

async function getMyBooking(customerId, bookingId) {
  await expireIfDue(bookingId);

  const { rows } = await db.query(
    DETAIL_SELECT.replace('WHERE b.booking_id = $1', 'WHERE b.booking_id = $1 AND b.customer_id = $2'),
    [bookingId, customerId],
  );
  if (!rows[0]) throw HttpError.notFound('Booking not found');

  const history = await db.query(
    `SELECT old_status, new_status, reason, changed_at
       FROM booking_status_history
      WHERE booking_id = $1
      ORDER BY history_id`,
    [bookingId],
  );

  return { ...rows[0], history: history.rows };
}

/**
 * Customer may cancel only pending or accepted bookings.
 * Once the technician has started work, cancellation is no longer allowed.
 */
async function cancelMyBooking(customerId, bookingId, reason) {
  await expireIfDue(bookingId);

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT booking_id, status FROM bookings
        WHERE booking_id = $1 AND customer_id = $2
        FOR UPDATE`,
      [bookingId, customerId],
    );
    const booking = rows[0];
    if (!booking) throw HttpError.notFound('Booking not found');

    if (!CANCELLABLE_BY_CUSTOMER.includes(booking.status)) {
      throw HttpError.badRequest(
        `A booking in status "${booking.status}" cannot be cancelled by the customer`,
      );
    }

    const finalReason = reason || 'Cancelled by customer';
    const updated = await client.query(
      `UPDATE bookings
          SET status = 'cancelled',
              cancelled_at = now(),
              cancellation_reason = $2,
              cancelled_by = 'customer'
        WHERE booking_id = $1
        RETURNING booking_id, status, cancelled_at, cancellation_reason, cancelled_by`,
      [bookingId, finalReason],
    );

    await client.query(
      `INSERT INTO booking_status_history
         (booking_id, changed_by, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'cancelled', $4)`,
      [bookingId, customerId, booking.status, finalReason],
    );

    return updated.rows[0];
  });
}

/**
 * One review per completed booking, owned by the customer.
 */
async function createReview(customerId, bookingId, { rating, comment }) {
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT booking_id, status, technician_id
         FROM bookings
        WHERE booking_id = $1 AND customer_id = $2
        FOR UPDATE`,
      [bookingId, customerId],
    );
    const booking = rows[0];
    if (!booking) throw HttpError.notFound('Booking not found');
    if (booking.status !== 'completed') {
      throw HttpError.badRequest('Only completed bookings can be reviewed');
    }

    const existing = await client.query(
      'SELECT 1 FROM reviews WHERE booking_id = $1',
      [bookingId],
    );
    if (existing.rowCount) throw HttpError.conflict('This booking has already been reviewed');

    const inserted = await client.query(
      `INSERT INTO reviews (booking_id, customer_id, technician_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING review_id, booking_id, rating, comment, created_at`,
      [bookingId, customerId, booking.technician_id, rating, comment || null],
    );
    return inserted.rows[0];
  });
}

module.exports = {
  createBooking,
  listMyBookings,
  getMyBooking,
  cancelMyBooking,
  createReview,
};

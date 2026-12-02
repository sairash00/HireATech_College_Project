'use strict';

const db = require('../../config/db');
const HttpError = require('../../utils/httpError');
const { getPagination } = require('../../utils/pagination');

const SLOTS = ['morning', 'noon', 'evening', 'night'];
const MAX_CATEGORIES = 3;

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------
async function getProfile(technicianId) {
  const profile = await db.query(
    `SELECT u.user_id, u.full_name, u.email, u.phone, u.area_id, a.area_name,
            tp.bio, tp.visit_charge, tp.approval_status, tp.approved_at,
            (SELECT ROUND(AVG(r.rating)::numeric, 2) FROM reviews r
              WHERE r.technician_id = u.user_id) AS average_rating,
            (SELECT COUNT(*)::int FROM reviews r
              WHERE r.technician_id = u.user_id) AS review_count
       FROM users u
       JOIN technician_profiles tp ON tp.technician_id = u.user_id
       LEFT JOIN areas a ON a.area_id = u.area_id
      WHERE u.user_id = $1`,
    [technicianId],
  );
  if (!profile.rowCount) throw HttpError.notFound('Technician profile not found');

  const [categories, services, schedule] = await Promise.all([
    db.query(
      `SELECT c.category_id, c.category_name
         FROM technician_categories tc
         JOIN categories c ON c.category_id = tc.category_id
        WHERE tc.technician_id = $1
        ORDER BY c.category_name`,
      [technicianId],
    ),
    db.query(
      `SELECT ts.technician_service_id, s.service_id, s.service_name,
              c.category_id, c.category_name, ts.price, ts.is_active
         FROM technician_services ts
         JOIN services s ON s.service_id = ts.service_id
         JOIN categories c ON c.category_id = s.category_id
        WHERE ts.technician_id = $1
        ORDER BY c.category_name, s.service_name`,
      [technicianId],
    ),
    db.query(
      `SELECT schedule_id, day_of_week, slot, is_available
         FROM technician_schedules
        WHERE technician_id = $1
        ORDER BY day_of_week,
                 CASE slot WHEN 'morning' THEN 1 WHEN 'noon' THEN 2
                           WHEN 'evening' THEN 3 ELSE 4 END`,
      [technicianId],
    ),
  ]);

  return {
    ...profile.rows[0],
    categories: categories.rows,
    services: services.rows,
    schedule: schedule.rows,
  };
}

async function updateProfile(technicianId, { bio, visitCharge }) {
  const { rows } = await db.query(
    `UPDATE technician_profiles
        SET bio          = COALESCE($2, bio),
            visit_charge = COALESCE($3, visit_charge)
      WHERE technician_id = $1
      RETURNING technician_id, bio, visit_charge, approval_status`,
    [technicianId, bio ?? null, visitCharge ?? null],
  );
  if (!rows[0]) throw HttpError.notFound('Technician profile not found');
  return rows[0];
}

// ---------------------------------------------------------------------------
// Categories (max 3)
// ---------------------------------------------------------------------------
async function setCategories(technicianId, categoryIds) {
  const uniqueIds = [...new Set(categoryIds.map(Number))];

  if (uniqueIds.length > MAX_CATEGORIES) {
    throw HttpError.badRequest(`A technician may select at most ${MAX_CATEGORIES} categories`);
  }

  if (uniqueIds.length > 0) {
    const found = await db.query(
      `SELECT category_id FROM categories
        WHERE category_id = ANY($1::int[]) AND is_active = TRUE`,
      [uniqueIds],
    );
    if (found.rowCount !== uniqueIds.length) {
      throw HttpError.badRequest('One or more categories do not exist or are inactive');
    }
  }

  return db.withTransaction(async (client) => {
    await client.query('DELETE FROM technician_categories WHERE technician_id = $1', [
      technicianId,
    ]);

    for (const categoryId of uniqueIds) {
      await client.query(
        'INSERT INTO technician_categories (technician_id, category_id) VALUES ($1, $2)',
        [technicianId, categoryId],
      );
    }

    // Offerings outside the newly selected categories are deactivated, not deleted,
    // so historical bookings keep their reference.
    if (uniqueIds.length === 0) {
      await client.query(
        'UPDATE technician_services SET is_active = FALSE WHERE technician_id = $1',
        [technicianId],
      );
    } else {
      await client.query(
        `UPDATE technician_services ts
            SET is_active = FALSE
          WHERE ts.technician_id = $1
            AND ts.service_id NOT IN (
              SELECT service_id FROM services WHERE category_id = ANY($2::int[])
            )`,
        [technicianId, uniqueIds],
      );
    }

    const { rows } = await client.query(
      `SELECT c.category_id, c.category_name
         FROM technician_categories tc
         JOIN categories c ON c.category_id = tc.category_id
        WHERE tc.technician_id = $1
        ORDER BY c.category_name`,
      [technicianId],
    );
    return rows;
  });
}

// ---------------------------------------------------------------------------
// Offered services + prices
// ---------------------------------------------------------------------------
async function listServices(technicianId) {
  const { rows } = await db.query(
    `SELECT ts.technician_service_id, s.service_id, s.service_name,
            c.category_id, c.category_name, ts.price, ts.is_active
       FROM technician_services ts
       JOIN services s ON s.service_id = ts.service_id
       JOIN categories c ON c.category_id = s.category_id
      WHERE ts.technician_id = $1
      ORDER BY c.category_name, s.service_name`,
    [technicianId],
  );
  return rows;
}

async function addService(technicianId, { serviceId, price }) {
  const eligible = await db.query(
    `SELECT s.service_id
       FROM services s
       JOIN technician_categories tc
         ON tc.category_id = s.category_id AND tc.technician_id = $1
      WHERE s.service_id = $2 AND s.is_active = TRUE`,
    [technicianId, serviceId],
  );
  if (!eligible.rowCount) {
    throw HttpError.badRequest(
      'Service is not available in your selected categories',
    );
  }

  const { rows } = await db.query(
    `INSERT INTO technician_services (technician_id, service_id, price)
     VALUES ($1, $2, $3)
     ON CONFLICT (technician_id, service_id)
     DO UPDATE SET price = EXCLUDED.price, is_active = TRUE
     RETURNING technician_service_id, service_id, price, is_active`,
    [technicianId, serviceId, price],
  );
  return rows[0];
}

async function updateService(technicianId, technicianServiceId, { price, isActive }) {
  const { rows } = await db.query(
    `UPDATE technician_services
        SET price     = COALESCE($3, price),
            is_active = COALESCE($4, is_active)
      WHERE technician_service_id = $1
        AND technician_id = $2
      RETURNING technician_service_id, service_id, price, is_active`,
    [technicianServiceId, technicianId, price ?? null, isActive ?? null],
  );
  if (!rows[0]) throw HttpError.notFound('Offered service not found');
  return rows[0];
}

async function removeService(technicianId, technicianServiceId) {
  const { rows } = await db.query(
    `UPDATE technician_services
        SET is_active = FALSE
      WHERE technician_service_id = $1 AND technician_id = $2
      RETURNING technician_service_id`,
    [technicianServiceId, technicianId],
  );
  if (!rows[0]) throw HttpError.notFound('Offered service not found');
  return { technician_service_id: technicianServiceId, is_active: false };
}

// ---------------------------------------------------------------------------
// Weekly schedule
// ---------------------------------------------------------------------------
async function getSchedule(technicianId) {
  const { rows } = await db.query(
    `SELECT schedule_id, day_of_week, slot, is_available
       FROM technician_schedules
      WHERE technician_id = $1
      ORDER BY day_of_week,
               CASE slot WHEN 'morning' THEN 1 WHEN 'noon' THEN 2
                         WHEN 'evening' THEN 3 ELSE 4 END`,
    [technicianId],
  );
  return rows;
}

/**
 * Replace the whole weekly grid.
 * `entries` = [{ day_of_week: 1..7, slot: 'morning', is_available: true }, ...]
 */
async function setSchedule(technicianId, entries) {
  const seen = new Set();
  for (const entry of entries) {
    const day = Number(entry.day_of_week);
    if (!Number.isInteger(day) || day < 1 || day > 7) {
      throw HttpError.badRequest('day_of_week must be an integer between 1 and 7');
    }
    if (!SLOTS.includes(entry.slot)) {
      throw HttpError.badRequest(`slot must be one of: ${SLOTS.join(', ')}`);
    }
    const key = `${day}:${entry.slot}`;
    if (seen.has(key)) {
      throw HttpError.badRequest(`Duplicate schedule entry for day ${day} / ${entry.slot}`);
    }
    seen.add(key);
  }

  return db.withTransaction(async (client) => {
    await client.query('DELETE FROM technician_schedules WHERE technician_id = $1', [
      technicianId,
    ]);

    for (const entry of entries) {
      await client.query(
        `INSERT INTO technician_schedules (technician_id, day_of_week, slot, is_available)
         VALUES ($1, $2, $3, $4)`,
        [technicianId, Number(entry.day_of_week), entry.slot, entry.is_available !== false],
      );
    }

    const { rows } = await client.query(
      `SELECT schedule_id, day_of_week, slot, is_available
         FROM technician_schedules
        WHERE technician_id = $1
        ORDER BY day_of_week,
                 CASE slot WHEN 'morning' THEN 1 WHEN 'noon' THEN 2
                           WHEN 'evening' THEN 3 ELSE 4 END`,
      [technicianId],
    );
    return rows;
  });
}

// ---------------------------------------------------------------------------
// Booking requests & job progression
// ---------------------------------------------------------------------------
async function listBookings(technicianId, query) {
  const { page, limit, offset } = getPagination(query);
  const params = [technicianId];
  const conditions = ['b.technician_id = $1'];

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
            b.customer_note, b.created_at, b.expires_at,
            b.responded_at, b.started_at, b.completed_at,
            b.cancelled_at, b.cancelled_by, b.cancellation_reason,
            cu.user_id AS customer_id, cu.full_name AS customer_name,
            -- Contact privacy (context/TECHNICAL.md section 6): phone and
            -- landmark are revealed only after the booking is accepted,
            -- in progress or completed. The gate is inside the SQL.
            CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
                 THEN cu.phone ELSE NULL END AS customer_phone,
            CASE WHEN b.status IN ('accepted', 'in_progress', 'completed')
                 THEN cu.landmark ELSE NULL END AS customer_landmark,
            s.service_name, c.category_name,
            (SELECT r.review_id FROM reviews r WHERE r.booking_id = b.booking_id) AS review_id
       FROM bookings b
       JOIN users cu ON cu.user_id = b.customer_id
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

/**
 * Accept or reject a pending request.
 * Row lock prevents the customer cancelling at the same instant.
 * If the response window already passed, the booking is expired and committed
 * before the controller returns 409.
 */
async function respondToBooking(technicianId, bookingId, action) {
  const result = await db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT b.booking_id, b.status, b.expires_at,
              (SELECT approval_status FROM technician_profiles
                WHERE technician_id = $2) AS approval_status
         FROM bookings b
        WHERE b.booking_id = $1 AND b.technician_id = $2
        FOR UPDATE`,
      [bookingId, technicianId],
    );
    const booking = rows[0];
    if (!booking) throw HttpError.notFound('Booking not found');
    if (booking.approval_status !== 'approved') {
      throw HttpError.forbidden('Your technician account is not approved to accept bookings');
    }
    if (booking.status !== 'pending') {
      throw HttpError.badRequest(`Only pending requests can be answered (current: ${booking.status})`);
    }

    if (new Date(booking.expires_at) <= new Date()) {
      await client.query(
        `UPDATE bookings
            SET status = 'expired',
                cancelled_at = now(),
                cancellation_reason = 'Response timeout exceeded',
                cancelled_by = 'system'
          WHERE booking_id = $1`,
        [bookingId],
      );
      await client.query(
        `INSERT INTO booking_status_history
           (booking_id, changed_by, old_status, new_status, reason)
         VALUES ($1, NULL, 'pending', 'expired', 'Response timeout exceeded')`,
        [bookingId],
      );
      return { expired: true };
    }

    const newStatus = action === 'accept' ? 'accepted' : 'rejected';
    const updated = await client.query(
      `UPDATE bookings
          SET status = $2::varchar,
              responded_at = now()
        WHERE booking_id = $1
        RETURNING booking_id, status, responded_at`,
      [bookingId, newStatus],
    );

    await client.query(
      `INSERT INTO booking_status_history
         (booking_id, changed_by, old_status, new_status)
       VALUES ($1, $2, 'pending', $3)`,
      [bookingId, technicianId, newStatus],
    );

    return { expired: false, booking: updated.rows[0] };
  });

  if (result.expired) {
    throw HttpError.conflict('This request has expired and can no longer be answered');
  }
  return result.booking;
}

/**
 * Technician cancellation of an accepted booking.
 *
 * Per the booking state machine the technician may cancel while the job is
 * still `accepted`; once it is `in_progress` the cancellation is an admin
 * decision. `cancelled_by` records the actor.
 */
async function cancelBooking(technicianId, bookingId, reason) {
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT booking_id, status FROM bookings
        WHERE booking_id = $1 AND technician_id = $2
        FOR UPDATE`,
      [bookingId, technicianId],
    );
    const booking = rows[0];
    if (!booking) throw HttpError.notFound('Booking not found');
    if (booking.status !== 'accepted') {
      throw HttpError.badRequest(
        `Only accepted bookings can be cancelled by the technician (current: ${booking.status})`,
      );
    }

    const finalReason = reason || 'Cancelled by technician';
    const updated = await client.query(
      `UPDATE bookings
          SET status = 'cancelled',
              cancelled_at = now(),
              cancellation_reason = $2,
              cancelled_by = 'technician'
        WHERE booking_id = $1
        RETURNING booking_id, status, cancelled_at, cancellation_reason, cancelled_by`,
      [bookingId, finalReason],
    );

    await client.query(
      `INSERT INTO booking_status_history
         (booking_id, changed_by, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'cancelled', $4)`,
      [bookingId, technicianId, booking.status, finalReason],
    );

    return updated.rows[0];
  });
}

const TRANSITIONS = {
  start: { from: 'accepted', to: 'in_progress', timestamp: 'started_at' },
  complete: { from: 'in_progress', to: 'completed', timestamp: 'completed_at' },
};

async function updateJobStatus(technicianId, bookingId, action) {
  const transition = TRANSITIONS[action];
  if (!transition) throw HttpError.badRequest('action must be start or complete');

  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `SELECT booking_id, status
         FROM bookings
        WHERE booking_id = $1 AND technician_id = $2
        FOR UPDATE`,
      [bookingId, technicianId],
    );
    const booking = rows[0];
    if (!booking) throw HttpError.notFound('Booking not found');
    if (booking.status !== transition.from) {
      throw HttpError.badRequest(
        `Cannot ${action} a booking in status "${booking.status}"`,
      );
    }

    const updated = await client.query(
      `UPDATE bookings
          SET status = $2::varchar,
              ${transition.timestamp} = now()
        WHERE booking_id = $1
        RETURNING booking_id, status, started_at, completed_at`,
      [bookingId, transition.to],
    );

    await client.query(
      `INSERT INTO booking_status_history
         (booking_id, changed_by, old_status, new_status)
       VALUES ($1, $2, $3, $4)`,
      [bookingId, technicianId, booking.status, transition.to],
    );

    return updated.rows[0];
  });
}

async function getStats(technicianId) {
  const { rows } = await db.query(
    `SELECT
       (SELECT COUNT(*)::int FROM bookings
         WHERE technician_id = $1 AND status = 'pending') AS pending_requests,
       (SELECT COUNT(*)::int FROM bookings
         WHERE technician_id = $1 AND status IN ('accepted', 'in_progress')) AS active_jobs,
       (SELECT COUNT(*)::int FROM bookings
         WHERE technician_id = $1 AND status = 'completed') AS completed_jobs,
       (SELECT COUNT(*)::int FROM reviews
         WHERE technician_id = $1) AS review_count,
       (SELECT ROUND(AVG(rating)::numeric, 2) FROM reviews
         WHERE technician_id = $1) AS average_rating`,
    [technicianId],
  );
  return rows[0];
}

module.exports = {
  getProfile,
  updateProfile,
  setCategories,
  listServices,
  addService,
  updateService,
  removeService,
  getSchedule,
  setSchedule,
  listBookings,
  respondToBooking,
  cancelBooking,
  updateJobStatus,
  getStats,
};

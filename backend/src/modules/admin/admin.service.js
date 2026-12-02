'use strict';

const db = require('../../config/db');
const HttpError = require('../../utils/httpError');
const { getPagination } = require('../../utils/pagination');

const USER_FIELDS = `
  u.user_id, u.full_name, u.email, u.phone, u.landmark, u.role, u.area_id,
  a.area_name, u.account_status, u.email_verified_at, u.created_at
`;

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
async function listUsers(query) {
  const { page, limit, offset } = getPagination(query);
  const params = [];
  const conditions = [];

  if (query.role) {
    params.push(query.role);
    conditions.push(`u.role = $${params.length}`);
  }
  if (query.status) {
    params.push(query.status);
    conditions.push(`u.account_status = $${params.length}`);
  }
  if (query.q) {
    params.push(`%${query.q.trim()}%`);
    const p = `$${params.length}`;
    conditions.push(`(u.full_name ILIKE ${p} OR u.email ILIKE ${p} OR u.phone ILIKE ${p})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const limitParam = `$${params.push(limit)}`;
  const offsetParam = `$${params.push(offset)}`;

  const { rows } = await db.query(
    `SELECT ${USER_FIELDS}, tp.approval_status
       FROM users u
       LEFT JOIN areas a ON a.area_id = u.area_id
       LEFT JOIN technician_profiles tp ON tp.technician_id = u.user_id
       ${where}
      ORDER BY u.created_at DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  const count = await db.query(
    `SELECT COUNT(*)::int AS total FROM users u ${where}`,
    params.slice(0, params.length - 2),
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

async function updateUserStatus(adminId, userId, status) {
  if (Number(userId) === Number(adminId)) {
    throw HttpError.badRequest('You cannot change your own account status');
  }

  const { rows } = await db.query(
    `UPDATE users
        SET account_status = $2
      WHERE user_id = $1
      RETURNING user_id, full_name, email, role, account_status`,
    [userId, status],
  );
  if (!rows[0]) throw HttpError.notFound('User not found');
  return rows[0];
}

// ---------------------------------------------------------------------------
// Technicians / approval
// ---------------------------------------------------------------------------
async function listTechnicians(query) {
  const { page, limit, offset } = getPagination(query);
  const params = [];
  const conditions = [];

  if (query.approval_status) {
    params.push(query.approval_status);
    conditions.push(`tp.approval_status = $${params.length}`);
  }
  if (query.q) {
    params.push(`%${query.q.trim()}%`);
    const p = `$${params.length}`;
    conditions.push(`(u.full_name ILIKE ${p} OR u.email ILIKE ${p})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const limitParam = `$${params.push(limit)}`;
  const offsetParam = `$${params.push(offset)}`;

  const { rows } = await db.query(
    `SELECT tp.technician_id, u.full_name, u.email, u.phone,
            u.area_id, a.area_name, u.account_status,
            tp.bio, tp.visit_charge, tp.approval_status,
            tp.approved_by, tp.approved_at, tp.created_at,
            (SELECT COUNT(*)::int FROM technician_services ts
              WHERE ts.technician_id = tp.technician_id AND ts.is_active) AS service_count,
            (SELECT COUNT(*)::int FROM bookings b
              WHERE b.technician_id = tp.technician_id AND b.status = 'completed') AS completed_jobs
       FROM technician_profiles tp
       JOIN users u ON u.user_id = tp.technician_id
       LEFT JOIN areas a ON a.area_id = u.area_id
       ${where}
      ORDER BY
        CASE tp.approval_status WHEN 'pending' THEN 1 ELSE 2 END,
        tp.created_at ASC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  const count = await db.query(
    `SELECT COUNT(*)::int AS total
       FROM technician_profiles tp
       JOIN users u ON u.user_id = tp.technician_id
       ${where}`,
    params.slice(0, params.length - 2),
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

/**
 * Approve / reject / suspend a technician.
 * approved_by records the deciding admin; approved_at is set only on approval.
 */
async function setTechnicianApproval(adminId, technicianId, status) {
  const { rows } = await db.query(
    `UPDATE technician_profiles
        SET approval_status = $2::varchar,
            approved_by = $3,
            approved_at = CASE WHEN $2::varchar = 'approved' THEN now() ELSE NULL END
      WHERE technician_id = $1
      RETURNING technician_id, approval_status, approved_by, approved_at`,
    [technicianId, status, adminId],
  );

  if (!rows[0]) throw HttpError.notFound('Technician not found');
  return rows[0];
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
async function listCategories() {
  const { rows } = await db.query(
    `SELECT c.category_id, c.category_name, c.description, c.is_active,
            c.created_at,
            COUNT(s.service_id)::int AS service_count,
            COUNT(s.service_id) FILTER (WHERE s.is_active)::int AS active_service_count
       FROM categories c
       LEFT JOIN services s ON s.category_id = c.category_id
      GROUP BY c.category_id
      ORDER BY c.category_name`,
  );
  return rows;
}

async function createCategory({ name, description }) {
  const { rows } = await db.query(
    `INSERT INTO categories (category_name, description)
     VALUES ($1, $2)
     RETURNING category_id, category_name, description, is_active`,
    [name, description || null],
  );
  return rows[0];
}

async function updateCategory(categoryId, { name, description, isActive }) {
  const { rows } = await db.query(
    `UPDATE categories
        SET category_name = COALESCE($2, category_name),
            description   = COALESCE($3, description),
            is_active     = COALESCE($4, is_active)
      WHERE category_id = $1
      RETURNING category_id, category_name, description, is_active`,
    [categoryId, name ?? null, description ?? null, isActive ?? null],
  );
  if (!rows[0]) throw HttpError.notFound('Category not found');
  return rows[0];
}

/**
 * Soft delete: categories referenced by historical bookings must not vanish.
 * Deactivating also deactivates its services.
 */
async function deleteCategory(categoryId) {
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE categories SET is_active = FALSE
        WHERE category_id = $1
        RETURNING category_id`,
      [categoryId],
    );
    if (!rows[0]) throw HttpError.notFound('Category not found');

    await client.query(
      `UPDATE services SET is_active = FALSE WHERE category_id = $1`,
      [categoryId],
    );
    return { category_id: categoryId, is_active: false };
  });
}

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------
async function listServices(query) {
  const params = [];
  let where = '';
  if (query.category_id) {
    params.push(Number(query.category_id));
    where = 'WHERE s.category_id = $1';
  }

  const { rows } = await db.query(
    `SELECT s.service_id, s.category_id, c.category_name, s.service_name,
            s.description, s.is_active, s.created_at
       FROM services s
       JOIN categories c ON c.category_id = s.category_id
       ${where}
      ORDER BY c.category_name, s.service_name`,
    params,
  );
  return rows;
}

async function createService({ categoryId, name, description }) {
  const category = await db.query(
    'SELECT 1 FROM categories WHERE category_id = $1 AND is_active = TRUE',
    [categoryId],
  );
  if (!category.rowCount) throw HttpError.badRequest('Category not found or inactive');

  const { rows } = await db.query(
    `INSERT INTO services (category_id, service_name, description)
     VALUES ($1, $2, $3)
     RETURNING service_id, category_id, service_name, description, is_active`,
    [categoryId, name, description || null],
  );
  return rows[0];
}

async function updateService(serviceId, { categoryId, name, description, isActive }) {
  if (categoryId) {
    const category = await db.query(
      'SELECT 1 FROM categories WHERE category_id = $1 AND is_active = TRUE',
      [categoryId],
    );
    if (!category.rowCount) throw HttpError.badRequest('Category not found or inactive');
  }

  const { rows } = await db.query(
    `UPDATE services
        SET category_id  = COALESCE($2, category_id),
            service_name = COALESCE($3, service_name),
            description  = COALESCE($4, description),
            is_active    = COALESCE($5, is_active)
      WHERE service_id = $1
      RETURNING service_id, category_id, service_name, description, is_active`,
    [serviceId, categoryId ?? null, name ?? null, description ?? null, isActive ?? null],
  );
  if (!rows[0]) throw HttpError.notFound('Service not found');
  return rows[0];
}

async function deleteService(serviceId) {
  const { rows } = await db.query(
    `UPDATE services SET is_active = FALSE
      WHERE service_id = $1
      RETURNING service_id`,
    [serviceId],
  );
  if (!rows[0]) throw HttpError.notFound('Service not found');
  return { service_id: serviceId, is_active: false };
}

// ---------------------------------------------------------------------------
// Bookings oversight
// ---------------------------------------------------------------------------
async function listBookings(query) {
  const { page, limit, offset } = getPagination(query);
  const params = [];
  const conditions = [];

  if (query.status) {
    params.push(query.status);
    conditions.push(`b.status = $${params.length}`);
  }
  if (query.technician_id) {
    params.push(Number(query.technician_id));
    conditions.push(`b.technician_id = $${params.length}`);
  }
  if (query.customer_id) {
    params.push(Number(query.customer_id));
    conditions.push(`b.customer_id = $${params.length}`);
  }
  if (query.from) {
    params.push(query.from);
    conditions.push(`b.booking_date >= $${params.length}`);
  }
  if (query.to) {
    params.push(query.to);
    conditions.push(`b.booking_date <= $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const limitParam = `$${params.push(limit)}`;
  const offsetParam = `$${params.push(offset)}`;

  const { rows } = await db.query(
    `SELECT b.booking_id, b.status,
            TO_CHAR(b.booking_date, 'YYYY-MM-DD') AS booking_date,
            b.slot,
            b.estimated_total, b.created_at, b.expires_at,
            b.cancellation_reason, b.cancelled_by, b.cancelled_at,
            cu.user_id AS customer_id, cu.full_name AS customer_name,
            tu.user_id AS technician_id, tu.full_name AS technician_name,
            s.service_name, c.category_name
       FROM bookings b
       JOIN users cu ON cu.user_id = b.customer_id
       JOIN users tu ON tu.user_id = b.technician_id
       JOIN technician_services ts ON ts.technician_service_id = b.technician_service_id
       JOIN services s ON s.service_id = ts.service_id
       JOIN categories c ON c.category_id = s.category_id
       ${where}
      ORDER BY b.created_at DESC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  const count = await db.query(
    `SELECT COUNT(*)::int AS total FROM bookings b ${where}`,
    params.slice(0, params.length - 2),
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

/**
 * Admin cancellation is always audited with the acting admin + reason.
 * Uses row locking so a technician response cannot race the cancellation.
 */
async function cancelBooking(adminId, bookingId, reason) {
  return db.withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT booking_id, status FROM bookings WHERE booking_id = $1 FOR UPDATE',
      [bookingId],
    );
    const booking = rows[0];
    if (!booking) throw HttpError.notFound('Booking not found');

    if (!['pending', 'accepted', 'in_progress'].includes(booking.status)) {
      throw HttpError.badRequest(`A ${booking.status} booking cannot be cancelled`);
    }

    const updated = await client.query(
      `UPDATE bookings
          SET status = 'cancelled',
              cancelled_at = now(),
              cancellation_reason = $2,
              cancelled_by = 'admin'
        WHERE booking_id = $1
        RETURNING booking_id, status, cancelled_at, cancellation_reason, cancelled_by`,
      [bookingId, reason],
    );

    await client.query(
      `INSERT INTO booking_status_history
         (booking_id, changed_by, old_status, new_status, reason)
       VALUES ($1, $2, $3, 'cancelled', $4)`,
      [bookingId, adminId, booking.status, reason],
    );

    return updated.rows[0];
  });
}

// ---------------------------------------------------------------------------
// Dashboard statistics
// ---------------------------------------------------------------------------
async function getStats() {
  const [roles, bookings, techs, reviews, completed] = await Promise.all([
    db.query(`SELECT role, COUNT(*)::int AS count FROM users GROUP BY role`),
    db.query(`SELECT status, COUNT(*)::int AS count FROM bookings GROUP BY status`),
    db.query(
      `SELECT approval_status, COUNT(*)::int AS count
         FROM technician_profiles GROUP BY approval_status`,
    ),
    db.query(
      `SELECT COUNT(*)::int AS review_count,
              COALESCE(ROUND(AVG(rating)::numeric, 2), 0) AS average_rating
         FROM reviews`,
    ),
    db.query(
      `SELECT COUNT(*)::int AS completed_jobs,
              COALESCE(SUM(estimated_total), 0)::numeric(12, 2) AS completed_value
         FROM bookings WHERE status = 'completed'`,
    ),
  ]);

  const toMap = (rows, key) =>
    Object.fromEntries(rows.map((row) => [row[key], row.count]));

  return {
    users_by_role: toMap(roles.rows, 'role'),
    technicians_by_status: toMap(techs.rows, 'approval_status'),
    bookings_by_status: toMap(bookings.rows, 'status'),
    reviews: reviews.rows[0],
    completed: completed.rows[0],
  };
}

module.exports = {
  listUsers,
  updateUserStatus,
  listTechnicians,
  setTechnicianApproval,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listServices,
  createService,
  updateService,
  deleteService,
  listBookings,
  cancelBooking,
  getStats,
};

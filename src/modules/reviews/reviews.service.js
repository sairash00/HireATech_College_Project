'use strict';

const db = require('../../config/db');
const { getPagination } = require('../../utils/pagination');

async function listByTechnician(technicianId, query) {
  const { page, limit, offset } = getPagination(query);

  const { rows } = await db.query(
    `SELECT r.review_id, r.rating, r.comment, r.created_at,
            u.full_name AS customer_name,
            s.service_name
       FROM reviews r
       JOIN users u ON u.user_id = r.customer_id
       JOIN bookings b ON b.booking_id = r.booking_id
       JOIN technician_services ts ON ts.technician_service_id = b.technician_service_id
       JOIN services s ON s.service_id = ts.service_id
      WHERE r.technician_id = $1
      ORDER BY r.created_at DESC
      LIMIT $2 OFFSET $3`,
    [technicianId, limit, offset],
  );

  const count = await db.query(
    'SELECT COUNT(*)::int AS total FROM reviews WHERE technician_id = $1',
    [technicianId],
  );

  const summary = await db.query(
    `SELECT COALESCE(ROUND(AVG(rating)::numeric, 2), 0) AS average_rating,
            COUNT(*)::int AS review_count
       FROM reviews WHERE technician_id = $1`,
    [technicianId],
  );

  return {
    items: rows,
    page,
    limit,
    total: count.rows[0].total,
    ...summary.rows[0],
  };
}

module.exports = { listByTechnician };

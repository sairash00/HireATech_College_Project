'use strict';

const db = require('../../config/db');
const HttpError = require('../../utils/httpError');
const { getPagination } = require('../../utils/pagination');

async function listAreas() {
  const { rows } = await db.query(
    `SELECT area_id, area_name
       FROM areas
      WHERE is_active = TRUE
      ORDER BY area_name`,
  );
  return rows;
}

async function listCategories() {
  const { rows } = await db.query(
    `SELECT c.category_id, c.category_name, c.description,
            COUNT(s.service_id) FILTER (WHERE s.is_active) AS service_count
       FROM categories c
       LEFT JOIN services s ON s.category_id = c.category_id
      WHERE c.is_active = TRUE
      GROUP BY c.category_id
      ORDER BY c.category_name`,
  );
  return rows;
}

async function listServicesByCategory(categoryId) {
  const category = await db.query(
    'SELECT category_id FROM categories WHERE category_id = $1 AND is_active = TRUE',
    [categoryId],
  );
  if (!category.rowCount) throw HttpError.notFound('Category not found');

  const { rows } = await db.query(
    `SELECT service_id, category_id, service_name, description
       FROM services
      WHERE category_id = $1 AND is_active = TRUE
      ORDER BY service_name`,
    [categoryId],
  );
  return rows;
}

/**
 * Build WHERE clauses + params for approved-technician search.
 * Every user-supplied value is passed as a bound parameter.
 */
function buildTechnicianFilters(query, params) {
  const conditions = [
    `tp.approval_status = 'approved'`,
    `u.account_status = 'active'`,
  ];

  const push = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  if (query.q) {
    const term = push(`%${query.q.trim()}%`);
    conditions.push(`(
      u.full_name ILIKE ${term}
      OR EXISTS (
        SELECT 1 FROM technician_services ts
          JOIN services s ON s.service_id = ts.service_id
         WHERE ts.technician_id = tp.technician_id AND s.service_name ILIKE ${term}
      )
      OR EXISTS (
        SELECT 1 FROM technician_categories tc
          JOIN categories c ON c.category_id = tc.category_id
         WHERE tc.technician_id = tp.technician_id AND c.category_name ILIKE ${term}
      )
    )`);
  }

  if (query.category_id) {
    const id = push(Number(query.category_id));
    conditions.push(`EXISTS (
      SELECT 1 FROM technician_categories tc
       WHERE tc.technician_id = tp.technician_id AND tc.category_id = ${id}
    )`);
  }

  if (query.service_id) {
    const id = push(Number(query.service_id));
    conditions.push(`EXISTS (
      SELECT 1 FROM technician_services ts
       WHERE ts.technician_id = tp.technician_id
         AND ts.service_id = ${id} AND ts.is_active = TRUE
    )`);
  }

  if (query.area_id) {
    const id = push(Number(query.area_id));
    conditions.push(`u.area_id = ${id}`);
  }

  if (query.min_price) {
    const price = push(Number(query.min_price));
    conditions.push(`EXISTS (
      SELECT 1 FROM technician_services ts
       WHERE ts.technician_id = tp.technician_id
         AND ts.is_active = TRUE AND ts.price >= ${price}
    )`);
  }

  if (query.max_price) {
    const price = push(Number(query.max_price));
    conditions.push(`EXISTS (
      SELECT 1 FROM technician_services ts
       WHERE ts.technician_id = tp.technician_id
         AND ts.is_active = TRUE AND ts.price <= ${price}
    )`);
  }

  return conditions;
}

async function searchTechnicians(query) {
  const { page, limit, offset } = getPagination(query);
  const params = [];
  const conditions = buildTechnicianFilters(query, params);

  const limitParam = `$${params.push(limit)}`;
  const offsetParam = `$${params.push(offset)}`;

  const { rows } = await db.query(
    `SELECT tp.technician_id,
            u.full_name,
            u.area_id,
            a.area_name,
            tp.bio,
            tp.visit_charge,
            (SELECT ROUND(AVG(r.rating)::numeric, 2)
               FROM reviews r WHERE r.technician_id = tp.technician_id) AS average_rating,
            (SELECT COUNT(*) FROM reviews r
              WHERE r.technician_id = tp.technician_id) AS review_count
       FROM technician_profiles tp
       JOIN users u ON u.user_id = tp.technician_id
       LEFT JOIN areas a ON a.area_id = u.area_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY average_rating DESC NULLS LAST, u.full_name ASC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const count = await db.query(
    `SELECT COUNT(*)::int AS total
       FROM technician_profiles tp
       JOIN users u ON u.user_id = tp.technician_id
      WHERE ${conditions.join(' AND ')}`,
    countParams,
  );

  return { items: rows, page, limit, total: count.rows[0].total };
}

async function getTechnicianById(technicianId) {
  const profile = await db.query(
    `SELECT tp.technician_id, u.full_name, u.area_id, a.area_name, tp.bio,
            tp.visit_charge, tp.approval_status,
            (SELECT ROUND(AVG(r.rating)::numeric, 2)
               FROM reviews r WHERE r.technician_id = tp.technician_id) AS average_rating,
            (SELECT COUNT(*) FROM reviews r
              WHERE r.technician_id = tp.technician_id) AS review_count
       FROM technician_profiles tp
       JOIN users u ON u.user_id = tp.technician_id
       LEFT JOIN areas a ON a.area_id = u.area_id
      WHERE tp.technician_id = $1`,
    [technicianId],
  );

  if (!profile.rowCount) throw HttpError.notFound('Technician not found');
  const technician = profile.rows[0];

  if (technician.approval_status !== 'approved') {
    throw HttpError.notFound('Technician not found');
  }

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
              c.category_id, c.category_name, ts.price
         FROM technician_services ts
         JOIN services s ON s.service_id = ts.service_id
         JOIN categories c ON c.category_id = s.category_id
        WHERE ts.technician_id = $1 AND ts.is_active = TRUE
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
    ...technician,
    categories: categories.rows,
    services: services.rows,
    schedule: schedule.rows,
  };
}

module.exports = {
  listAreas,
  listCategories,
  listServicesByCategory,
  searchTechnicians,
  getTechnicianById,
};

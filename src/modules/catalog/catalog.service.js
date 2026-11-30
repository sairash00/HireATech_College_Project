'use strict';

const db = require('../../config/db');
const HttpError = require('../../utils/httpError');
const { getPagination } = require('../../utils/pagination');

// ---------------------------------------------------------------------------
// Search tuning (context/TECHNICAL.md section 8).
// pg_trgm ships with these defaults; they are repeated here so the ranking is
// explicit and can be tuned without touching the extension config.
// ---------------------------------------------------------------------------
const TRIGRAM_THRESHOLD = 0.3; // pg_trgm.similarity_threshold
const WORD_THRESHOLD = 0.6; // pg_trgm.word_similarity_threshold

// Ranking tiers — a lower number is a stronger match.
const RANK_EXACT = 1; // exact service / technician name
const RANK_ALIAS = 2; // service alias ("faucet fitting")
const RANK_KEYWORD = 3; // keyword (ILIKE) hit on name / service / category
const RANK_PHONETIC = 4; // soundex / dmetaphone match
const RANK_TYPO = 5; // trigram similarity above the threshold

/**
 * Shared CTE for the search ranking.
 *
 * $1 is the (already trimmed) search term; it is always bound, even when the
 * caller did not pass `q`, so the same SQL works for browsing and searching.
 *
 * Every candidate string a technician can be found by is scored:
 *   technician name, offered service names, selected category names and
 *   service aliases. The best candidate decides the technician's rank.
 */
const SEARCH_CTE = `
WITH q AS (
  SELECT lower(btrim($1::text)) AS term
),
term_words AS (
  SELECT tw.word
    FROM q
    CROSS JOIN LATERAL unnest(regexp_split_to_array(q.term, '[^a-z0-9]+')) AS tw(word)
   WHERE tw.word <> ''
),
candidates AS (
  SELECT tp.technician_id,
         u.full_name              AS label,
         'technician'::text       AS source,
         NULL::int                AS service_id,
         NULL::text               AS service_name
    FROM technician_profiles tp
    JOIN users u ON u.user_id = tp.technician_id
  UNION ALL
  SELECT ts.technician_id, s.service_name, 'service', s.service_id, s.service_name
    FROM technician_services ts
    JOIN services s ON s.service_id = ts.service_id
   WHERE ts.is_active AND s.is_active
  UNION ALL
  SELECT tc.technician_id, c.category_name, 'category', NULL::int, NULL::text
    FROM technician_categories tc
    JOIN categories c ON c.category_id = tc.category_id
   WHERE c.is_active
  UNION ALL
  SELECT ts.technician_id, sa.alias, 'alias', s.service_id, s.service_name
    FROM technician_services ts
    JOIN services s ON s.service_id = ts.service_id
    JOIN service_aliases sa ON sa.service_id = s.service_id
   WHERE ts.is_active AND s.is_active
),
scored AS (
  SELECT c.technician_id,
         c.label,
         c.source,
         c.service_name,
         CASE
           WHEN c.source IN ('service', 'technician') AND lower(c.label) = q.term THEN ${RANK_EXACT}
           WHEN c.source = 'alias' AND lower(c.label) = q.term THEN ${RANK_ALIAS}
           WHEN c.source = 'alias' AND c.label ILIKE '%' || q.term || '%' THEN ${RANK_ALIAS}
           WHEN c.source <> 'alias' AND c.label ILIKE '%' || q.term || '%' THEN ${RANK_KEYWORD}
           WHEN ph.matched THEN ${RANK_PHONETIC}
           WHEN similarity(c.label, q.term) >= ${TRIGRAM_THRESHOLD}
             OR word_similarity(q.term, c.label) >= ${WORD_THRESHOLD} THEN ${RANK_TYPO}
           ELSE NULL
         END AS match_rank,
         CASE
           WHEN c.source IN ('service', 'technician') AND lower(c.label) = q.term THEN 1.0
           ELSE GREATEST(similarity(c.label, q.term), word_similarity(q.term, c.label))
         END AS match_score
    FROM candidates c
    CROSS JOIN q
    LEFT JOIN LATERAL (
      -- Sounds-like: every word of the term must sound like some word of the
      -- candidate (soundex / dmetaphone, also matching a truncated prefix so
      -- "wash" still matches "Washing").
      SELECT TRUE AS matched
       WHERE NOT EXISTS (
         SELECT 1
           FROM term_words tw
          WHERE NOT EXISTS (
            SELECT 1
              FROM unnest(regexp_split_to_array(lower(c.label), '[^a-z0-9]+')) AS cw(word)
             WHERE cw.word <> ''
               AND (
                 (soundex(tw.word) <> '' AND soundex(tw.word) = soundex(cw.word))
                 OR (soundex(tw.word) <> '' AND soundex(tw.word) = soundex(left(cw.word, length(tw.word))))
                 OR (dmetaphone(tw.word) <> '' AND dmetaphone(tw.word) = dmetaphone(cw.word))
                 OR (dmetaphone(tw.word) <> '' AND dmetaphone(tw.word) = dmetaphone(left(cw.word, length(tw.word))))
               )
          )
       )
    ) ph ON TRUE
   WHERE q.term <> ''
     AND EXISTS (SELECT 1 FROM term_words)
),
best_match AS (
  SELECT DISTINCT ON (technician_id)
         technician_id,
         match_rank,
         match_score,
         source AS matched_via,
         label AS matched_label,
         service_name AS matched_service
    FROM scored
   WHERE match_rank IS NOT NULL
   ORDER BY technician_id, match_rank ASC, match_score DESC, length(label) ASC
)
`;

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
 *
 * The free-text term (`q`) is not handled here — it is scored by the shared
 * search CTE (keyword / alias / phonetic / typo ranking).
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

  // $1 always carries the search term (empty string when `q` is absent) so the
  // ranking CTE and the plain browse path share one SQL shape.
  params.push(query.q ? String(query.q).trim() : '');

  const conditions = buildTechnicianFilters(query, params);

  const limitParam = `$${params.push(limit)}`;
  const offsetParam = `$${params.push(offset)}`;

  const { rows } = await db.query(
    `${SEARCH_CTE}
     SELECT tp.technician_id,
            u.full_name,
            u.area_id,
            a.area_name,
            tp.bio,
            tp.visit_charge,
            (SELECT ROUND(AVG(r.rating)::numeric, 2)
               FROM reviews r WHERE r.technician_id = tp.technician_id) AS average_rating,
            (SELECT COUNT(*) FROM reviews r
              WHERE r.technician_id = tp.technician_id) AS review_count,
            bm.match_rank,
            bm.match_score,
            bm.matched_via,
            bm.matched_label,
            bm.matched_service
       FROM technician_profiles tp
       JOIN users u ON u.user_id = tp.technician_id
       LEFT JOIN areas a ON a.area_id = u.area_id
      CROSS JOIN q
      LEFT JOIN best_match bm ON bm.technician_id = tp.technician_id
      WHERE ${conditions.join(' AND ')}
        AND (q.term = '' OR bm.technician_id IS NOT NULL)
      ORDER BY (CASE WHEN q.term = '' THEN 0 ELSE bm.match_rank END) ASC,
               bm.match_score DESC NULLS LAST,
               average_rating DESC NULLS LAST,
               u.full_name ASC
      LIMIT ${limitParam} OFFSET ${offsetParam}`,
    params,
  );

  const countParams = params.slice(0, params.length - 2);
  const count = await db.query(
    `${SEARCH_CTE}
     SELECT COUNT(*)::int AS total
       FROM technician_profiles tp
       JOIN users u ON u.user_id = tp.technician_id
      CROSS JOIN q
      LEFT JOIN best_match bm ON bm.technician_id = tp.technician_id
      WHERE ${conditions.join(' AND ')}
        AND (q.term = '' OR bm.technician_id IS NOT NULL)`,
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

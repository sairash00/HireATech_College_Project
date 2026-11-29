'use strict';

const MAX_LIMIT = 100;

/**
 * Parse ?page=1&limit=20 into safe SQL LIMIT/OFFSET values.
 */
function getPagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 20;
  const limit = Math.min(MAX_LIMIT, Math.max(1, rawLimit));
  return { page, limit, offset: (page - 1) * limit };
}

module.exports = { getPagination, MAX_LIMIT };

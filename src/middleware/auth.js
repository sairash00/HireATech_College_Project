'use strict';

const HttpError = require('../utils/httpError');
const { verifyToken } = require('../utils/jwt');
const db = require('../config/db');

/**
 * Require a valid `Authorization: Bearer <token>` header.
 * Re-reads the user from the DB so suspended/deleted accounts lose access
 * immediately (a JWT alone stays valid until it expires).
 */
async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw HttpError.unauthorized('Missing or malformed Authorization header');
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw HttpError.unauthorized('Invalid or expired token');
    }

    const { rows } = await db.query(
      `SELECT user_id, full_name, email, role, area_id, account_status
         FROM users
        WHERE user_id = $1`,
      [payload.sub],
    );

    const user = rows[0];
    if (!user) throw HttpError.unauthorized('Account no longer exists');
    if (user.account_status !== 'active') {
      throw HttpError.forbidden('Account is not active');
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = authenticate;

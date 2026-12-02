'use strict';

const HttpError = require('../utils/httpError');
const db = require('../config/db');
const { readSessionCookie, hashSessionToken } = require('../utils/session');

/**
 * Require a valid session cookie. Sessions live in the database, so logout,
 * expiry and account suspension take effect immediately on the next request.
 */
async function authenticate(req, _res, next) {
  try {
    const token = readSessionCookie(req);
    if (!token) {
      throw HttpError.unauthorized('Authentication required');
    }

    const { rows } = await db.query(
      `SELECT s.session_id, s.expires_at,
              u.user_id, u.full_name, u.email, u.role, u.area_id, u.account_status
         FROM sessions s
         JOIN users u ON u.user_id = s.user_id
        WHERE s.token_hash = $1`,
      [hashSessionToken(token)],
    );

    const session = rows[0];
    if (!session) {
      throw HttpError.unauthorized('Invalid or expired session');
    }

    if (new Date(session.expires_at).getTime() <= Date.now()) {
      await db.query('DELETE FROM sessions WHERE session_id = $1', [session.session_id]);
      throw HttpError.unauthorized('Invalid or expired session');
    }

    if (session.account_status !== 'active') {
      throw HttpError.forbidden('Account is not active');
    }

    req.user = {
      user_id: session.user_id,
      full_name: session.full_name,
      email: session.email,
      role: session.role,
      area_id: session.area_id,
      account_status: session.account_status,
    };
    req.sessionId = session.session_id;

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = authenticate;

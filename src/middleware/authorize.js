'use strict';

const HttpError = require('../utils/httpError');

/**
 * Route guard: authorize('admin') or authorize('technician', 'admin').
 * Must run after `authenticate`.
 */
function authorize(...allowedRoles) {
  return function guard(req, _res, next) {
    if (!req.user) {
      return next(HttpError.unauthorized());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(HttpError.forbidden('This action requires a different role'));
    }
    return next();
  };
}

module.exports = authorize;

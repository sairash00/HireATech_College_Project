'use strict';

const { validationResult } = require('express-validator');
const HttpError = require('../utils/httpError');

/**
 * Collect express-validator errors and turn them into a 422 response.
 */
function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((item) => ({
    field: item.path,
    message: item.msg,
  }));
  return next(HttpError.unprocessable('Validation failed', errors));
}

module.exports = validate;

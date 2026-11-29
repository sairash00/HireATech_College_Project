'use strict';

const env = require('../config/env');

/* eslint-disable no-unused-vars */
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // PostgreSQL error mapping -> friendly API errors.
  switch (err.code) {
    case '23505': // unique_violation
      status = 409;
      message = 'A record with these details already exists';
      break;
    case '23503': // foreign_key_violation
      status = 400;
      message = 'Related record does not exist';
      break;
    case '23514': // check_violation
      status = 400;
      message = 'A value violates a database rule';
      break;
    case '23502': // not_null_violation
      status = 400;
      message = `Missing required value: ${err.column || 'unknown column'}`;
      break;
    default:
      break;
  }

  if (status >= 500) {
    console.error('[error]', err);
    if (env.isProduction) message = 'Internal server error';
  }

  res.status(status).json({
    success: false,
    error: {
      message,
      ...(details ? { details } : {}),
      ...(env.isProduction ? {} : { code: err.code }),
    },
  });
}

module.exports = errorHandler;

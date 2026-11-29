'use strict';

/**
 * Wrap async route handlers so rejected promises reach the error middleware.
 * Express 5 handles this natively, but keeping it explicit is clearer for
 * students and protects handlers that return non-promises.
 */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;

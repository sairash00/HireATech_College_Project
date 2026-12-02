'use strict';

const HttpError = require('../utils/httpError');

function notFound(req, _res, next) {
  next(HttpError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;

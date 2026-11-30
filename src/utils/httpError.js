'use strict';

class HttpError extends Error {
  /**
   * @param {number} status HTTP status code
   * @param {string} message Safe message returned to the client
   * @param {object} [details] Optional extra payload (e.g. validation errors)
   */
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message = 'Bad request', details) {
    return new HttpError(400, message, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new HttpError(401, message);
  }

  static forbidden(message = 'You are not allowed to do this') {
    return new HttpError(403, message);
  }

  static notFound(message = 'Resource not found') {
    return new HttpError(404, message);
  }

  static conflict(message = 'Resource already exists') {
    return new HttpError(409, message);
  }

  static unprocessable(message = 'Validation failed', details) {
    return new HttpError(422, message, details);
  }

  static tooManyRequests(message = 'Too many requests. Please try again later.') {
    return new HttpError(429, message);
  }
}

module.exports = HttpError;

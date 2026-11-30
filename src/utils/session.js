'use strict';

const crypto = require('node:crypto');
const env = require('../config/env');

/**
 * Session tokens are random 256-bit values. The raw token only ever lives in
 * the httpOnly cookie; the database stores a SHA-256 hash so a database leak
 * cannot be replayed as a valid login.
 */
function createSessionToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseCookies(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    const key = part.slice(0, separator).trim();
    if (!key) continue;
    const raw = part.slice(separator + 1).trim();
    try {
      cookies[key] = decodeURIComponent(raw);
    } catch {
      cookies[key] = raw;
    }
  }
  return cookies;
}

function readSessionCookie(req) {
  return parseCookies(req.headers.cookie || '')[env.session.cookieName] || null;
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.session.secure,
    path: '/',
    maxAge: env.session.ttlHours * 60 * 60 * 1000,
  };
}

module.exports = {
  createSessionToken,
  hashSessionToken,
  parseCookies,
  readSessionCookie,
  sessionCookieOptions,
};

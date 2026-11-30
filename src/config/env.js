'use strict';

require('dotenv').config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'hireatech',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  },

  session: {
    cookieName: process.env.SESSION_COOKIE_NAME || 'hat_session',
    ttlHours: Number(process.env.SESSION_TTL_HOURS || 168),
    // Cookies are always httpOnly + SameSite=Lax; `secure` is on in production
    // and can be forced locally with COOKIE_SECURE=true when testing over HTTPS.
    secure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
  },

  auth: {
    maxFailedLogins: Number(process.env.AUTH_MAX_FAILED_LOGINS || 5),
    lockoutMinutes: Number(process.env.AUTH_LOCKOUT_MINUTES || 15),
  },

  booking: {
    responseTimeoutMinutes: Number(process.env.BOOKING_RESPONSE_TIMEOUT_MINUTES || 120),
    expiryCron: process.env.BOOKING_EXPIRY_CRON || '*/30 * * * * *',
  },
};

module.exports = env;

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

  // EmailJS REST API (https://www.emailjs.com/docs/rest-api/send/).
  // `publicKey` is the browser-style "public key" (EmailJS calls it user_id);
  // `privateKey` is the optional access token that lets the server send.
  email: {
    serviceId: process.env.EMAILJS_SERVICE_ID || '',
    templateId: process.env.EMAILJS_TEMPLATE_ID || '',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || '',
    apiUrl:
      process.env.EMAILJS_API_URL || 'https://api.emailjs.com/api/v1.0/email/send',
  },

  // One-time email codes (registration verification today, OTP login and
  // password reset later — context/TECHNICAL.md section 5).
  otp: {
    emailTtlMinutes: Number(process.env.OTP_EMAIL_TTL_MINUTES || 10),
    // Password-reset codes live a little longer (context/TECHNICAL.md §5:
    // login codes ~5 minutes, reset codes ~10).
    resetTtlMinutes: Number(process.env.OTP_RESET_TTL_MINUTES || 10),
    maxAttempts: Number(process.env.OTP_MAX_ATTEMPTS || 5),
    resendCooldownSeconds: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60),
    resetCooldownSeconds: Number(process.env.OTP_RESET_COOLDOWN_SECONDS || 60),
    // Tests pin the code so the flow can be completed without reading email.
    testCode: process.env.OTP_TEST_CODE || null,
    printToConsole: process.env.PRINT_CODES_TO_CONSOLE === 'true',
  },

  booking: {
    responseTimeoutMinutes: Number(process.env.BOOKING_RESPONSE_TIMEOUT_MINUTES || 120),
    expiryCron: process.env.BOOKING_EXPIRY_CRON || '*/30 * * * * *',
  },
};

module.exports = env;

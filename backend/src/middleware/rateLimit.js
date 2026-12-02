'use strict';

const { rateLimit } = require('express-rate-limit');

/**
 * Coarse per-IP throttling for unauthenticated auth endpoints.
 * Account-level lockout (5 failed passwords) is enforced in auth.service.js;
 * this limiter protects the endpoints themselves from brute-force floods.
 */
function buildLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Tests legitimately log in several times from the same loopback IP.
    skip: () => process.env.NODE_ENV === 'test',
    message: { success: false, error: { message } },
  });
}

const loginLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX || 50),
  message: 'Too many login attempts. Please try again later.',
});

const registerLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.AUTH_REGISTER_LIMIT_MAX || 50),
  message: 'Too many registration attempts. Please try again later.',
});

// Verify / resend endpoints. Per-code attempts (5) are enforced in the DB.
const otpLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_OTP_LIMIT_MAX || 30),
  message: 'Too many code requests. Please try again later.',
});

// Forgot password triggers an outbound email, so it gets a tight per-IP cap.
const forgotPasswordLimiter = buildLimiter({
  windowMs: 60 * 60 * 1000,
  limit: Number(process.env.AUTH_FORGOT_PASSWORD_LIMIT_MAX || 10),
  message: 'Too many password reset requests. Please try again later.',
});

// The reset endpoint is the brute-force surface for the 6-digit code.
const resetPasswordLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RESET_PASSWORD_LIMIT_MAX || 20),
  message: 'Too many password reset attempts. Please try again later.',
});

module.exports = {
  loginLimiter,
  registerLimiter,
  otpLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
};

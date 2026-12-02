'use strict';

const authService = require('./auth.service');
const env = require('../../config/env');
const { sessionCookieOptions } = require('../../utils/session');
const { sendOtpEmail } = require('../../utils/emailjs');

function verificationPayload(user, verification, delivery) {
  return {
    required: true,
    challenge_id: verification.challengeId,
    expires_at: verification.expiresAt,
    email: user.email,
    email_sent: delivery.delivered,
  };
}

async function registerCustomer(req, res) {
  const { user, verification } = await authService.registerCustomer({
    fullName: req.body.full_name,
    email: req.body.email,
    phone: req.body.phone,
    password: req.body.password,
    areaId: req.body.area_id,
    landmark: req.body.landmark,
  });

  const delivery = await sendOtpEmail({
    to: user.email,
    code: verification.code,
    purpose: 'email_verification',
  });

  res.status(201).json({
    success: true,
    data: { user, verification: verificationPayload(user, verification, delivery) },
    message: 'Account created. Check your email for the 6-digit verification code.',
  });
}

async function registerTechnician(req, res) {
  const { user, verification } = await authService.registerTechnician({
    fullName: req.body.full_name,
    email: req.body.email,
    phone: req.body.phone,
    password: req.body.password,
    areaId: req.body.area_id,
    bio: req.body.bio,
    landmark: req.body.landmark,
  });

  const delivery = await sendOtpEmail({
    to: user.email,
    code: verification.code,
    purpose: 'email_verification',
  });

  res.status(201).json({
    success: true,
    data: { user, verification: verificationPayload(user, verification, delivery) },
    message:
      'Registration received. Verify your email, then an admin must approve your account before you appear in search.',
  });
}

/**
 * Step 2 of registration: the user sends the challenge id from the signup
 * response plus the 6-digit code from the email. Success verifies the address
 * and opens a session.
 */
async function verifyEmail(req, res) {
  const { user, session } = await authService.verifyEmail({
    challengeId: req.body.challenge_id,
    code: req.body.code,
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  });

  res.cookie(env.session.cookieName, session.token, sessionCookieOptions());
  res.json({
    success: true,
    data: { user, session_expires_at: session.expiresAt },
    message: 'Email verified. You are now logged in.',
  });
}

/**
 * Same response for every address, so the endpoint cannot be used to discover
 * which emails are registered.
 */
async function resendVerification(req, res) {
  const result = await authService.resendVerification({ email: req.body.email });

  if (result.sent && result.verification) {
    await sendOtpEmail({
      to: result.user.email,
      code: result.verification.code,
      purpose: 'email_verification',
    });
  }

  res.json({
    success: true,
    message: 'If the account exists and is not verified, a new code has been sent.',
  });
}

/**
 * "I forgot my password" — step 1.
 *
 * OWASP: the response is identical for every email address, so this endpoint
 * cannot be used to discover which addresses are registered.
 */
async function forgotPassword(req, res) {
  const result = await authService.requestPasswordReset({ email: req.body.email });

  if (result.sent && result.verification) {
    await sendOtpEmail({
      to: result.user.email,
      code: result.verification.code,
      purpose: 'password_reset',
    });
  }

  res.json({
    success: true,
    message: 'If an account with that email exists, a password reset code has been sent.',
  });
}

/**
 * "I forgot my password" — step 2: submit the emailed code and the new
 * password. Every failure returns the same 400 message.
 */
async function resetPassword(req, res) {
  await authService.resetPassword({
    email: req.body.email,
    code: req.body.code,
    newPassword: req.body.new_password,
  });

  res.json({
    success: true,
    message: 'Your password has been reset. Please log in with your new password.',
  });
}

async function login(req, res) {
  const { user, session } = await authService.login({
    email: req.body.email,
    password: req.body.password,
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  });

  // The raw session token is delivered only as an httpOnly cookie.
  res.cookie(env.session.cookieName, session.token, sessionCookieOptions());
  res.json({
    success: true,
    data: { user, session_expires_at: session.expiresAt },
  });
}

/**
 * Sessions are stored server-side, so logout really revokes access:
 * the row is deleted and the browser cookie is cleared.
 */
async function logout(req, res) {
  await authService.destroySession(req.sessionId);
  res.clearCookie(env.session.cookieName, {
    ...sessionCookieOptions(),
    maxAge: undefined,
  });
  res.json({ success: true, message: 'Logged out.' });
}

async function me(req, res) {
  const user = await authService.getMe(req.user.user_id);
  res.json({ success: true, data: { user } });
}

async function updateMe(req, res) {
  const user = await authService.updateMe(req.user.user_id, {
    fullName: req.body.full_name,
    phone: req.body.phone,
    areaId: req.body.area_id,
    landmark: req.body.landmark,
  });
  res.json({ success: true, data: { user } });
}

module.exports = {
  registerCustomer,
  registerTechnician,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  login,
  logout,
  me,
  updateMe,
};

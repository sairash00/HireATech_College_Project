'use strict';

const authService = require('./auth.service');
const env = require('../../config/env');
const { sessionCookieOptions } = require('../../utils/session');

async function registerCustomer(req, res) {
  const user = await authService.registerCustomer({
    fullName: req.body.full_name,
    email: req.body.email,
    phone: req.body.phone,
    password: req.body.password,
    areaId: req.body.area_id,
    landmark: req.body.landmark,
  });
  res.status(201).json({ success: true, data: { user } });
}

async function registerTechnician(req, res) {
  const user = await authService.registerTechnician({
    fullName: req.body.full_name,
    email: req.body.email,
    phone: req.body.phone,
    password: req.body.password,
    areaId: req.body.area_id,
    bio: req.body.bio,
    landmark: req.body.landmark,
  });
  res.status(201).json({
    success: true,
    data: { user },
    message: 'Registration received. An admin must approve your account before you appear in search.',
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

module.exports = { registerCustomer, registerTechnician, login, logout, me, updateMe };

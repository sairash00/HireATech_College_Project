'use strict';

const authService = require('./auth.service');

async function registerCustomer(req, res) {
  const user = await authService.registerCustomer({
    fullName: req.body.full_name,
    email: req.body.email,
    phone: req.body.phone,
    password: req.body.password,
    areaId: req.body.area_id,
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
  });
  res.status(201).json({
    success: true,
    data: { user },
    message: 'Registration received. An admin must approve your account before you appear in search.',
  });
}

async function login(req, res) {
  const result = await authService.login({
    email: req.body.email,
    password: req.body.password,
  });
  res.json({ success: true, data: result });
}

/**
 * JWTs are stateless: the server cannot "delete" a token.
 * Logout is a client-side action (discard the token). This endpoint exists
 * so the API contract is explicit; add a token denylist later if needed.
 */
async function logout(_req, res) {
  res.json({ success: true, message: 'Logged out. Discard the token on the client.' });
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
  });
  res.json({ success: true, data: { user } });
}

module.exports = { registerCustomer, registerTechnician, login, logout, me, updateMe };

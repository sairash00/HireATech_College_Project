'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Sign a JWT for an authenticated user.
 * Keep the payload small: only identity + role, never secrets.
 */
function signToken(user) {
  return jwt.sign(
    { sub: user.user_id, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  );
}

function verifyToken(token) {
  return jwt.verify(token, env.jwt.secret);
}

module.exports = { signToken, verifyToken };

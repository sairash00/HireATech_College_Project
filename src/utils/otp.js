'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');

const SALT_ROUNDS = 10;

/**
 * 6 digits, evenly distributed. Tests may pin the value with OTP_TEST_CODE so
 * the flow can be completed without reading a mailbox.
 */
function generateCode() {
  if (env.otp.testCode) return String(env.otp.testCode);
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

/**
 * The client receives a random `challenge_id`; the database only stores its
 * SHA-256 hash, so the id cannot be guessed from a database dump.
 */
function generateChallengeId() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashChallengeId(challengeId) {
  return crypto.createHash('sha256').update(String(challengeId)).digest('hex');
}

/** The 6-digit code is stored as a bcrypt hash, never in plain text. */
function hashCode(code) {
  return bcrypt.hash(String(code), SALT_ROUNDS);
}

function verifyCode(code, hash) {
  return bcrypt.compare(String(code), hash);
}

module.exports = {
  generateCode,
  generateChallengeId,
  hashChallengeId,
  hashCode,
  verifyCode,
};

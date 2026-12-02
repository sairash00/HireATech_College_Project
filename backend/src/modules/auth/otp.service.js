'use strict';

const db = require('../../config/db');
const env = require('../../config/env');
const otpCodes = require('../../utils/otp');

/**
 * Create a new one-time code for a user. Runs inside the caller's transaction
 * when `executor` is a pg client (registration) or on the pool otherwise.
 *
 * There is only **one** live challenge per account + purpose. Asking for a new
 * code rotates the code inside the existing row and keeps its challenge id, so
 * a client that already holds the challenge (the normal case: the user pressed
 * "send a new code") can still verify the code that was just emailed. The old
 * code stops working because its bcrypt hash is replaced, and the attempt
 * counter is reset for the new code.
 *
 * The challenge id itself is not a secret — the emailed 6-digit code is — so
 * keeping it stable does not weaken the flow.
 */
async function issue(executor, { userId, purpose, ttlMinutes }) {
  const code = otpCodes.generateCode();
  const codeHash = await otpCodes.hashCode(code);
  const lifetime = ttlMinutes || env.otp.emailTtlMinutes;
  const expiresAt = new Date(Date.now() + lifetime * 60_000);
  const maxAttempts = env.otp.maxAttempts;

  const { rows } = await executor.query(
    `SELECT otp_id
       FROM otp_codes
      WHERE user_id = $1 AND purpose = $2
      ORDER BY created_at DESC, otp_id DESC
      LIMIT 1
      FOR UPDATE`,
    [userId, purpose],
  );

  if (rows[0]) {
    await executor.query(
      `UPDATE otp_codes
          SET code_hash = $2,
              expires_at = $3,
              attempts = 0,
              used_at = NULL,
              max_attempts = $4,
              created_at = now()
        WHERE otp_id = $1`,
      [rows[0].otp_id, codeHash, expiresAt, maxAttempts],
    );
    return { challengeId: null, code, expiresAt };
  }

  const challengeId = otpCodes.generateChallengeId();
  const challengeHash = otpCodes.hashChallengeId(challengeId);

  await executor.query(
    `INSERT INTO otp_codes
       (user_id, purpose, challenge_hash, code_hash, expires_at, max_attempts)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, purpose, challengeHash, codeHash, expiresAt, maxAttempts],
  );

  return { challengeId, code, expiresAt };
}

/**
 * The newest still-usable code for a user + purpose.
 *
 * Used by the password-reset flow, which must NOT hand out a challenge id
 * (that would reveal whether the account exists). The user proves ownership
 * with the emailed code alone, looked up by account + purpose.
 */
async function findActiveForUser(userId, purpose) {
  const { rows } = await db.query(
    `SELECT o.otp_id, o.user_id, o.purpose, o.code_hash, o.expires_at,
            o.attempts, o.max_attempts, o.used_at,
            u.email, u.role, u.account_status
       FROM otp_codes o
       JOIN users u ON u.user_id = o.user_id
      WHERE o.user_id = $1
        AND o.purpose = $2
        AND o.used_at IS NULL
      ORDER BY o.created_at DESC
      LIMIT 1`,
    [userId, purpose],
  );
  return rows[0] || null;
}

async function findByChallenge(challengeId, purpose) {
  const { rows } = await db.query(
    `SELECT o.otp_id, o.user_id, o.purpose, o.code_hash, o.expires_at,
            o.attempts, o.max_attempts, o.used_at,
            u.email, u.full_name, u.role, u.account_status, u.email_verified_at
       FROM otp_codes o
       JOIN users u ON u.user_id = o.user_id
      WHERE o.challenge_hash = $1 AND o.purpose = $2`,
    [otpCodes.hashChallengeId(challengeId), purpose],
  );
  return rows[0] || null;
}

/**
 * Atomic attempt counter. Reaching the limit burns the code in the same
 * statement, so a code cannot be brute-forced past 5 tries.
 */
async function recordFailedAttempt(otpId) {
  const { rows } = await db.query(
    `UPDATE otp_codes
        SET attempts = attempts + 1,
            used_at = CASE
                        WHEN attempts + 1 >= max_attempts THEN now()
                        ELSE used_at
                      END
      WHERE otp_id = $1
      RETURNING attempts, max_attempts, used_at`,
    [otpId],
  );
  return rows[0];
}

/** Mark a code used only if it is still unused and unexpired (single use). */
async function consume(otpId) {
  const { rows } = await db.query(
    `UPDATE otp_codes
        SET used_at = now()
      WHERE otp_id = $1 AND used_at IS NULL AND expires_at > now()
      RETURNING otp_id, user_id`,
    [otpId],
  );
  return rows[0] || null;
}

async function markUsed(otpId) {
  await db.query(
    `UPDATE otp_codes SET used_at = now() WHERE otp_id = $1 AND used_at IS NULL`,
    [otpId],
  );
}

async function lastIssuedAt(userId, purpose) {
  const { rows } = await db.query(
    `SELECT created_at
       FROM otp_codes
      WHERE user_id = $1 AND purpose = $2
      ORDER BY created_at DESC
      LIMIT 1`,
    [userId, purpose],
  );
  return rows[0]?.created_at || null;
}

module.exports = {
  issue,
  findByChallenge,
  findActiveForUser,
  recordFailedAttempt,
  consume,
  markUsed,
  lastIssuedAt,
  verifyCode: otpCodes.verifyCode,
};

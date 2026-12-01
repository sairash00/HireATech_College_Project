'use strict';

const db = require('../../config/db');
const env = require('../../config/env');
const HttpError = require('../../utils/httpError');
const { hashPassword, verifyPassword } = require('../../utils/password');
const { createSessionToken, hashSessionToken } = require('../../utils/session');
const otpService = require('./otp.service');

// Used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = '$2b$10$Z1kujhZLH8Z1yW9pozTJhO4Q82kVgVv4oHWtTwKSg2kmlbvBhonBK';

const USER_COLUMNS = `
  user_id, full_name, email, phone, landmark, role, area_id, account_status,
  email_verified_at, created_at
`;

async function findUserByEmail(email) {
  const { rows } = await db.query(
    `SELECT user_id, full_name, email, phone, password_hash, role, area_id,
            account_status, email_verified_at, failed_login_attempts, locked_until
       FROM users
      WHERE email = $1`,
    [email.toLowerCase()],
  );
  return rows[0] || null;
}

async function recordFailedLogin(user) {
  await db.query(
    `UPDATE users
        SET failed_login_attempts = failed_login_attempts + 1,
            locked_until = CASE
              WHEN failed_login_attempts + 1 >= $2
              THEN now() + ($3::int * INTERVAL '1 minute')
              ELSE locked_until
            END
      WHERE user_id = $1`,
    [user.user_id, env.auth.maxFailedLogins, env.auth.lockoutMinutes],
  );
}

async function createSession(userId, { userAgent, ipAddress } = {}) {
  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + env.session.ttlHours * 60 * 60 * 1000);

  const { rows } = await db.query(
    `INSERT INTO sessions (user_id, token_hash, user_agent, ip_address, expires_at)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING session_id, expires_at`,
    [userId, tokenHash, userAgent || null, ipAddress || null, expiresAt],
  );

  return {
    token,
    sessionId: rows[0].session_id,
    expiresAt: rows[0].expires_at,
  };
}

async function destroySession(sessionId) {
  await db.query('DELETE FROM sessions WHERE session_id = $1', [sessionId]);
}

async function purgeExpiredSessions() {
  const { rowCount } = await db.query('DELETE FROM sessions WHERE expires_at <= now()');
  return rowCount;
}

async function registerCustomer({ fullName, email, phone, password, areaId, landmark }) {
  return db.withTransaction(async (client) => {
    const exists = await client.query('SELECT 1 FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    if (exists.rowCount > 0) throw HttpError.conflict('Email is already registered');

    const passwordHash = await hashPassword(password);
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, phone, landmark, password_hash, role, area_id)
       VALUES ($1, $2, $3, $4, $5, 'customer', $6)
       RETURNING ${USER_COLUMNS}`,
      [
        fullName,
        email.toLowerCase(),
        phone || null,
        landmark || null,
        passwordHash,
        areaId || null,
      ],
    );
    const user = rows[0];
    const verification = await otpService.issue(client, {
      userId: user.user_id,
      purpose: 'email_verification',
    });
    return { user, verification };
  });
}

async function registerTechnician({
  fullName,
  email,
  phone,
  password,
  areaId,
  bio,
  landmark,
}) {
  return db.withTransaction(async (client) => {
    const exists = await client.query('SELECT 1 FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    if (exists.rowCount > 0) throw HttpError.conflict('Email is already registered');

    const passwordHash = await hashPassword(password);
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, phone, landmark, password_hash, role, area_id)
       VALUES ($1, $2, $3, $4, $5, 'technician', $6)
       RETURNING ${USER_COLUMNS}`,
      [
        fullName,
        email.toLowerCase(),
        phone || null,
        landmark || null,
        passwordHash,
        areaId || null,
      ],
    );

    const technician = rows[0];
    await client.query(
      `INSERT INTO technician_profiles (technician_id, bio, approval_status)
       VALUES ($1, $2, 'pending')`,
      [technician.user_id, bio || null],
    );

    const verification = await otpService.issue(client, {
      userId: technician.user_id,
      purpose: 'email_verification',
    });

    return {
      user: { ...technician, approval_status: 'pending' },
      verification,
    };
  });
}

async function login({ email, password, userAgent, ipAddress }) {
  const user = await findUserByEmail(email);

  // Unknown email: still spend a bcrypt comparison so response timing does not
  // reveal whether the account exists.
  if (!user) {
    await verifyPassword(password, DUMMY_HASH);
    throw HttpError.unauthorized('Invalid email or password');
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    throw HttpError.tooManyRequests(
      'Too many failed attempts. Please try again in a few minutes.',
    );
  }

  const passwordOk = await verifyPassword(password, user.password_hash);
  if (!passwordOk) {
    await recordFailedLogin(user);
    throw HttpError.unauthorized('Invalid email or password');
  }

  if (user.account_status !== 'active') {
    throw HttpError.forbidden('Account is suspended or deactivated');
  }

  // Email ownership is proved once, at registration (see verifyEmail below).
  if (!user.email_verified_at) {
    throw HttpError.forbidden(
      'Email address is not verified. Check your inbox or request a new code.',
    );
  }

  await db.query(
    `UPDATE users
        SET failed_login_attempts = 0, locked_until = NULL
      WHERE user_id = $1
        AND (failed_login_attempts <> 0 OR locked_until IS NOT NULL)`,
    [user.user_id],
  );

  const session = await createSession(user.user_id, { userAgent, ipAddress });

  delete user.password_hash;
  delete user.failed_login_attempts;
  delete user.locked_until;

  let profile = null;
  if (user.role === 'technician') {
    const { rows } = await db.query(
      `SELECT approval_status FROM technician_profiles WHERE technician_id = $1`,
      [user.user_id],
    );
    profile = rows[0] || null;
  }

  return {
    session,
    user: { ...user, technician_profile: profile },
  };
}

/**
 * Complete registration by proving ownership of the email address.
 *
 * The code works once, expires, and dies after `max_attempts` wrong tries.
 * A successful verification also opens a session, so the user lands logged in
 * (that is the "authentication" part of the registration flow).
 */
async function verifyEmail({ challengeId, code, userAgent, ipAddress }) {
  const record = await otpService.findByChallenge(challengeId, 'email_verification');
  if (!record) throw HttpError.badRequest('Invalid or expired verification code');

  if (record.used_at) {
    throw HttpError.badRequest('This verification code has already been used');
  }

  if (new Date(record.expires_at).getTime() <= Date.now()) {
    await otpService.markUsed(record.otp_id);
    throw HttpError.badRequest('This verification code has expired. Request a new one.');
  }

  if (record.attempts >= record.max_attempts) {
    await otpService.markUsed(record.otp_id);
    throw HttpError.badRequest(
      'Too many invalid attempts. Request a new verification code.',
    );
  }

  if (record.account_status !== 'active') {
    throw HttpError.forbidden('Account is suspended or deactivated');
  }

  const codeOk = await otpService.verifyCode(code, record.code_hash);
  if (!codeOk) {
    const after = await otpService.recordFailedAttempt(record.otp_id);
    const remaining = Math.max(0, after.max_attempts - after.attempts);
    throw HttpError.badRequest(
      remaining > 0
        ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
        : 'Too many invalid attempts. Request a new verification code.',
    );
  }

  // Atomic single-use guard: two simultaneous verifications cannot both win.
  const consumed = await otpService.consume(record.otp_id);
  if (!consumed) {
    throw HttpError.badRequest('This verification code has already been used');
  }

  await db.query(
    `UPDATE users
        SET email_verified_at = now()
      WHERE user_id = $1 AND email_verified_at IS NULL`,
    [record.user_id],
  );

  const user = await getMe(record.user_id);
  const session = await createSession(record.user_id, { userAgent, ipAddress });
  return { user, session };
}

/**
 * Send a fresh verification code. The response is deliberately identical for
 * every email address, so account existence is never revealed.
 */
async function resendVerification({ email }) {
  const user = await findUserByEmail(email);
  if (!user || user.email_verified_at || user.account_status !== 'active') {
    return { sent: false };
  }

  const last = await otpService.lastIssuedAt(user.user_id, 'email_verification');
  const cooldownMs = env.otp.resendCooldownSeconds * 1000;
  if (last && Date.now() - new Date(last).getTime() < cooldownMs) {
    return { sent: false };
  }

  const verification = await db.withTransaction((client) =>
    otpService.issue(client, {
      userId: user.user_id,
      purpose: 'email_verification',
    }),
  );

  return { sent: true, user, verification };
}

async function getMe(userId) {
  const { rows } = await db.query(
    `SELECT u.user_id, u.full_name, u.email, u.phone, u.landmark, u.role, u.area_id,
            u.account_status, u.email_verified_at, u.created_at,
            a.area_name,
            tp.bio, tp.visit_charge, tp.approval_status
       FROM users u
       LEFT JOIN areas a ON a.area_id = u.area_id
       LEFT JOIN technician_profiles tp ON tp.technician_id = u.user_id
      WHERE u.user_id = $1`,
    [userId],
  );
  if (!rows[0]) throw HttpError.notFound('User not found');
  return rows[0];
}

/**
 * Users may edit only their own basic account fields here.
 * Technician-specific fields (bio, visit charge, services) live in the
 * technician module; role/account_status are never client-editable.
 */
async function updateMe(userId, { fullName, phone, areaId, landmark }) {
  const { rows } = await db.query(
    `UPDATE users
        SET full_name = COALESCE($2, full_name),
            phone     = COALESCE($3, phone),
            area_id   = COALESCE($4, area_id),
            landmark  = COALESCE($5, landmark),
            updated_at = now()
      WHERE user_id = $1
      RETURNING ${USER_COLUMNS}`,
    [userId, fullName ?? null, phone ?? null, areaId ?? null, landmark ?? null],
  );
  if (!rows[0]) throw HttpError.notFound('User not found');
  return rows[0];
}

module.exports = {
  registerCustomer,
  registerTechnician,
  login,
  verifyEmail,
  resendVerification,
  getMe,
  updateMe,
  destroySession,
  purgeExpiredSessions,
};

'use strict';

const db = require('../../config/db');
const HttpError = require('../../utils/httpError');
const { hashPassword, verifyPassword } = require('../../utils/password');
const { signToken } = require('../../utils/jwt');

const USER_COLUMNS = `
  user_id, full_name, email, phone, role, area_id, account_status, created_at
`;

async function findUserByEmail(email) {
  const { rows } = await db.query(
    `SELECT user_id, full_name, email, phone, password_hash, role, area_id, account_status
       FROM users
      WHERE email = $1`,
    [email.toLowerCase()],
  );
  return rows[0] || null;
}

async function registerCustomer({ fullName, email, phone, password, areaId }) {
  return db.withTransaction(async (client) => {
    const exists = await client.query('SELECT 1 FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    if (exists.rowCount > 0) throw HttpError.conflict('Email is already registered');

    const passwordHash = await hashPassword(password);
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, area_id)
       VALUES ($1, $2, $3, $4, 'customer', $5)
       RETURNING ${USER_COLUMNS}`,
      [fullName, email.toLowerCase(), phone || null, passwordHash, areaId || null],
    );
    return rows[0];
  });
}

async function registerTechnician({ fullName, email, phone, password, areaId, bio }) {
  return db.withTransaction(async (client) => {
    const exists = await client.query('SELECT 1 FROM users WHERE email = $1', [
      email.toLowerCase(),
    ]);
    if (exists.rowCount > 0) throw HttpError.conflict('Email is already registered');

    const passwordHash = await hashPassword(password);
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, area_id)
       VALUES ($1, $2, $3, $4, 'technician', $5)
       RETURNING ${USER_COLUMNS}`,
      [fullName, email.toLowerCase(), phone || null, passwordHash, areaId || null],
    );

    const technician = rows[0];
    await client.query(
      `INSERT INTO technician_profiles (technician_id, bio, approval_status)
       VALUES ($1, $2, 'pending')`,
      [technician.user_id, bio || null],
    );

    return { ...technician, approval_status: 'pending' };
  });
}

async function login({ email, password }) {
  const user = await findUserByEmail(email);
  // Same message for unknown email and wrong password (avoid account probing).
  if (!user) throw HttpError.unauthorized('Invalid email or password');

  const passwordOk = await verifyPassword(password, user.password_hash);
  if (!passwordOk) throw HttpError.unauthorized('Invalid email or password');

  if (user.account_status !== 'active') {
    throw HttpError.forbidden('Account is suspended or deactivated');
  }

  const token = signToken(user);
  delete user.password_hash;

  let profile = null;
  if (user.role === 'technician') {
    const { rows } = await db.query(
      `SELECT approval_status FROM technician_profiles WHERE technician_id = $1`,
      [user.user_id],
    );
    profile = rows[0] || null;
  }

  return { token, user: { ...user, technician_profile: profile } };
}

async function getMe(userId) {
  const { rows } = await db.query(
    `SELECT u.user_id, u.full_name, u.email, u.phone, u.role, u.area_id,
            u.account_status, u.created_at,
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
async function updateMe(userId, { fullName, phone, areaId }) {
  const { rows } = await db.query(
    `UPDATE users
        SET full_name = COALESCE($2, full_name),
            phone     = COALESCE($3, phone),
            area_id   = COALESCE($4, area_id),
            updated_at = now()
      WHERE user_id = $1
      RETURNING ${USER_COLUMNS}`,
    [userId, fullName ?? null, phone ?? null, areaId ?? null],
  );
  if (!rows[0]) throw HttpError.notFound('User not found');
  return rows[0];
}

module.exports = {
  registerCustomer,
  registerTechnician,
  login,
  getMe,
  updateMe,
};

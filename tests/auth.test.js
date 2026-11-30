'use strict';

/**
 * Auth / session security tests.
 *
 *   npm run test:api
 *
 * Covers: httpOnly cookie sessions, hashed session tokens, logout revocation,
 * expired sessions, account lockout after repeated bad passwords, role guards.
 */

const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const db = require(`${ROOT}/src/config/db`);
const env = require(`${ROOT}/src/config/env`);
const { hashSessionToken } = require(`${ROOT}/src/utils/session`);

const BASE = process.env.API_BASE || 'http://localhost:4000/api';
const COOKIE = env.session.cookieName;
let pass = 0;
let fail = 0;

function check(name, condition, extra = '') {
  if (condition) {
    pass += 1;
    console.log(`PASS  ${name}`);
  } else {
    fail += 1;
    console.log(`FAIL  ${name} ${extra}`);
  }
}

async function api(path, { method = 'GET', cookie, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const setCookie = res.headers.getSetCookie();
  return {
    status: res.status,
    json: await res.json(),
    setCookie: setCookie[0] || null,
    cookie: setCookie[0] ? setCookie[0].split(';')[0] : null,
  };
}

(async () => {
  const email = `auth${Date.now()}@hireatech.local`;
  const password = 'Customer@12345';

  // 1. Register a disposable customer
  const reg = await api('/auth/register/customer', {
    method: 'POST',
    body: {
      full_name: 'Auth Test User',
      email,
      phone: `97${String(Date.now()).slice(-8)}`,
      password,
      area_id: 1,
    },
  });
  check('register customer', reg.status === 201 && !!reg.json.data.user.user_id);
  const userId = reg.json.data.user.user_id;

  // 2. Password is stored as a bcrypt hash, never plain text
  const { rows: userRows } = await db.query(
    'SELECT password_hash FROM users WHERE user_id = $1',
    [userId],
  );
  check(
    'password stored as bcrypt hash',
    /^\$2[aby]\$/.test(userRows[0].password_hash) && !userRows[0].password_hash.includes(password),
  );

  // 3. Login sets an httpOnly, SameSite=Lax session cookie
  const login = await api('/auth/login', { method: 'POST', body: { email, password } });
  check('login succeeds', login.status === 200 && !!login.cookie);
  const rawToken = (login.cookie || '').slice(COOKIE.length + 1);
  check('no raw token in response body', !JSON.stringify(login.json).includes(rawToken));
  check(
    'cookie is httpOnly + SameSite=Lax',
    /HttpOnly/i.test(login.setCookie) && /SameSite=Lax/i.test(login.setCookie),
    login.setCookie,
  );

  // 4. Only the SHA-256 hash of the token is stored
  const { rows: sessionRows } = await db.query(
    'SELECT token_hash FROM sessions WHERE user_id = $1',
    [userId],
  );
  check(
    'session token stored hashed',
    sessionRows.length === 1 &&
      sessionRows[0].token_hash === hashSessionToken(rawToken) &&
      sessionRows[0].token_hash !== rawToken &&
      sessionRows[0].token_hash.length === 64,
  );

  // 5. Cookie authenticates requests
  const me = await api('/auth/me', { cookie: login.cookie });
  check('session cookie authenticates /auth/me', me.status === 200 && me.json.data.user.email === email);

  // 6. No cookie -> 401
  const anon = await api('/auth/me');
  check('request without cookie is rejected', anon.status === 401);

  // 7. Role guard: customer cannot reach admin routes
  const adminRoute = await api('/admin/stats', { cookie: login.cookie });
  check('role guard blocks customer from admin route', adminRoute.status === 403);

  // 8. Expired sessions are rejected and deleted
  const expiredToken = 'expired-test-token';
  await db.query(
    `INSERT INTO sessions (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() - interval '1 minute')`,
    [userId, hashSessionToken(expiredToken)],
  );
  const expired = await api('/auth/me', { cookie: `${COOKIE}=${expiredToken}` });
  const { rowCount: expiredLeft } = await db.query(
    'SELECT 1 FROM sessions WHERE token_hash = $1',
    [hashSessionToken(expiredToken)],
  );
  check('expired session rejected and removed', expired.status === 401 && expiredLeft === 0);

  // 9. Logout deletes the session server-side
  const logout = await api('/auth/logout', { method: 'POST', cookie: login.cookie });
  const afterLogout = await api('/auth/me', { cookie: login.cookie });
  check(
    'logout revokes the session',
    logout.status === 200 && afterLogout.status === 401,
  );

  // 10. Account lockout after 5 failed passwords
  for (let i = 0; i < 5; i += 1) {
    await api('/auth/login', { method: 'POST', body: { email, password: 'WrongPass@1' } });
  }
  const { rows: lockRows } = await db.query(
    'SELECT failed_login_attempts, locked_until FROM users WHERE user_id = $1',
    [userId],
  );
  check(
    'failed logins recorded and account locked',
    lockRows[0].failed_login_attempts >= 5 && lockRows[0].locked_until !== null,
  );
  const locked = await api('/auth/login', { method: 'POST', body: { email, password } });
  check('correct password rejected while locked', locked.status === 429);

  // Cleanup (sessions cascade)
  await db.query('DELETE FROM users WHERE user_id = $1', [userId]);

  await db.close();
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error('TEST CRASH', error);
  await db.close().catch(() => {});
  process.exit(1);
});

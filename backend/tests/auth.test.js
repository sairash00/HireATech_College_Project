'use strict';

/**
 * Auth / session / email-verification tests.
 *
 *   npm run test:api
 *
 * Covers: OTP email verification at registration (challenge, hashed code,
 * single use, expiry, attempt limit, resend), httpOnly cookie sessions, hashed
 * session tokens, logout revocation, expired sessions, account lockout, role
 * guards.
 */

const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const db = require(`${ROOT}/src/config/db`);
const env = require(`${ROOT}/src/config/env`);
const { hashSessionToken } = require(`${ROOT}/src/utils/session`);

const BASE = process.env.API_BASE || 'http://localhost:4000/api';
const COOKIE = env.session.cookieName;
// tests/run.js pins this for the API process; direct runs must do the same.
const OTP = process.env.OTP_TEST_CODE || '246810';
const WRONG_OTP = OTP === '000000' ? '111111' : '000000';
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

let phoneSeq = 0;

function registerPayload(email, password = 'Customer@12345') {
  phoneSeq += 1;
  return {
    full_name: 'Auth Test User',
    email,
    phone: `97${String(Date.now() + phoneSeq).slice(-8)}`,
    password,
    area_id: 1,
    landmark: 'Test landmark, blue gate',
  };
}

async function otpRows(email) {
  const { rows } = await db.query(
    `SELECT o.otp_id, o.challenge_hash, o.code_hash, o.attempts, o.used_at
       FROM otp_codes o
       JOIN users u ON u.user_id = o.user_id
      WHERE u.email = $1 AND o.purpose = 'email_verification'
      ORDER BY o.otp_id`,
    [email],
  );
  return rows;
}

(async () => {
  const stamp = Date.now();
  const email = `auth${stamp}@hireatech.local`;
  const password = 'Customer@12345';

  // 1. Registration returns a challenge, never a session
  const reg = await api('/auth/register/customer', {
    method: 'POST',
    body: registerPayload(email),
  });
  const userId = reg.json.data?.user?.user_id;
  const challengeId = reg.json.data?.verification?.challenge_id;
  check('register customer', reg.status === 201 && !!userId, JSON.stringify(reg.json));
  check(
    'registration returns a verification challenge',
    !!challengeId && reg.json.data.verification.required === true,
    JSON.stringify(reg.json.data?.verification),
  );
  check(
    'registration response never contains the code',
    reg.json.data.verification.code === undefined &&
      reg.json.data.verification.passcode === undefined,
    JSON.stringify(reg.json.data?.verification),
  );
  check('registration does not open a session', reg.cookie === null);

  // 2. The account exists but is unverified; the code is hashed at rest
  const { rows: userRows } = await db.query(
    'SELECT password_hash, email_verified_at FROM users WHERE user_id = $1',
    [userId],
  );
  check('new account starts unverified', userRows[0].email_verified_at === null);
  check(
    'password stored as bcrypt hash',
    /^\$2[aby]\$/.test(userRows[0].password_hash) &&
      !userRows[0].password_hash.includes(password),
  );

  const [otpRow] = await otpRows(email);
  check('verification code is stored hashed', !!otpRow && otpRow.code_hash.startsWith('$2'));
  check(
    'the raw 6-digit code is not stored',
    !!otpRow && !otpRow.code_hash.includes(OTP),
    otpRow?.code_hash,
  );
  check(
    'challenge id is stored as a SHA-256 hash',
    !!otpRow && otpRow.challenge_hash.length === 64 && otpRow.challenge_hash !== challengeId,
  );

  // 3. Login is refused until the address is verified
  const early = await api('/auth/login', { method: 'POST', body: { email, password } });
  check('unverified account cannot log in', early.status === 403 && !early.cookie);

  // 4. A wrong code is rejected and counted
  const wrong = await api('/auth/verify-email', {
    method: 'POST',
    body: { challenge_id: challengeId, code: WRONG_OTP },
  });
  const [afterWrong] = await otpRows(email);
  check('wrong verification code rejected', wrong.status === 400, JSON.stringify(wrong.json));
  check(
    'wrong attempt is counted and the code stays alive',
    afterWrong.attempts === 1 && afterWrong.used_at === null,
  );

  // 5. The correct code verifies the address and logs the user in
  const verify = await api('/auth/verify-email', {
    method: 'POST',
    body: { challenge_id: challengeId, code: OTP },
  });
  check(
    'correct code verifies the email and opens a session',
    verify.status === 200 && !!verify.cookie,
    JSON.stringify(verify.json),
  );
  const { rows: verifiedRows } = await db.query(
    'SELECT email_verified_at FROM users WHERE user_id = $1',
    [userId],
  );
  check('email_verified_at is set', verifiedRows[0].email_verified_at !== null);

  const reuse = await api('/auth/verify-email', {
    method: 'POST',
    body: { challenge_id: challengeId, code: OTP },
  });
  check('verification code works exactly once', reuse.status === 400);

  // 6. Login now succeeds; the cookie is httpOnly and the token is hashed
  const login = await api('/auth/login', { method: 'POST', body: { email, password } });
  check('login succeeds after verification', login.status === 200 && !!login.cookie);
  const rawToken = (login.cookie || '').slice(COOKIE.length + 1);
  check('no raw token in response body', !JSON.stringify(login.json).includes(rawToken));
  check(
    'cookie is httpOnly + SameSite=Lax',
    /HttpOnly/i.test(login.setCookie) && /SameSite=Lax/i.test(login.setCookie),
    login.setCookie,
  );

  const { rows: sessionRows } = await db.query(
    'SELECT token_hash FROM sessions WHERE user_id = $1',
    [userId],
  );
  check(
    'session token stored hashed',
    sessionRows.some((row) => row.token_hash === hashSessionToken(rawToken)) &&
      !sessionRows.some((row) => row.token_hash === rawToken),
  );

  // 7. Cookie authenticates requests; missing cookie and wrong role are rejected
  const me = await api('/auth/me', { cookie: login.cookie });
  check(
    'session cookie authenticates /auth/me',
    me.status === 200 &&
      me.json.data.user.email === email &&
      me.json.data.user.email_verified_at !== null,
  );

  const anon = await api('/auth/me');
  check('request without cookie is rejected', anon.status === 401);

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
  check('logout revokes the session', logout.status === 200 && afterLogout.status === 401);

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

  // 11. An expired code is rejected
  const expiredEmail = `expired${stamp}@hireatech.local`;
  const expiredReg = await api('/auth/register/customer', {
    method: 'POST',
    body: registerPayload(expiredEmail),
  });
  await db.query(
    `UPDATE otp_codes SET expires_at = now() - interval '1 minute'
      WHERE user_id = $1 AND purpose = 'email_verification'`,
    [expiredReg.json.data.user.user_id],
  );
  const expiredCode = await api('/auth/verify-email', {
    method: 'POST',
    body: {
      challenge_id: expiredReg.json.data.verification.challenge_id,
      code: OTP,
    },
  });
  check('expired verification code rejected', expiredCode.status === 400);

  // 12. Five wrong attempts burn the code, even if the next one is correct
  const bruteEmail = `brute${stamp}@hireatech.local`;
  const bruteReg = await api('/auth/register/customer', {
    method: 'POST',
    body: registerPayload(bruteEmail),
  });
  const bruteChallenge = bruteReg.json.data.verification.challenge_id;
  for (let i = 0; i < 5; i += 1) {
    await api('/auth/verify-email', {
      method: 'POST',
      body: { challenge_id: bruteChallenge, code: WRONG_OTP },
    });
  }
  const deadCode = await api('/auth/verify-email', {
    method: 'POST',
    body: { challenge_id: bruteChallenge, code: OTP },
  });
  check('code dies after 5 wrong attempts', deadCode.status === 400, JSON.stringify(deadCode.json));

  // 13. Resend is generic, throttled, and rotates the code inside the same
  //     challenge (so a client that already holds the challenge can verify).
  const resendEmail = `resend${stamp}@hireatech.local`;
  const resendReg = await api('/auth/register/customer', {
    method: 'POST',
    body: registerPayload(resendEmail),
  });
  const oldChallenge = resendReg.json.data.verification.challenge_id;
  const beforeResend = await otpRows(resendEmail);
  const oldChallengeHash = beforeResend[0]?.challenge_hash;
  const oldCodeHash = beforeResend[0]?.code_hash;
  check('resend fixture registered', resendReg.status === 201);

  // Age the first code past the 60 s cooldown so a resend is allowed.
  await db.query(
    `UPDATE otp_codes SET created_at = now() - interval '2 minutes'
      WHERE user_id = $1 AND purpose = 'email_verification'`,
    [resendReg.json.data.user.user_id],
  );

  const resend = await api('/auth/resend-verification', {
    method: 'POST',
    body: { email: resendEmail },
  });
  check(
    'resend returns a generic response',
    resend.status === 200 &&
      /if the account exists/i.test(resend.json.message || '') &&
      resend.json.data?.verification === undefined,
    JSON.stringify(resend.json),
  );

  const afterResend = await otpRows(resendEmail);
  check(
    'resend rotates the code and keeps one live challenge',
    afterResend.length === 1 &&
      afterResend.filter((row) => row.used_at === null).length === 1 &&
      afterResend[0].code_hash !== oldCodeHash &&
      afterResend[0].challenge_hash === oldChallengeHash,
    JSON.stringify(afterResend.map((row) => ({ used: !!row.used_at }))),
  );

  const throttled = await api('/auth/resend-verification', {
    method: 'POST',
    body: { email: resendEmail },
  });
  const afterThrottle = await otpRows(resendEmail);
  check(
    'resend is throttled by the cooldown',
    throttled.status === 200 && afterThrottle.length === 1,
  );

  // The challenge the client already holds must still verify the new code.
  const staleChallenge = await api('/auth/verify-email', {
    method: 'POST',
    body: { challenge_id: oldChallenge, code: OTP },
  });
  check(
    'the challenge the client holds still works after a resend',
    staleChallenge.status === 200 && !!staleChallenge.json.data?.user,
    JSON.stringify(staleChallenge.json),
  );

  // ---------------------------------------------------------------------
  // 14. Password reset (OWASP: no account enumeration)
  // ---------------------------------------------------------------------

  // A dedicated, verified account so the lockout test above cannot interfere.
  const resetEmail = `reset${stamp}@hireatech.local`;
  const resetPassword = 'Reset@12345';
  const newPassword = 'BrandNew@123';
  const resetReg = await api('/auth/register/customer', {
    method: 'POST',
    body: registerPayload(resetEmail, resetPassword),
  });
  const resetUserId = resetReg.json.data.user.user_id;
  await api('/auth/verify-email', {
    method: 'POST',
    body: {
      challenge_id: resetReg.json.data.verification.challenge_id,
      code: OTP,
    },
  });
  check('password reset fixture registered and verified', resetReg.status === 201 && !!resetUserId);

  // An unknown address must be answered exactly like a known one.
  const unknownEmail = `nosuchuser${stamp}@hireatech.local`;
  const { rows: otpCountBefore } = await db.query(
    `SELECT COUNT(*)::int AS n FROM otp_codes WHERE purpose = 'password_reset'`,
  );
  const forgotUnknown = await api('/auth/forgot-password', {
    method: 'POST',
    body: { email: unknownEmail },
  });
  const forgotKnown = await api('/auth/forgot-password', {
    method: 'POST',
    body: { email: resetEmail },
  });
  const { rows: otpCountAfter } = await db.query(
    `SELECT COUNT(*)::int AS n FROM otp_codes WHERE purpose = 'password_reset'`,
  );

  check(
    'forgot-password answers 200 for an unknown address',
    forgotUnknown.status === 200,
    JSON.stringify(forgotUnknown.json),
  );
  check(
    'forgot-password gives the identical response for unknown and known addresses',
    forgotKnown.status === 200 &&
      forgotKnown.json.message === forgotUnknown.json.message &&
      JSON.stringify(forgotKnown.json) === JSON.stringify(forgotUnknown.json),
    JSON.stringify({ unknown: forgotUnknown.json, known: forgotKnown.json }),
  );
  check(
    'no reset code is created for an unknown address',
    otpCountAfter[0].n === otpCountBefore[0].n + 1,
    JSON.stringify({ before: otpCountBefore[0].n, after: otpCountAfter[0].n }),
  );

  const { rows: resetOtpRows } = await db.query(
    `SELECT o.code_hash, o.used_at, o.expires_at
       FROM otp_codes o
      WHERE o.user_id = $1 AND o.purpose = 'password_reset'`,
    [resetUserId],
  );
  check(
    'the reset code is stored hashed',
    resetOtpRows.length === 1 &&
      resetOtpRows[0].code_hash.startsWith('$2') &&
      !resetOtpRows[0].code_hash.includes(OTP),
  );

  // Every failure mode must return the same 400 message.
  const wrongCodeReset = await api('/auth/reset-password', {
    method: 'POST',
    body: { email: resetEmail, code: WRONG_OTP, new_password: newPassword },
  });
  const unknownEmailReset = await api('/auth/reset-password', {
    method: 'POST',
    body: { email: unknownEmail, code: OTP, new_password: newPassword },
  });
  check(
    'a wrong reset code is rejected',
    wrongCodeReset.status === 400,
    JSON.stringify(wrongCodeReset.json),
  );
  check(
    'wrong code and unknown address return the identical error',
    unknownEmailReset.status === 400 &&
      unknownEmailReset.json.error.message === wrongCodeReset.json.error.message,
    JSON.stringify({ unknown: unknownEmailReset.json, wrong: wrongCodeReset.json }),
  );

  // A session exists before the reset and must die with it.
  const resetLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: resetEmail, password: resetPassword },
  });
  check('reset fixture can log in', resetLogin.status === 200 && !!resetLogin.cookie);

  const resetOk = await api('/auth/reset-password', {
    method: 'POST',
    body: { email: resetEmail, code: OTP, new_password: newPassword },
  });
  check(
    'the correct code resets the password',
    resetOk.status === 200,
    JSON.stringify(resetOk.json),
  );

  // The reset must kill the pre-existing session before any new login.
  const afterResetSession = await api('/auth/me', { cookie: resetLogin.cookie });
  const { rows: sessionsLeft } = await db.query(
    'SELECT COUNT(*)::int AS n FROM sessions WHERE user_id = $1',
    [resetUserId],
  );
  check(
    'a password reset logs the user out everywhere',
    afterResetSession.status === 401 && sessionsLeft[0].n === 0,
    JSON.stringify({ status: afterResetSession.status, sessions: sessionsLeft[0].n }),
  );

  const oldPasswordLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: resetEmail, password: resetPassword },
  });
  const newPasswordLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: resetEmail, password: newPassword },
  });
  check(
    'the old password no longer works and the new one does',
    oldPasswordLogin.status === 401 && newPasswordLogin.status === 200,
    JSON.stringify({ old: oldPasswordLogin.status, new: newPasswordLogin.status }),
  );

  const reuseCode = await api('/auth/reset-password', {
    method: 'POST',
    body: { email: resetEmail, code: OTP, new_password: 'Another@12345' },
  });
  check('the reset code cannot be reused', reuseCode.status === 400);

  // Cleanup (sessions and otp_codes cascade)
  await db.query('DELETE FROM users WHERE user_id = ANY($1::int[])', [
    [
      userId,
      expiredReg.json.data.user.user_id,
      bruteReg.json.data.user.user_id,
      resendReg.json.data.user.user_id,
      resetUserId,
    ],
  ]);

  await db.close();
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error('TEST CRASH', error);
  await db.close().catch(() => {});
  process.exit(1);
});

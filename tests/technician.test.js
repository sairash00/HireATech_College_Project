'use strict';

const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const db = require(`${ROOT}/src/config/db`);

const BASE = process.env.API_BASE || 'http://localhost:4000/api';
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

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Cookie: token } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const setCookie = res.headers.getSetCookie();
  return {
    status: res.status,
    json: await res.json(),
    cookie: setCookie[0] ? setCookie[0].split(';')[0] : null,
  };
}

/** A future Monday-Saturday (the seeded technician works ISODOW 1-6). */
function futureDate() {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  while (date.getDay() === 0) date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

async function insertBooking({
  expiresAt,
  slot = 'morning',
  date = futureDate(),
  status = 'pending',
}) {
  const { rows } = await db.query(
    `INSERT INTO bookings
       (customer_id, technician_id, technician_service_id, booking_date, slot,
        service_price_snapshot, visit_charge_snapshot, estimated_total, status, expires_at)
     VALUES (3, 2, 1, $1, $2, 500, 200, 700, $3, $4)
     RETURNING booking_id`,
    [date, slot, status, expiresAt],
  );
  return rows[0].booking_id;
}

(async () => {
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'tech@hireatech.local', password: 'Tech@123' },
  });
  check('technician login', login.status === 200 && !!login.cookie);
  const tech = login.cookie;

  // Profile
  const profile = await api('/technician/profile', { token: tech });
  check(
    'get own profile',
    profile.status === 200 &&
      profile.json.data.profile.categories.length === 2 &&
      profile.json.data.profile.services.length === 5,
    JSON.stringify(profile.json).slice(0, 200),
  );

  const upd = await api('/technician/profile', {
    method: 'PATCH',
    token: tech,
    body: { bio: 'Updated bio', visit_charge: 250 },
  });
  check('update bio + visit charge', upd.status === 200 && upd.json.data.profile.visit_charge === '250.00');

  // Categories
  const cats = await api('/technician/categories', {
    method: 'PUT',
    token: tech,
    body: { category_ids: [1, 2, 3] },
  });
  check('select 3 categories', cats.status === 200 && cats.json.data.categories.length === 3);

  const tooMany = await api('/technician/categories', {
    method: 'PUT',
    token: tech,
    body: { category_ids: [1, 2, 3, 4] },
  });
  check('reject 4 categories', tooMany.status === 422);

  const badCat = await api('/technician/categories', {
    method: 'PUT',
    token: tech,
    body: { category_ids: [9999] },
  });
  check('reject unknown category', badCat.status === 400);

  // Services
  const add = await api('/technician/services', {
    method: 'POST',
    token: tech,
    body: { service_id: 4, price: 1200 },
  });
  check('add offered service', add.status === 201 && add.json.data.service.price === '1200.00');
  const offeringId = add.json.data?.service?.technician_service_id;

  const addWrongCategory = await api('/technician/services', {
    method: 'POST',
    token: tech,
    body: { service_id: 5, price: 100 }, // electrical is selected, valid
  });
  check('add service within selected category', addWrongCategory.status === 201);
  if (addWrongCategory.status === 201) {
    await db.query('DELETE FROM technician_services WHERE technician_service_id = $1', [
      addWrongCategory.json.data.service.technician_service_id,
    ]);
  }

  const updOffering = await api(`/technician/services/${offeringId}`, {
    method: 'PATCH',
    token: tech,
    body: { price: 1100 },
  });
  check('update offered price', updOffering.status === 200 && updOffering.json.data.service.price === '1100.00');

  const rmOffering = await api(`/technician/services/${offeringId}`, {
    method: 'DELETE',
    token: tech,
  });
  check('deactivate offering', rmOffering.status === 200 && rmOffering.json.data.is_active === false);

  // Schedule
  const schedule = [
    { day_of_week: 1, slot: 'morning', is_available: true },
    { day_of_week: 1, slot: 'noon', is_available: false },
    { day_of_week: 2, slot: 'evening', is_available: true },
  ];
  const setSched = await api('/technician/schedule', {
    method: 'PUT',
    token: tech,
    body: { schedule },
  });
  check('replace weekly schedule', setSched.status === 200 && setSched.json.data.schedule.length === 3);

  const badSched = await api('/technician/schedule', {
    method: 'PUT',
    token: tech,
    body: { schedule: [{ day_of_week: 1, slot: 'lunch' }] },
  });
  check('reject invalid slot', badSched.status === 422);

  const dupSched = await api('/technician/schedule', {
    method: 'PUT',
    token: tech,
    body: {
      schedule: [
        { day_of_week: 1, slot: 'morning' },
        { day_of_week: 1, slot: 'morning' },
      ],
    },
  });
  check('reject duplicate schedule entry', dupSched.status === 400);

  // Booking accept -> start -> complete
  const bookingId = await insertBooking({ expiresAt: new Date(Date.now() + 3600_000) });

  const list = await api('/technician/bookings?status=pending', { token: tech });
  check(
    'list incoming requests',
    list.status === 200 && list.json.data.items.some((b) => b.booking_id === bookingId),
  );

  const accept = await api(`/technician/bookings/${bookingId}/respond`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'accept' },
  });
  check('accept request', accept.status === 200 && accept.json.data.booking.status === 'accepted');

  const acceptAgain = await api(`/technician/bookings/${bookingId}/respond`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'accept' },
  });
  check('cannot answer twice', acceptAgain.status === 400);

  const start = await api(`/technician/bookings/${bookingId}/status`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'start' },
  });
  check('start job', start.status === 200 && start.json.data.booking.status === 'in_progress');

  const complete = await api(`/technician/bookings/${bookingId}/status`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'complete' },
  });
  check('complete job', complete.status === 200 && complete.json.data.booking.status === 'completed');

  const history = await db.query(
    `SELECT old_status, new_status FROM booking_status_history
      WHERE booking_id = $1 ORDER BY history_id`,
    [bookingId],
  );
  check(
    'status history recorded',
    history.rows.length === 3 &&
      history.rows[0].new_status === 'accepted' &&
      history.rows[1].new_status === 'in_progress' &&
      history.rows[2].new_status === 'completed',
    JSON.stringify(history.rows),
  );

  const stats = await api('/technician/stats', { token: tech });
  check('technician stats', stats.status === 200 && stats.json.data.stats.completed_jobs >= 1);

  // Expired request
  const expiredId = await insertBooking({
    expiresAt: new Date(Date.now() - 60_000),
    slot: 'noon',
  });
  const expired = await api(`/technician/bookings/${expiredId}/respond`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'accept' },
  });
  check('expired request cannot be accepted', expired.status === 409, JSON.stringify(expired.json));
  const expiredRow = await db.query('SELECT status FROM bookings WHERE booking_id = $1', [expiredId]);
  check('expired request marked expired', expiredRow.rows[0].status === 'expired');
  check(
    'expired request records cancelled_by = system',
    expiredRow.rows[0].status === 'expired' &&
      (await db.query('SELECT cancelled_by FROM bookings WHERE booking_id = $1', [expiredId]))
        .rows[0].cancelled_by === 'system',
  );

  // Technician cancellation of an accepted booking
  const cancelId = await insertBooking({
    expiresAt: new Date(Date.now() + 3600_000),
    date: '2026-12-29',
  });
  await api(`/technician/bookings/${cancelId}/respond`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'accept' },
  });
  const cancelAccepted = await api(`/technician/bookings/${cancelId}/cancel`, {
    method: 'PATCH',
    token: tech,
    body: { reason: 'Not available on that day' },
  });
  check(
    'technician cancels an accepted booking',
    cancelAccepted.status === 200 &&
      cancelAccepted.json.data.booking.status === 'cancelled' &&
      cancelAccepted.json.data.booking.cancelled_by === 'technician',
    JSON.stringify(cancelAccepted.json),
  );

  const cancelRow = await db.query(
    'SELECT cancelled_by, cancellation_reason FROM bookings WHERE booking_id = $1',
    [cancelId],
  );
  check(
    'technician cancelled_by stored in the database',
    cancelRow.rows[0]?.cancelled_by === 'technician' &&
      cancelRow.rows[0]?.cancellation_reason === 'Not available on that day',
    JSON.stringify(cancelRow.rows[0]),
  );

  // A pending request cannot be cancelled by the technician (it is answered)
  const pendingId = await insertBooking({
    expiresAt: new Date(Date.now() + 3600_000),
    date: '2026-12-30',
  });
  const cancelPending = await api(`/technician/bookings/${pendingId}/cancel`, {
    method: 'PATCH',
    token: tech,
    body: { reason: 'Changed my mind' },
  });
  check('technician cannot cancel a pending booking', cancelPending.status === 400);

  // Cleanup
  await db.query('DELETE FROM bookings WHERE booking_id = ANY($1::int[])', [
    [bookingId, expiredId, cancelId, pendingId],
  ]);
  await db.query(
    `DELETE FROM technician_services WHERE technician_id = 2 AND service_id IN (4,5)`,
  );
  await db.query('DELETE FROM technician_categories WHERE technician_id = 2');
  await db.query('INSERT INTO technician_categories (technician_id, category_id) VALUES (2,1),(2,2)');
  await db.query(`UPDATE technician_profiles SET bio = $1, visit_charge = 200 WHERE technician_id = 2`, [
    'Plumber and electrician with 8 years of experience in Birtamod.',
  ]);
  await db.query('DELETE FROM technician_schedules WHERE technician_id = 2');
  await db.query(
    `INSERT INTO technician_schedules (technician_id, day_of_week, slot, is_available)
     SELECT 2, d, s.slot, TRUE
       FROM generate_series(1, 6) AS d
      CROSS JOIN (VALUES ('morning'), ('noon'), ('evening')) AS s(slot)`,
  );

  await db.close();
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error('TEST CRASH', error);
  await db.close().catch(() => {});
  process.exit(1);
});

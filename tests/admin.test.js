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

(async () => {
  // 1. Admin login
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin@hireatech.local', password: 'Admin@123' },
  });
  check('admin login', login.status === 200 && !!login.cookie);
  const admin = login.cookie;

  // 2. Stats
  const stats = await api('/admin/stats', { token: admin });
  check(
    'admin stats',
    stats.status === 200 && stats.json.data.stats.users_by_role.admin >= 1,
    JSON.stringify(stats.json),
  );

  // 3. Register a new technician
  const email = `tech${Date.now()}@hireatech.local`;
  const reg = await api('/auth/register/technician', {
    method: 'POST',
    body: {
      full_name: 'Test Plumber',
      email,
      phone: `98${String(Date.now()).slice(-8)}`,
      password: 'Tech@12345',
      area_id: 1,
      bio: 'Test technician',
    },
  });
  check('technician register', reg.status === 201, JSON.stringify(reg.json));
  const techId = reg.json.data?.user?.user_id;

  // 4. Pending queue
  const pending = await api('/admin/technicians?approval_status=pending', { token: admin });
  const inQueue = pending.json.data.items.some((t) => t.technician_id === techId);
  check('pending technician in approval queue', inQueue);

  // 5. Not visible publicly while pending
  const before = await api(`/catalog/technicians?q=Test Plumber`);
  check(
    'pending technician hidden from public search',
    !before.json.data.items.some((t) => t.technician_id === techId),
  );

  // 6. Approve
  const approve = await api(`/admin/technicians/${techId}/approval`, {
    method: 'PATCH',
    token: admin,
    body: { status: 'approved' },
  });
  check('approve technician', approve.status === 200 && approve.json.data.technician.approval_status === 'approved');

  // 7. Now visible publicly
  const after = await api(`/catalog/technicians?q=Test Plumber`);
  check(
    'approved technician visible in public search',
    after.json.data.items.some((t) => t.technician_id === techId),
  );

  // 8. Catalog CRUD
  const catName = `Test Category ${Date.now()}`;
  const cat = await api('/admin/categories', {
    method: 'POST',
    token: admin,
    body: { category_name: catName, description: 'temp' },
  });
  check('create category', cat.status === 201, JSON.stringify(cat.json));
  const catId = cat.json.data?.category?.category_id;

  const svc = await api('/admin/services', {
    method: 'POST',
    token: admin,
    body: { category_id: catId, service_name: 'Test Service', description: 'temp' },
  });
  check('create service', svc.status === 201, JSON.stringify(svc.json));
  const svcId = svc.json.data?.service?.service_id;

  const updSvc = await api(`/admin/services/${svcId}`, {
    method: 'PATCH',
    token: admin,
    body: { service_name: 'Test Service Renamed', is_active: true },
  });
  check('update service', updSvc.status === 200 && updSvc.json.data.service.service_name === 'Test Service Renamed');

  const delCat = await api(`/admin/categories/${catId}`, { method: 'DELETE', token: admin });
  check('soft-delete category', delCat.status === 200 && delCat.json.data.is_active === false);

  const publicCats = await api('/catalog/categories');
  check(
    'deactivated category hidden from public catalog',
    !publicCats.json.data.categories.some((c) => c.category_id === catId),
  );

  // 9. Users list
  const users = await api('/admin/users?role=technician', { token: admin });
  check('list users by role', users.status === 200 && users.json.data.items.every((u) => u.role === 'technician'));

  // 10. Self-status guard
  const self = await api('/admin/users/1/status', {
    method: 'PATCH',
    token: admin,
    body: { status: 'suspended' },
  });
  check('admin cannot suspend self', self.status === 400, JSON.stringify(self.json));

  // 11. Booking cancellation + audit
  const { rows } = await db.query(
    `INSERT INTO bookings
       (customer_id, technician_id, technician_service_id, booking_date, slot,
        service_price_snapshot, visit_charge_snapshot, estimated_total)
     VALUES (3, 2, 1, '2026-12-26', 'morning', 500, 200, 700)
     RETURNING booking_id`,
  );
  const bookingId = rows[0].booking_id;

  const noReason = await api(`/admin/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    token: admin,
    body: {},
  });
  check('cancel requires reason', noReason.status === 422, JSON.stringify(noReason.json));

  const cancel = await api(`/admin/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    token: admin,
    body: { reason: 'Customer requested via phone' },
  });
  check('admin cancels booking', cancel.status === 200 && cancel.json.data.booking.status === 'cancelled');
  check(
    'admin cancellation records cancelled_by = admin',
    cancel.json.data.booking.cancelled_by === 'admin',
    JSON.stringify(cancel.json.data.booking),
  );

  const adminCancelled = await db.query(
    'SELECT cancelled_by FROM bookings WHERE booking_id = $1',
    [bookingId],
  );
  check(
    'admin cancelled_by stored in the database',
    adminCancelled.rows[0]?.cancelled_by === 'admin',
    JSON.stringify(adminCancelled.rows[0]),
  );

  const history = await db.query(
    `SELECT old_status, new_status, reason, changed_by
       FROM booking_status_history WHERE booking_id = $1`,
    [bookingId],
  );
  check(
    'cancellation audited in history',
    history.rows.length === 1 &&
      history.rows[0].new_status === 'cancelled' &&
      history.rows[0].changed_by === 1 &&
      history.rows[0].reason === 'Customer requested via phone',
  );

  const doubleCancel = await api(`/admin/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    token: admin,
    body: { reason: 'again' },
  });
  check('cannot cancel twice', doubleCancel.status === 400);

  await db.query('DELETE FROM bookings WHERE booking_id = $1', [bookingId]);

  // cleanup test technician + category (services first: FK RESTRICT)
  await db.query('DELETE FROM users WHERE user_id = $1', [techId]);
  await db.query('DELETE FROM services WHERE category_id = $1', [catId]);
  await db.query('DELETE FROM categories WHERE category_id = $1', [catId]);

  await db.close();
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error('TEST CRASH', error);
  await db.close().catch(() => {});
  process.exit(1);
});

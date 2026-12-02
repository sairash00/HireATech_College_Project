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

async function login(email, password) {
  const res = await api('/auth/login', { method: 'POST', body: { email, password } });
  return res.cookie;
}

/**
 * The next date the seeded technician is available: tomorrow onwards, on a
 * Monday-Saturday (ISODOW 1-6). Kept relative to today so the suite does not
 * expire when the calendar moves on.
 */
function nextBookableDate() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  // JS getDay(): 0 = Sunday ... 6 = Saturday. The seed works Mon-Sat.
  while (date.getDay() === 0) date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

(async () => {
  const customer = await login('customer@hireatech.local', 'Customer@123');
  const tech = await login('tech@hireatech.local', 'Tech@123');

  // Find the technician's "Leaking Tap Repair" offering.
  const techProfile = await api('/technician/profile', { token: tech });
  const offering = techProfile.json.data.profile.services.find(
    (s) => s.service_name === 'Leaking Tap Repair',
  );
  check('seed offering available', !!offering);
  const offeringId = offering.technician_service_id;

  // Technician cannot use customer endpoints.
  const wrongRole = await api('/bookings', { token: tech });
  check('technician blocked from customer bookings', wrongRole.status === 403);

  // A future weekday the seeded technician works (seed schedule covers
  // ISODOW 1-6, morning/noon/evening). Computed from today so the suite
  // never goes stale.
  const date = nextBookableDate();

  // Create booking
  const created = await api('/bookings', {
    method: 'POST',
    token: customer,
    body: {
      technician_service_id: offeringId,
      booking_date: date,
      slot: 'morning',
      customer_note: 'Please bring a ladder',
    },
  });
  check('create booking', created.status === 201, JSON.stringify(created.json).slice(0, 250));
  const b1 = created.json.data?.booking;
  check(
    'estimate = service + visit',
    b1.estimated_total === '700.00' &&
      b1.service_price_snapshot === '500.00' &&
      b1.visit_charge_snapshot === '200.00',
    JSON.stringify(b1),
  );
  check('new booking is pending', b1.status === 'pending');

  // Contact privacy: nothing is revealed while the booking is still pending
  const pendingDetail = await api(`/bookings/${b1.booking_id}`, { token: customer });
  check(
    'pending booking hides the technician phone',
    pendingDetail.json.data.booking.technician_phone === null,
    JSON.stringify(pendingDetail.json.data.booking),
  );
  check(
    'pending booking hides the technician landmark',
    pendingDetail.json.data.booking.technician_landmark === null,
    JSON.stringify(pendingDetail.json.data.booking),
  );

  const pendingTechList = await api(`/technician/bookings?status=pending`, { token: tech });
  const pendingTechRow = pendingTechList.json.data.items.find(
    (b) => b.booking_id === b1.booking_id,
  );
  check(
    'pending booking hides the customer phone from the technician',
    pendingTechRow && pendingTechRow.customer_phone === null,
    JSON.stringify(pendingTechRow),
  );
  check(
    'pending booking hides the customer landmark from the technician',
    pendingTechRow && pendingTechRow.customer_landmark === null,
    JSON.stringify(pendingTechRow),
  );

  // Double booking rejected
  const dup = await api('/bookings', {
    method: 'POST',
    token: customer,
    body: { technician_service_id: offeringId, booking_date: date, slot: 'morning' },
  });
  check('double booking rejected with 409', dup.status === 409, JSON.stringify(dup.json));

  // Snapshot immutability: change price, old booking keeps old totals
  await api(`/technician/services/${offeringId}`, {
    method: 'PATCH',
    token: tech,
    body: { price: 999 },
  });
  const afterPrice = await api(`/bookings/${b1.booking_id}`, { token: customer });
  check(
    'price snapshot unchanged after price edit',
    afterPrice.json.data.booking.service_price_snapshot === '500.00' &&
      afterPrice.json.data.booking.estimated_total === '700.00',
  );
  await api(`/technician/services/${offeringId}`, {
    method: 'PATCH',
    token: tech,
    body: { price: 500 },
  });

  // Unavailable slot / past date / bad offering
  const night = await api('/bookings', {
    method: 'POST',
    token: customer,
    body: { technician_service_id: offeringId, booking_date: date, slot: 'night' },
  });
  check('unavailable slot rejected', night.status === 400);

  const past = await api('/bookings', {
    method: 'POST',
    token: customer,
    body: { technician_service_id: offeringId, booking_date: '2020-01-01', slot: 'morning' },
  });
  check('past date rejected', past.status === 400);

  const missing = await api('/bookings', {
    method: 'POST',
    token: customer,
    body: { technician_service_id: 99999, booking_date: date, slot: 'morning' },
  });
  check('unknown offering rejected', missing.status === 404);

  // List + detail
  const list = await api('/bookings', { token: customer });
  check('list own bookings', list.status === 200 && list.json.data.items.length >= 1);
  const detail = await api(`/bookings/${b1.booking_id}`, { token: customer });
  check(
    'booking detail includes history',
    detail.status === 200 && detail.json.data.booking.history.length === 1,
  );

  // Cancel pending -> slot released
  const cancel = await api(`/bookings/${b1.booking_id}/cancel`, {
    method: 'PATCH',
    token: customer,
    body: { reason: 'Plans changed' },
  });
  check('cancel pending booking', cancel.status === 200 && cancel.json.data.booking.status === 'cancelled');
  check(
    'customer cancellation records cancelled_by = customer',
    cancel.json.data.booking.cancelled_by === 'customer',
    JSON.stringify(cancel.json.data.booking),
  );

  const cancelledRow = await db.query(
    'SELECT cancelled_by, cancellation_reason FROM bookings WHERE booking_id = $1',
    [b1.booking_id],
  );
  check(
    'cancelled_by is stored in the database',
    cancelledRow.rows[0]?.cancelled_by === 'customer' &&
      cancelledRow.rows[0]?.cancellation_reason === 'Plans changed',
    JSON.stringify(cancelledRow.rows[0]),
  );

  const recancel = await api(`/bookings/${b1.booking_id}/cancel`, {
    method: 'PATCH',
    token: customer,
    body: {},
  });
  check('cannot cancel twice', recancel.status === 400);

  const rebook = await api('/bookings', {
    method: 'POST',
    token: customer,
    body: { technician_service_id: offeringId, booking_date: date, slot: 'morning' },
  });
  check('cancelled booking frees the slot', rebook.status === 201, JSON.stringify(rebook.json));
  const b2 = rebook.json.data.booking;

  const liveRow = await db.query(
    'SELECT cancelled_by FROM bookings WHERE booking_id = $1',
    [b2.booking_id],
  );
  check(
    'a live booking has no cancelled_by',
    liveRow.rows[0]?.cancelled_by === null,
    JSON.stringify(liveRow.rows[0]),
  );

  // Review only after completion
  const earlyReview = await api(`/bookings/${b2.booking_id}/review`, {
    method: 'POST',
    token: customer,
    body: { rating: 5 },
  });
  check('cannot review a pending booking', earlyReview.status === 400);

  // Technician completes the job
  await api(`/technician/bookings/${b2.booking_id}/respond`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'accept' },
  });

  // Contact privacy: an accepted booking reveals the contact details
  const acceptedDetail = await api(`/bookings/${b2.booking_id}`, { token: customer });
  check(
    'accepted booking reveals the technician phone',
    acceptedDetail.json.data.booking.technician_phone === '9800000002',
    JSON.stringify(acceptedDetail.json.data.booking),
  );
  check(
    'accepted booking reveals the technician landmark',
    acceptedDetail.json.data.booking.technician_landmark === 'Near Birtamod Chowk bus stop',
    JSON.stringify(acceptedDetail.json.data.booking),
  );

  const acceptedTechList = await api(`/technician/bookings?status=accepted`, { token: tech });
  const acceptedTechRow = acceptedTechList.json.data.items.find(
    (b) => b.booking_id === b2.booking_id,
  );
  check(
    'accepted booking reveals the customer phone to the technician',
    acceptedTechRow && acceptedTechRow.customer_phone === '9800000003',
    JSON.stringify(acceptedTechRow),
  );
  check(
    'accepted booking reveals the customer landmark to the technician',
    acceptedTechRow &&
      acceptedTechRow.customer_landmark === 'Opposite Birtamod Durbar, blue two-storey house',
    JSON.stringify(acceptedTechRow),
  );

  await api(`/technician/bookings/${b2.booking_id}/status`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'start' },
  });
  const complete = await api(`/technician/bookings/${b2.booking_id}/status`, {
    method: 'PATCH',
    token: tech,
    body: { action: 'complete' },
  });
  check('job completed', complete.status === 200 && complete.json.data.booking.status === 'completed');

  // Review
  const review = await api(`/bookings/${b2.booking_id}/review`, {
    method: 'POST',
    token: customer,
    body: { rating: 5, comment: 'Fast and professional' },
  });
  check('review completed booking', review.status === 201 && review.json.data.review.rating === 5);

  const dupReview = await api(`/bookings/${b2.booking_id}/review`, {
    method: 'POST',
    token: customer,
    body: { rating: 4 },
  });
  check('one review per booking', dupReview.status === 409);

  const badRating = await api(`/bookings/${b2.booking_id}/review`, {
    method: 'POST',
    token: customer,
    body: { rating: 6 },
  });
  check('rating must be 1-5', badRating.status === 422);

  // Public reviews
  const reviews = await api('/reviews/technician/2');
  check(
    'public reviews list with average',
    reviews.status === 200 &&
      reviews.json.data.review_count >= 1 &&
      Number(reviews.json.data.average_rating) >= 1,
    JSON.stringify(reviews.json).slice(0, 200),
  );

  // Completed booking cannot be cancelled
  const cancelDone = await api(`/bookings/${b2.booking_id}/cancel`, {
    method: 'PATCH',
    token: customer,
    body: {},
  });
  check('completed booking cannot be cancelled', cancelDone.status === 400);

  // Lazy expiry on detail
  const { rows } = await db.query(
    `INSERT INTO bookings
       (customer_id, technician_id, technician_service_id, booking_date, slot,
        service_price_snapshot, visit_charge_snapshot, estimated_total, expires_at)
     VALUES (3, 2, $1, '2026-12-02', 'noon', 500, 200, 700, now() - interval '5 minutes')
     RETURNING booking_id`,
    [offeringId],
  );
  const expiredId = rows[0].booking_id;
  const lazy = await api(`/bookings/${expiredId}`, { token: customer });
  check(
    'lazy expiry on booking detail',
    lazy.status === 200 && lazy.json.data.booking.status === 'expired',
  );
  check(
    'timeout records cancelled_by = system',
    lazy.json.data.booking.cancelled_by === 'system',
    JSON.stringify(lazy.json.data.booking),
  );

  // Cleanup
  await db.query('DELETE FROM bookings WHERE booking_id = ANY($1::int[])', [
    [b1.booking_id, b2.booking_id, expiredId],
  ]);

  await db.close();
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error('TEST CRASH', error);
  await db.close().catch(() => {});
  process.exit(1);
});

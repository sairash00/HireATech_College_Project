'use strict';

/**
 * Catalog + search tests (context/TECHNICAL.md section 8).
 *
 * Covers the pg_trgm / fuzzystrmatch search ranking:
 * exact -> alias -> keyword -> phonetic -> typo.
 */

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

function find(items, technicianId) {
  return items.find((t) => t.technician_id === technicianId);
}

(async () => {
  const admin = await login('admin@hireatech.local', 'Admin@123');
  const SEED_TECH = 2;

  // 1. Browse without a search term
  const browse = await api('/catalog/technicians');
  check(
    'browse lists approved technicians',
    browse.status === 200 && !!find(browse.json.data.items, SEED_TECH),
    JSON.stringify(browse.json).slice(0, 200),
  );
  check(
    'browse items have no match metadata',
    find(browse.json.data.items, SEED_TECH).match_rank === null,
  );

  // 2. Exact service name -> rank 1
  const exact = await api('/catalog/technicians?q=Leaking Tap Repair');
  const exactHit = find(exact.json.data.items, SEED_TECH);
  check(
    'exact service name matches',
    exact.status === 200 &&
      exactHit &&
      exactHit.match_rank === 1 &&
      exactHit.matched_via === 'service' &&
      exactHit.matched_service === 'Leaking Tap Repair',
    JSON.stringify(exactHit),
  );

  // 3. Case-insensitive exact match
  const lower = await api('/catalog/technicians?q=leaking tap repair');
  const lowerHit = find(lower.json.data.items, SEED_TECH);
  check(
    'exact match is case-insensitive',
    lowerHit && lowerHit.match_rank === 1 && lowerHit.matched_via === 'service',
    JSON.stringify(lowerHit),
  );

  // 4. Alias ("faucet fitting" -> Leaking Tap Repair) -> rank 2
  const alias = await api('/catalog/technicians?q=faucet fitting');
  const aliasHit = find(alias.json.data.items, SEED_TECH);
  check(
    'alias search finds the technician',
    aliasHit && aliasHit.match_rank === 2 && aliasHit.matched_via === 'alias',
    JSON.stringify(aliasHit),
  );
  check(
    'alias search reports the canonical service',
    aliasHit && aliasHit.matched_service === 'Leaking Tap Repair',
    JSON.stringify(aliasHit),
  );

  // 5. Keyword match on a selected category -> rank 3
  const category = await api('/catalog/technicians?q=plumbing');
  const categoryHit = find(category.json.data.items, SEED_TECH);
  check(
    'category keyword matches',
    categoryHit && categoryHit.match_rank === 3 && categoryHit.matched_via === 'category',
    JSON.stringify(categoryHit),
  );

  // 6. Sounds-like (soundex / dmetaphone) -> rank 4
  const phonetic = await api('/catalog/technicians?q=toilett');
  const phoneticHit = find(phonetic.json.data.items, SEED_TECH);
  check(
    'phonetic match finds the technician',
    phoneticHit && phoneticHit.match_rank === 4,
    JSON.stringify(phoneticHit),
  );

  // 7. Typo tolerance (trigram similarity) -> rank 5
  const typo = await api('/catalog/technicians?q=tap fixtur');
  const typoHit = find(typo.json.data.items, SEED_TECH);
  check(
    'typo match finds the technician',
    typoHit && typoHit.match_rank === 5,
    JSON.stringify(typoHit),
  );

  // 8. Nothing matches
  const none = await api('/catalog/technicians?q=zzzznotaservice');
  check(
    'unknown term returns no technicians',
    none.status === 200 && none.json.data.total === 0,
    JSON.stringify(none.json).slice(0, 200),
  );

  // 9. Aliases of services the technician does not offer must not match
  const notOffered = await api('/catalog/technicians?q=chimney cleaning');
  check(
    'alias of an unoffered service does not match',
    notOffered.json.data.total === 0,
    JSON.stringify(notOffered.json).slice(0, 200),
  );

  // 10. SQL injection is inert
  const injection = await api("/catalog/technicians?q='; DROP TABLE users; --");
  const usersLeft = await db.query('SELECT COUNT(*)::int AS total FROM users');
  check(
    'sql injection string does nothing',
    injection.status === 200 &&
      injection.json.data.total === 0 &&
      usersLeft.rows[0].total > 0,
    JSON.stringify(injection.json).slice(0, 200),
  );

  // 11. Ranking: an exact name beats an alias match
  const email = `search${Date.now()}@hireatech.local`;
  const reg = await api('/auth/register/technician', {
    method: 'POST',
    body: {
      full_name: 'Faucet Fitting',
      email,
      phone: `97${String(Date.now()).slice(-8)}`,
      password: 'Tech@12345',
      area_id: 1,
    },
  });
  const newTechId = reg.json.data?.user?.user_id;
  check('second technician registered', reg.status === 201 && !!newTechId, JSON.stringify(reg.json));

  // Pending technicians stay hidden even when the name matches exactly
  const pendingSearch = await api('/catalog/technicians?q=faucet fitting');
  check(
    'pending technician is hidden from search',
    !find(pendingSearch.json.data.items, newTechId),
  );

  await api(`/admin/technicians/${newTechId}/approval`, {
    method: 'PATCH',
    token: admin,
    body: { status: 'approved' },
  });

  const ranked = await api('/catalog/technicians?q=faucet fitting');
  const first = ranked.json.data.items[0];
  check(
    'exact match is ranked above alias match',
    first && first.technician_id === newTechId && first.match_rank === 1,
    JSON.stringify(ranked.json.data.items),
  );
  check(
    'alias match is still returned behind the exact match',
    find(ranked.json.data.items, SEED_TECH)?.match_rank === 2,
    JSON.stringify(ranked.json.data.items),
  );

  // 12. Structured filters still work together with the search term
  const filtered = await api('/catalog/technicians?q=repair&category_id=1');
  check(
    'filters combine with the search term',
    filtered.status === 200 &&
      filtered.json.data.total === 1 &&
      find(filtered.json.data.items, SEED_TECH)?.match_rank <= 3,
    JSON.stringify(filtered.json).slice(0, 250),
  );

  const serviceFiltered = await api('/catalog/technicians?q=tap&service_id=1');
  check(
    'service filter combines with the search term',
    serviceFiltered.status === 200 &&
      serviceFiltered.json.data.total === 1 &&
      find(serviceFiltered.json.data.items, SEED_TECH) !== undefined,
    JSON.stringify(serviceFiltered.json).slice(0, 250),
  );

  // Cleanup
  await db.query('DELETE FROM users WHERE user_id = $1', [newTechId]);

  await db.close();
  console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
  process.exit(fail === 0 ? 0 : 1);
})().catch(async (error) => {
  console.error('TEST CRASH', error);
  await db.close().catch(() => {});
  process.exit(1);
});

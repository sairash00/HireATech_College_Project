'use strict';

/**
 * Integration test runner.
 *
 *   npm run test:api
 *
 * Starts the API on a dedicated port against the configured database, waits for
 * health, runs each *.test.js sequentially, then shuts the server down.
 * Tests create their own data and clean it up afterwards.
 */

const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const PORT = process.env.TEST_PORT || '4100';
const BASE = `http://localhost:${PORT}/api`;

// Registration sends a 6-digit email code. Pinning it lets the suites finish
// the flow without a mailbox; the API process inherits this variable.
process.env.OTP_TEST_CODE = process.env.OTP_TEST_CODE || '246810';

const TESTS = [
  'admin.test.js',
  'technician.test.js',
  'bookings.test.js',
  'auth.test.js',
  'catalog.test.js',
];

function runTest(file) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join('tests', file)], {
      cwd: ROOT,
      env: { ...process.env, API_BASE: BASE },
      stdio: 'inherit',
    });
    child.on('exit', (code) => resolve(code ?? 1));
  });
}

async function waitForServer(timeoutMs = 20_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return false;
}

(async () => {
  const server = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT,
      // Keep the expiry sweep out of the way during tests.
      BOOKING_EXPIRY_CRON: '0 0 1 1 *',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  server.stdout.on('data', (chunk) => process.stdout.write(`[server] ${chunk}`));
  server.stderr.on('data', (chunk) => process.stderr.write(`[server] ${chunk}`));

  let failed = false;
  try {
    const ready = await waitForServer();
    if (!ready) {
      console.error('Server did not become healthy in time.');
      failed = true;
    } else {
      for (const file of TESTS) {
        console.log(`\n=== ${file} ===`);
        const code = await runTest(file);
        if (code !== 0) failed = true;
      }
    }
  } finally {
    server.kill('SIGTERM');
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        server.kill('SIGKILL');
        resolve();
      }, 5_000);
      server.on('exit', () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

  console.log(`\n${failed ? 'FAILED' : 'ALL TESTS PASSED'}`);
  process.exit(failed ? 1 : 0);
})();

'use strict';

const app = require('./app');
const env = require('./config/env');
const db = require('./config/db');
const {
  startBookingExpiryJob,
  stopBookingExpiryJob,
} = require('./jobs/bookingExpiry.job');
const {
  startSessionCleanupJob,
  stopSessionCleanupJob,
} = require('./jobs/sessionCleanup.job');

async function start() {
  try {
    await db.healthCheck();
    console.log(`[db] Connected to ${env.db.host}:${env.db.port}/${env.db.database}`);
  } catch (error) {
    console.error('[db] Could not connect on startup:', error.message);
    console.error('[db] The API will still start; /api/health will report 503.');
  }

  startBookingExpiryJob();
  startSessionCleanupJob();

  const server = app.listen(env.port, () => {
    console.log(`[api] HireATech listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[api] ${signal} received, shutting down...`);
    stopBookingExpiryJob();
    stopSessionCleanupJob();
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
    // Force exit if connections hang.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();

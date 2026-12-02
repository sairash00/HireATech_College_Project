'use strict';

const cron = require('node-cron');
const { purgeExpiredSessions } = require('../modules/auth/auth.service');

let task = null;

async function runCleanup() {
  try {
    const count = await purgeExpiredSessions();
    if (count > 0) {
      console.log(`[sessions] Removed ${count} expired session(s)`);
    }
  } catch (error) {
    console.error('[sessions] Cleanup failed', error);
  }
}

function startSessionCleanupJob() {
  if (task) return task;
  // Hourly at :17 — cheap housekeeping for expired login sessions.
  task = cron.schedule('17 * * * *', runCleanup, { timezone: 'Asia/Kathmandu' });
  runCleanup();
  return task;
}

function stopSessionCleanupJob() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { startSessionCleanupJob, stopSessionCleanupJob };

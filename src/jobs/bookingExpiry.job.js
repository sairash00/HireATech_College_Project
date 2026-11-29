'use strict';

const cron = require('node-cron');
const env = require('../config/env');
const { expirePendingBookings } = require('../modules/bookings/booking.expiry.service');

let running = false;
let task = null;

async function runSweep() {
  if (running) return; // avoid overlapping sweeps on a slow DB
  running = true;
  try {
    const count = await expirePendingBookings();
    if (count > 0) {
      console.log(`[expiry] Expired ${count} unanswered booking request(s)`);
    }
  } catch (error) {
    console.error('[expiry] Sweep failed', error);
  } finally {
    running = false;
  }
}

function startBookingExpiryJob() {
  if (task) return task;

  if (!cron.validate(env.booking.expiryCron)) {
    throw new Error(`Invalid BOOKING_EXPIRY_CRON: ${env.booking.expiryCron}`);
  }

  task = cron.schedule(env.booking.expiryCron, runSweep, {
    timezone: 'Asia/Kathmandu',
  });

  console.log(
    `[expiry] Job scheduled (${env.booking.expiryCron}); timeout = ${env.booking.responseTimeoutMinutes} min`,
  );

  // Catch anything that expired while the server was down.
  runSweep();
  return task;
}

function stopBookingExpiryJob() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { startBookingExpiryJob, stopBookingExpiryJob, runSweep };

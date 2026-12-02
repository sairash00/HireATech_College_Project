'use strict';

const express = require('express');
const controller = require('./technician.controller');
const validation = require('./technician.validation');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');

/*
 * Mounted at /technician with authenticate + authorize('technician')
 * in routes/index.js.
 */
const router = express.Router();

// Profile & offering
router.get('/profile', asyncHandler(controller.getProfile));
router.patch(
  '/profile',
  validation.updateProfile,
  validate,
  asyncHandler(controller.updateProfile),
);
router.put('/categories', validation.setCategories, validate, asyncHandler(controller.setCategories));
router.get('/services', asyncHandler(controller.listServices));
router.post('/services', validation.addService, validate, asyncHandler(controller.addService));
router.patch(
  '/services/:technicianServiceId',
  validation.updateService,
  validate,
  asyncHandler(controller.updateService),
);
router.delete(
  '/services/:technicianServiceId',
  validation.updateService,
  validate,
  asyncHandler(controller.removeService),
);

// Weekly schedule
router.get('/schedule', asyncHandler(controller.getSchedule));
router.put('/schedule', validation.setSchedule, validate, asyncHandler(controller.setSchedule));

// Booking requests
router.get(
  '/bookings',
  validation.listBookings,
  validate,
  asyncHandler(controller.listBookings),
);
router.patch(
  '/bookings/:bookingId/respond',
  validation.respond,
  validate,
  asyncHandler(controller.respond),
);
router.patch(
  '/bookings/:bookingId/status',
  validation.updateStatus,
  validate,
  asyncHandler(controller.updateStatus),
);
router.patch(
  '/bookings/:bookingId/cancel',
  validation.cancelBooking,
  validate,
  asyncHandler(controller.cancelBooking),
);
router.get('/stats', asyncHandler(controller.getStats));

module.exports = router;

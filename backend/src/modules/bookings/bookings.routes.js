'use strict';

const express = require('express');
const controller = require('./bookings.controller');
const validation = require('./bookings.validation');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');

/*
 * Mounted at /bookings with authenticate + authorize('customer')
 * in routes/index.js.
 */
const router = express.Router();

router.post('/', validation.createBooking, validate, asyncHandler(controller.create));
router.get('/', validation.listBookings, validate, asyncHandler(controller.list));
router.get('/:bookingId', asyncHandler(controller.detail));
router.patch(
  '/:bookingId/cancel',
  validation.cancelBooking,
  validate,
  asyncHandler(controller.cancel),
);
router.post(
  '/:bookingId/review',
  validation.createReview,
  validate,
  asyncHandler(controller.review),
);

module.exports = router;

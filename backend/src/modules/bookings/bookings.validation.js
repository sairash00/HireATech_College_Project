'use strict';

const { body, param, query } = require('express-validator');

const SLOTS = ['morning', 'noon', 'evening', 'night'];
const BOOKING_STATUSES = [
  'pending',
  'accepted',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
  'expired',
];

const bookingIdParam = param('bookingId').isInt({ min: 1 }).withMessage('Invalid booking id');

const createBooking = [
  body('technician_service_id')
    .isInt({ min: 1 })
    .withMessage('technician_service_id is required'),
  body('booking_date')
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('booking_date must be YYYY-MM-DD'),
  body('slot').isIn(SLOTS).withMessage(`slot must be one of: ${SLOTS.join(', ')}`),
  body('customer_note')
    .optional({ values: 'falsy' })
    .isString()
    .isLength({ max: 1000 })
    .withMessage('customer_note must be at most 1000 characters'),
];

const listBookings = [
  query('status').optional().isIn(BOOKING_STATUSES),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const cancelBooking = [
  bookingIdParam,
  body('reason').optional({ values: 'falsy' }).isString().isLength({ min: 3, max: 500 }),
];

const createReview = [
  bookingIdParam,
  body('rating').isInt({ min: 1, max: 5 }).withMessage('rating must be between 1 and 5'),
  body('comment').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
];

module.exports = { createBooking, listBookings, cancelBooking, createReview };

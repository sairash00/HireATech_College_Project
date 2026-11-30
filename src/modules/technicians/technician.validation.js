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
const technicianServiceIdParam = param('technicianServiceId')
  .isInt({ min: 1 })
  .withMessage('Invalid offered-service id');

const updateProfile = [
  body('bio').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
  body('visit_charge')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('visit_charge must be a number >= 0'),
];

const setCategories = [
  body('category_ids')
    .isArray({ max: 3 })
    .withMessage('category_ids must be an array of at most 3 category ids')
    .custom((ids) => ids.every((id) => Number.isInteger(id) && id > 0))
    .withMessage('Every category id must be a positive integer'),
];

const addService = [
  body('service_id').isInt({ min: 1 }).withMessage('service_id is required'),
  body('price').isFloat({ min: 0 }).withMessage('price must be a number >= 0'),
];

const updateService = [
  technicianServiceIdParam,
  body('price').optional().isFloat({ min: 0 }).withMessage('price must be a number >= 0'),
  body('is_active').optional().isBoolean(),
];

const setSchedule = [
  body('schedule')
    .isArray({ max: 28 })
    .withMessage('schedule must be an array of at most 28 entries')
    .custom((entries) =>
      entries.every(
        (entry) =>
          entry &&
          Number.isInteger(entry.day_of_week) &&
          entry.day_of_week >= 1 &&
          entry.day_of_week <= 7 &&
          SLOTS.includes(entry.slot) &&
          (entry.is_available === undefined || typeof entry.is_available === 'boolean'),
      ),
    )
    .withMessage('Each entry needs day_of_week (1-7), slot (morning/noon/evening/night)'),
];

const listBookings = [
  query('status').optional().isIn(BOOKING_STATUSES),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const respond = [
  bookingIdParam,
  body('action').isIn(['accept', 'reject']).withMessage('action must be accept or reject'),
];

const updateStatus = [
  bookingIdParam,
  body('action').isIn(['start', 'complete']).withMessage('action must be start or complete'),
];

const cancelBooking = [
  bookingIdParam,
  body('reason').optional({ values: 'falsy' }).isString().isLength({ min: 3, max: 500 }),
];

module.exports = {
  updateProfile,
  setCategories,
  addService,
  updateService,
  setSchedule,
  listBookings,
  respond,
  updateStatus,
  cancelBooking,
};

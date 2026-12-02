'use strict';

const { body, param, query } = require('express-validator');

const USER_ROLES = ['customer', 'technician', 'admin'];
const ACCOUNT_STATUSES = ['active', 'suspended', 'deactivated'];
const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'suspended'];
const BOOKING_STATUSES = [
  'pending',
  'accepted',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
  'expired',
];

const userIdParam = param('userId').isInt({ min: 1 }).withMessage('Invalid user id');
const technicianIdParam = param('technicianId')
  .isInt({ min: 1 })
  .withMessage('Invalid technician id');
const categoryIdParam = param('categoryId')
  .isInt({ min: 1 })
  .withMessage('Invalid category id');
const serviceIdParam = param('serviceId').isInt({ min: 1 }).withMessage('Invalid service id');
const bookingIdParam = param('bookingId').isInt({ min: 1 }).withMessage('Invalid booking id');

const listUsers = [
  query('role').optional().isIn(USER_ROLES),
  query('status').optional().isIn(ACCOUNT_STATUSES),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const updateUserStatus = [
  userIdParam,
  body('status').isIn(ACCOUNT_STATUSES).withMessage('Invalid account status'),
];

const listTechnicians = [
  query('approval_status').optional().isIn(APPROVAL_STATUSES),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const setApproval = [
  technicianIdParam,
  body('status')
    .isIn(['approved', 'rejected', 'suspended'])
    .withMessage('status must be approved, rejected or suspended'),
];

const createCategory = [
  body('category_name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Category name must be 2-100 characters'),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
];

const updateCategory = [
  categoryIdParam,
  body('category_name').optional().trim().isLength({ min: 2, max: 100 }),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
  body('is_active').optional().isBoolean(),
];

const listServices = [
  query('category_id').optional().isInt({ min: 1 }),
];

const createService = [
  body('category_id').isInt({ min: 1 }).withMessage('category_id is required'),
  body('service_name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Service name must be 2-120 characters'),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
];

const updateService = [
  serviceIdParam,
  body('category_id').optional().isInt({ min: 1 }),
  body('service_name').optional().trim().isLength({ min: 2, max: 120 }),
  body('description').optional({ values: 'falsy' }).isString().isLength({ max: 2000 }),
  body('is_active').optional().isBoolean(),
];

const listBookings = [
  query('status').optional().isIn(BOOKING_STATUSES),
  query('technician_id').optional().isInt({ min: 1 }),
  query('customer_id').optional().isInt({ min: 1 }),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const cancelBooking = [
  bookingIdParam,
  body('reason')
    .trim()
    .isLength({ min: 3, max: 500 })
    .withMessage('A cancellation reason (3-500 characters) is required'),
];

module.exports = {
  listUsers,
  updateUserStatus,
  listTechnicians,
  setApproval,
  createCategory,
  updateCategory,
  listServices,
  createService,
  updateService,
  listBookings,
  cancelBooking,
};

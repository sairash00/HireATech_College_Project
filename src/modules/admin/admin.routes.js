'use strict';

const express = require('express');
const controller = require('./admin.controller');
const validation = require('./admin.validation');
const validate = require('../../middleware/validate');
const asyncHandler = require('../../utils/asyncHandler');

/*
 * Mounted at /admin with authenticate + authorize('admin') in routes/index.js.
 */
const router = express.Router();

// Users & technicians
router.get('/users', validation.listUsers, validate, asyncHandler(controller.listUsers));
router.patch(
  '/users/:userId/status',
  validation.updateUserStatus,
  validate,
  asyncHandler(controller.updateUserStatus),
);
router.get(
  '/technicians',
  validation.listTechnicians,
  validate,
  asyncHandler(controller.listTechnicians),
);
router.patch(
  '/technicians/:technicianId/approval',
  validation.setApproval,
  validate,
  asyncHandler(controller.setApproval),
);

// Categories
router.get('/categories', asyncHandler(controller.listCategories));
router.post(
  '/categories',
  validation.createCategory,
  validate,
  asyncHandler(controller.createCategory),
);
router.patch(
  '/categories/:categoryId',
  validation.updateCategory,
  validate,
  asyncHandler(controller.updateCategory),
);
router.delete(
  '/categories/:categoryId',
  validation.updateCategory,
  validate,
  asyncHandler(controller.deleteCategory),
);

// Services
router.get('/services', validation.listServices, validate, asyncHandler(controller.listServices));
router.post(
  '/services',
  validation.createService,
  validate,
  asyncHandler(controller.createService),
);
router.patch(
  '/services/:serviceId',
  validation.updateService,
  validate,
  asyncHandler(controller.updateService),
);
router.delete(
  '/services/:serviceId',
  validation.updateService,
  validate,
  asyncHandler(controller.deleteService),
);

// Bookings & stats
router.get('/bookings', validation.listBookings, validate, asyncHandler(controller.listBookings));
router.patch(
  '/bookings/:bookingId/cancel',
  validation.cancelBooking,
  validate,
  asyncHandler(controller.cancelBooking),
);
router.get('/stats', asyncHandler(controller.getStats));

module.exports = router;

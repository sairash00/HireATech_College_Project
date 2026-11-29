'use strict';

const express = require('express');
const controller = require('./auth.controller');
const validation = require('./auth.validation');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/auth');
const asyncHandler = require('../../utils/asyncHandler');

const router = express.Router();

router.post(
  '/register/customer',
  validation.registerCustomer,
  validate,
  asyncHandler(controller.registerCustomer),
);

router.post(
  '/register/technician',
  validation.registerTechnician,
  validate,
  asyncHandler(controller.registerTechnician),
);

router.post('/login', validation.login, validate, asyncHandler(controller.login));

router.post('/logout', authenticate, asyncHandler(controller.logout));

router.get('/me', authenticate, asyncHandler(controller.me));

router.patch('/me', authenticate, validation.updateMe, validate, asyncHandler(controller.updateMe));

module.exports = router;

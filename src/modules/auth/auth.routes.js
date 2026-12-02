'use strict';

const express = require('express');
const controller = require('./auth.controller');
const validation = require('./auth.validation');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/auth');
const {
  loginLimiter,
  registerLimiter,
  otpLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
} = require('../../middleware/rateLimit');
const asyncHandler = require('../../utils/asyncHandler');

const router = express.Router();

router.post(
  '/register/customer',
  registerLimiter,
  validation.registerCustomer,
  validate,
  asyncHandler(controller.registerCustomer),
);

router.post(
  '/register/technician',
  registerLimiter,
  validation.registerTechnician,
  validate,
  asyncHandler(controller.registerTechnician),
);

router.post(
  '/login',
  loginLimiter,
  validation.login,
  validate,
  asyncHandler(controller.login),
);

router.post(
  '/verify-email',
  otpLimiter,
  validation.verifyEmail,
  validate,
  asyncHandler(controller.verifyEmail),
);

router.post(
  '/resend-verification',
  otpLimiter,
  validation.resendVerification,
  validate,
  asyncHandler(controller.resendVerification),
);

// Forgot password. Strict per-IP caps: one endpoint sends emails, the other
// brute-forces codes.
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validation.forgotPassword,
  validate,
  asyncHandler(controller.forgotPassword),
);

router.post(
  '/reset-password',
  resetPasswordLimiter,
  validation.resetPassword,
  validate,
  asyncHandler(controller.resetPassword),
);

router.post('/logout', authenticate, asyncHandler(controller.logout));

router.get('/me', authenticate, asyncHandler(controller.me));

router.patch('/me', authenticate, validation.updateMe, validate, asyncHandler(controller.updateMe));

module.exports = router;

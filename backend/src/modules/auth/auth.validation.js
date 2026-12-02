'use strict';

const { body } = require('express-validator');

const email = body('email')
  .isEmail()
  .withMessage('A valid email is required')
  .normalizeEmail();

const password = body('password')
  .isString()
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters');

const fullName = body('full_name')
  .trim()
  .isLength({ min: 2, max: 120 })
  .withMessage('Full name must be 2-120 characters');

const phone = body('phone')
  .optional({ values: 'falsy' })
  .isString()
  .isLength({ min: 7, max: 20 })
  .withMessage('Phone must be 7-20 characters');

const areaId = body('area_id')
  .optional({ values: 'falsy' })
  .isInt({ min: 1 })
  .withMessage('area_id must be a positive integer');

const landmark = body('landmark')
  .optional({ values: 'falsy' })
  .isString()
  .trim()
  .isLength({ max: 200 })
  .withMessage('landmark must be at most 200 characters');

const registerCustomer = [fullName, email, phone, password, areaId, landmark];

const registerTechnician = [
  fullName,
  email,
  phone,
  password,
  areaId,
  body('bio').optional({ values: 'falsy' }).isString().isLength({ max: 1000 }),
  landmark,
];

const login = [body('email').isEmail().withMessage('A valid email is required'), body('password').isString().notEmpty()];

const challengeId = body('challenge_id')
  .isString()
  .trim()
  .isLength({ min: 20, max: 200 })
  .withMessage('challenge_id is required');

const otpCode = body('code')
  .isString()
  .trim()
  .matches(/^\d{6}$/)
  .withMessage('Code must be exactly 6 digits');

const verifyEmail = [challengeId, otpCode];

const resendVerification = [email];

// Forgot / reset password. Both take an email; the reset also takes the
// 6-digit code and the new password.
const forgotPassword = [email];

const resetPassword = [
  email,
  otpCode,
  body('new_password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
];

const updateMe = [
  body('full_name').optional().trim().isLength({ min: 2, max: 120 }),
  phone,
  areaId,
  landmark,
];

module.exports = {
  registerCustomer,
  registerTechnician,
  login,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  updateMe,
};

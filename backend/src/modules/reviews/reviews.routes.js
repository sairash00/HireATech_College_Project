'use strict';

const express = require('express');
const controller = require('./reviews.controller');
const asyncHandler = require('../../utils/asyncHandler');

const router = express.Router();

// Public: reviews for a technician.
router.get('/technician/:technicianId', asyncHandler(controller.listByTechnician));

module.exports = router;

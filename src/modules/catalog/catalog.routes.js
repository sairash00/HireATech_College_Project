'use strict';

const express = require('express');
const controller = require('./catalog.controller');
const asyncHandler = require('../../utils/asyncHandler');

const router = express.Router();

// Public discovery endpoints (no login required).
router.get('/areas', asyncHandler(controller.listAreas));
router.get('/categories', asyncHandler(controller.listCategories));
router.get('/categories/:categoryId/services', asyncHandler(controller.listServicesByCategory));
router.get('/technicians', asyncHandler(controller.searchTechnicians));
router.get('/technicians/:technicianId', asyncHandler(controller.getTechnician));

module.exports = router;

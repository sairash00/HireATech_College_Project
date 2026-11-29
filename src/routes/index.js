'use strict';

const express = require('express');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

const authRoutes = require('../modules/auth/auth.routes');
const catalogRoutes = require('../modules/catalog/catalog.routes');
const adminRoutes = require('../modules/admin/admin.routes');
const technicianRoutes = require('../modules/technicians/technician.routes');
const bookingRoutes = require('../modules/bookings/bookings.routes');
const reviewRoutes = require('../modules/reviews/reviews.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/catalog', catalogRoutes);

// Role-protected areas. Ownership/eligibility rules live in the services.
router.use('/admin', authenticate, authorize('admin'), adminRoutes);
router.use('/technician', authenticate, authorize('technician'), technicianRoutes);
router.use('/bookings', authenticate, authorize('customer'), bookingRoutes);
router.use('/reviews', reviewRoutes);

module.exports = router;

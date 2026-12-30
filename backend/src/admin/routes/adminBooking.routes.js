const express = require('express');
const adminBookingController = require('../controllers/adminBooking.controller.js');
const { authenticate, requireAdmin } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Admin giám sát toàn bộ đơn đặt phòng & hoa hồng toàn sàn
router.get('/admin/all', authenticate, requireAdmin, adminBookingController.listAdminBookings);

module.exports = router;

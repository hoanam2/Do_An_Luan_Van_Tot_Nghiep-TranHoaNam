const express = require('express');
const vendorBookingController = require('../controllers/vendorBooking.controller.js');
const { authenticate, requireVendor } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Nhà cung cấp quản lý danh sách đơn & cập nhật trạng thái nhận/trả phòng
router.get('/vendor/list', authenticate, requireVendor, vendorBookingController.listVendorBookings);
router.patch('/:id/status', authenticate, requireVendor, vendorBookingController.updateBookingStatus);

module.exports = router;

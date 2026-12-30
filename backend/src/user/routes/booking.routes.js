const express = require('express');
const bookingController = require('../controllers/booking.controller.js');
const { ROLES, authenticate, authorize } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Danh sách đơn của khách hàng (đặt trước /:id)
router.get('/my-bookings', authenticate, authorize(ROLES.USER), bookingController.listMyBookings);

// Tạo đơn (chỉ khách hàng USER), xem chi tiết & hủy đơn
router.post('/', authenticate, authorize(ROLES.USER), bookingController.createBooking);
router.get('/:id', authenticate, bookingController.getBookingById);
router.patch('/:id/cancel', authenticate, bookingController.cancelBooking);

module.exports = router;

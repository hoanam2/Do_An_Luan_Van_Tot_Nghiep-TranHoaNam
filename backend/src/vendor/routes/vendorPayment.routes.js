const express = require('express');
const vendorPaymentController = require('../controllers/vendorPayment.controller.js');
const { authenticate } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Nhà cung cấp xác nhận thu tiền mặt tại quầy lễ tân
router.post('/booking/:bookingId/collect-cash', authenticate, vendorPaymentController.collectCashAtCounter);

module.exports = router;

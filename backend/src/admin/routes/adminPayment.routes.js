const express = require('express');
const adminPaymentController = require('../controllers/adminPayment.controller.js');
const { authenticate, requireAdmin } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Admin quản lý & đối soát toàn bộ giao dịch thanh toán trên sàn
router.get('/admin/all', authenticate, requireAdmin, adminPaymentController.listAllPaymentsAdmin);

module.exports = router;

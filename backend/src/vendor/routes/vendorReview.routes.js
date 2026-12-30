const express = require('express');
const vendorReviewController = require('../controllers/vendorReview.controller.js');
const { authenticate, requireVendor } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Nhà cung cấp phản hồi đánh giá của khách hàng
router.patch('/:id/reply', authenticate, requireVendor, vendorReviewController.replyReview);

module.exports = router;

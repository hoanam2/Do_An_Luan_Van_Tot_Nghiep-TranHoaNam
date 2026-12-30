const express = require('express');
const adminReviewController = require('../controllers/adminReview.controller.js');
const { authenticate, requireAdmin } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Admin xem toàn bộ đánh giá & kiểm duyệt hiển thị/ẩn trên sàn
router.get('/admin/all', authenticate, requireAdmin, adminReviewController.listAllReviewsAdmin);
router.patch('/:id/moderation', authenticate, requireAdmin, adminReviewController.moderateReviewAdmin);

module.exports = router;

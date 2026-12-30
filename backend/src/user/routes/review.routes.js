const express = require('express');
const reviewController = require('../controllers/review.controller.js');
const { authenticate } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Công khai xem đánh giá theo khách sạn
router.get('/hotel/:hotelId', reviewController.listReviewsByHotel);

// Khách hàng đăng / sửa / xóa đánh giá
router.post('/', authenticate, reviewController.createReview);
router.put('/:id', authenticate, reviewController.updateReview);
router.delete('/:id', authenticate, reviewController.deleteReview);

module.exports = router;

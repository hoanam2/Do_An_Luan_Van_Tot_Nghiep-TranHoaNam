const express = require('express');
const adminHotelController = require('../controllers/adminHotel.controller.js');
const { authenticate, requireAdmin } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Admin kiểm duyệt danh sách & trạng thái hiển thị khách sạn toàn sàn
router.get('/admin/all', authenticate, requireAdmin, adminHotelController.listHotelsAdmin);
router.patch('/:id/approval', authenticate, requireAdmin, adminHotelController.approveHotelAdmin);

module.exports = router;

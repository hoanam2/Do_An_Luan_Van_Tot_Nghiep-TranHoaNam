const express = require('express');
const adminVendorController = require('../controllers/adminVendor.controller.js');
const { authenticate, requireAdmin } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Admin quản lý danh sách đối tác, xem chi tiết hồ sơ/hợp đồng, duyệt, đề xuất hoa hồng & chấm dứt hợp tác
router.get('/', authenticate, requireAdmin, adminVendorController.listVendorsAdmin);
router.get('/:id/detail', authenticate, requireAdmin, adminVendorController.getVendorDetailAdmin);
router.patch('/:id/approval', authenticate, requireAdmin, adminVendorController.approveVendorAdmin);
router.post('/:id/commission-proposal', authenticate, requireAdmin, adminVendorController.proposeCommissionAdmin);
router.post('/:id/terminate', authenticate, requireAdmin, adminVendorController.terminateVendorAdmin);

module.exports = router;

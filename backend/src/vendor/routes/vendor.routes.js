const express = require('express');
const vendorController = require('../controllers/vendor.controller.js');
const { authenticate } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Nhà cung cấp đăng ký/xem/cập nhật, tạm ngưng/mở lại dịch vụ, chấm dứt hợp tác & phản hồi đề xuất hoa hồng
router.post('/register', authenticate, vendorController.registerVendorProfile);
router.get('/me', authenticate, vendorController.getMyVendorProfile);
router.put('/me', authenticate, vendorController.updateMyVendorProfile);
router.post('/me/pause', authenticate, vendorController.pauseMyService);
router.post('/me/resume', authenticate, vendorController.resumeMyService);
router.post('/me/terminate', authenticate, vendorController.terminateMyCooperation);
router.post('/me/commission-proposal/respond', authenticate, vendorController.respondCommissionProposalVendor);

module.exports = router;

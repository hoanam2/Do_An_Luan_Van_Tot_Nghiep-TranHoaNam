const express = require('express');
const vendorReportController = require('../controllers/vendorReport.controller.js');
const { authenticate, requireVendor } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Báo cáo tổng quan & doanh thu dành cho Nhà cung cấp
router.get('/vendor/overview', authenticate, requireVendor, vendorReportController.getVendorOverview);
router.get('/vendor/revenue', authenticate, requireVendor, vendorReportController.getVendorRevenue);

module.exports = router;

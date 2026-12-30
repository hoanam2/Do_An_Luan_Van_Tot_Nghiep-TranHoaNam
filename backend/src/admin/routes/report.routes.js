const express = require('express');
const reportController = require('../controllers/report.controller.js');
const { authenticate, requireAdmin } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Báo cáo & quản trị khách hàng toàn sàn (Admin)
router.get('/admin/overview', authenticate, requireAdmin, reportController.getAdminOverview);
router.get('/admin/revenue', authenticate, requireAdmin, reportController.getAdminRevenue);
router.get('/admin/customers', authenticate, requireAdmin, reportController.listCustomersAdmin);
router.get('/admin/customers/:id/history', authenticate, requireAdmin, reportController.getCustomerHistoryAdmin);
router.patch('/admin/users/:id/status', authenticate, requireAdmin, reportController.updateUserStatusAdmin);

module.exports = router;

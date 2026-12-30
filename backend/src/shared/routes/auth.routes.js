const express = require('express');
const authController = require('../controllers/auth.controller.js');
const {
  authenticate,
  requireAdmin,
  requireVendor,
  requireApprovedVendor,
} = require('../middlewares/auth.middleware.js');
const { authLoginLimiter, authOtpLimiter } = require('../middlewares/rateLimit.middleware.js');

const router = express.Router();

// Public Auth Routes (được bảo vệ bằng express-rate-limit)
router.post('/register', authOtpLimiter, authController.register);
router.post('/verify-otp', authOtpLimiter, authController.verifyOtp);
router.post('/resend-otp', authOtpLimiter, authController.resendOtp);
router.post('/login', authLoginLimiter, authController.login);
router.post('/forgot-password', authOtpLimiter, authController.forgotPassword);
router.post('/reset-password', authOtpLimiter, authController.resetPassword);

// Protected Auth Routes (Mọi vai trò đã đăng nhập)
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, authController.updateProfile);
router.put('/change-password', authenticate, authController.changePassword);

// Route kiểm tra nhanh phân quyền RBAC (User / Vendor / Admin)
router.get('/check/vendor', authenticate, requireVendor, (req, res) => {
  res.json({
    success: true,
    message: 'Xác thực quyền Vendor thành công.',
    user: req.user,
  });
});

router.get('/check/vendor-approved', authenticate, requireApprovedVendor, (req, res) => {
  res.json({
    success: true,
    message: 'Xác thực quyền Vendor đã duyệt thành công.',
    user: req.user,
  });
});

router.get('/check/admin', authenticate, requireAdmin, (req, res) => {
  res.json({
    success: true,
    message: 'Xác thực quyền Admin thành công.',
    user: req.user,
  });
});

module.exports = router;

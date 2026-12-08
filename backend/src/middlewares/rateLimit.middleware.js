/**
 * Middleware giới hạn tần suất request bằng thư viện express-rate-limit
 * để bảo vệ các endpoint xác thực khỏi brute-force và spam OTP.
 */
const rateLimit = require('express-rate-limit');

const authLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau 15 phút.',
  },
});

const authOtpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 phút
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Bạn yêu cầu mã OTP quá nhiều lần. Vui lòng đợi ít phút trước khi thử lại.',
  },
});

module.exports = {
  authLoginLimiter,
  authOtpLimiter,
};

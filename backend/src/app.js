const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const db = require('./shared/config/db');
const { prisma } = require('./shared/config/prisma');
const { verifyMailer } = require('./shared/utils/mailer');
const { startPaymentExpiryJob } = require('./user/services/paymentExpiry.service');
const { startPromotionRenewalJob } = require('./shared/services/promotionRenewal.service');
const authRoutes = require('./shared/routes/auth.routes.js');
const aiRoutes = require('./shared/routes/ai.routes.js');

// Admin routes
const categoryRoutes = require('./admin/routes/category.routes.js');
const eventRoutes = require('./admin/routes/event.routes.js');
const reportRoutes = require('./admin/routes/report.routes.js');
const adminPaymentRoutes = require('./admin/routes/adminPayment.routes.js');
const adminBookingRoutes = require('./admin/routes/adminBooking.routes.js');
const adminReviewRoutes = require('./admin/routes/adminReview.routes.js');
const adminVendorRoutes = require('./admin/routes/adminVendor.routes.js');
const adminHotelRoutes = require('./admin/routes/adminHotel.routes.js');

// Vendor routes
const vendorRoutes = require('./vendor/routes/vendor.routes.js');
const hotelRoutes = require('./vendor/routes/hotel.routes.js');
const roomRoutes = require('./vendor/routes/room.routes.js');
const voucherRoutes = require('./vendor/routes/voucher.routes.js');
const vendorPaymentRoutes = require('./vendor/routes/vendorPayment.routes.js');
const vendorBookingRoutes = require('./vendor/routes/vendorBooking.routes.js');
const vendorReviewRoutes = require('./vendor/routes/vendorReview.routes.js');
const vendorReportRoutes = require('./vendor/routes/vendorReport.routes.js');

// User routes
const bookingRoutes = require('./user/routes/booking.routes.js');
const paymentRoutes = require('./user/routes/payment.routes.js');
const reviewRoutes = require('./user/routes/review.routes.js');

const app = express();

// ============================================
// MIDDLEWARES TOÀN CỤC
// ============================================
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((s) => s.trim()) : true,
    credentials: true,
  })
);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ============================================
// HEALTH CHECK
// ============================================
app.get('/api/health', async (_req, res) => {
  try {
    const [row] = await prisma.$queryRaw`SELECT NOW() AS server_time, current_database() AS database`;
    return res.status(200).json({
      success: true,
      status: 'OK',
      service: 'StayWithUs API (Prisma ORM)',
      database: row.database,
      server_time: row.server_time,
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      status: 'DEGRADED',
      message: 'Không thể kết nối tới PostgreSQL.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// ============================================
// API ROUTES - PHÂN TÁCH THEO 4 CỤM VAI TRÒ
// (Route tĩnh /admin/* và /vendor/* được mount trước route động /:id)
// ============================================
app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/events', eventRoutes);

app.use('/api/vendors', vendorRoutes);
app.use('/api/vendors', adminVendorRoutes);

app.use('/api/hotels', adminHotelRoutes);
app.use('/api/hotels', hotelRoutes);

app.use('/api/rooms', roomRoutes);
app.use('/api/vouchers', voucherRoutes);

app.use('/api/bookings', adminBookingRoutes);
app.use('/api/bookings', vendorBookingRoutes);
app.use('/api/bookings', bookingRoutes);

app.use('/api/payments', adminPaymentRoutes);
app.use('/api/payments', vendorPaymentRoutes);
app.use('/api/payments', paymentRoutes);

app.use('/api/reviews', adminReviewRoutes);
app.use('/api/reviews', vendorReviewRoutes);
app.use('/api/reviews', reviewRoutes);

app.use('/api/reports', reportRoutes);
app.use('/api/reports', vendorReportRoutes);

// ============================================
// XỬ LÝ 404 NOT FOUND
// ============================================
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`,
  });
});

// ============================================
// XỬ LÝ LỖI TẬP TRUNG (GLOBAL ERROR HANDLER)
// ============================================
app.use((err, _req, res, _next) => {
  if (err.code === '23505' || err.code === 'P2002') {
    const targetText = Array.isArray(err.meta?.target)
      ? err.meta.target.join(',').toLowerCase()
      : String(err.detail || err.meta?.target || '').toLowerCase();
    const msg =
      targetText.includes('email') || targetText.includes('sdt') || targetText.includes('ma_so_thue')
        ? 'Thông tin của người đăng ký đã bị trùng. Vui lòng kiểm tra lại email, số điện thoại hoặc mã số thuế và nhập lại.'
        : 'Thông tin nhập vào đã tồn tại trong hệ thống. Vui lòng kiểm tra và nhập lại.';
    return res.status(409).json({
      success: false,
      message: msg,
    });
  }

  if (err.code === '23503' || err.code === 'P2003') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu tham chiếu không tồn tại hoặc đang được sử dụng (vi phạm khóa ngoại).',
      detail: process.env.NODE_ENV === 'development' ? err.detail || err.meta?.field_name : undefined,
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Không tìm thấy bản ghi cần thao tác.',
    });
  }

  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      message: 'Dữ liệu không thỏa mãn ràng buộc hợp lệ của cơ sở dữ liệu (CHECK constraint).',
      detail: process.env.NODE_ENV === 'development' ? err.detail : undefined,
    });
  }

  if (err.code === '22P02') {
    return res.status(400).json({
      success: false,
      message: 'Kiểu dữ liệu tham số đầu vào không hợp lệ.',
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

// ============================================
// KHỞI ĐỘNG SERVER KHI CHẠY TRỰC TIẾP `node src/app.js`
// ============================================
const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    await db.testConnection();
    await verifyMailer().catch((err) => {
      console.warn('[Mailer] Không thể xác minh SMTP:', err.message);
    });

    app.listen(PORT, () => {
      console.log(`[Server] StayWithUs API đang chạy tại http://localhost:${PORT}`);
      startPaymentExpiryJob();
      startPromotionRenewalJob();
    });
  } catch (error) {
    console.error('[Server] Khởi động thất bại:', error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;

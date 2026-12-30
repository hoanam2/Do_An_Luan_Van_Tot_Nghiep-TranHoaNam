const { prisma } = require('../../shared/config/prisma');
const { ROLES, formatStatusLabel } = require('../../shared/constants');
const {
  isVnpayConfigured,
  buildVnpayPaymentUrl,
  verifyVnpaySignature,
  getVnpayResponseMessage,
} = require('../services/vnpay.service.js');

/**
 * Hàm dùng chung xử lý kết quả giao dịch từ VNPAY (cho cả Return URL và IPN Webhook).
 * - Kiểm tra chữ ký HMAC-SHA512.
 * - Kiểm tra khớp mã giao dịch & số tiền.
 * - Thành công (00) -> cập nhật DA_THANH_TOAN + xác nhận đơn DA_XAC_NHAN.
 * - Thất bại / Hủy (24) / Hết hạn 15p (11) -> đánh dấu THAT_BAI + tự động hủy đơn DA_HUY.
 */
const settleVnpayCallback = async (queryParams) => {
  const isValidSig = verifyVnpaySignature(queryParams);
  if (!isValidSig) {
    return {
      rspCode: '97',
      rspMessage: 'Invalid Checksum',
      verified: false,
      paid: false,
      message: 'Chữ ký bảo mật VNPAY không hợp lệ (nghi ngờ giả mạo dữ liệu).',
    };
  }

  const txnRef = String(queryParams.vnp_TxnRef || '').trim();
  const responseCode = String(queryParams.vnp_ResponseCode || '').trim();
  const txnStatus = String(queryParams.vnp_TransactionStatus || responseCode).trim();
  const vnpAmount = Number(queryParams.vnp_Amount || 0) / 100;
  const vnpTxnNo = String(queryParams.vnp_TransactionNo || '').trim();

  const payment = await prisma.thanh_toan.findFirst({
    where: { ma_giao_dich: txnRef },
    include: {
      don_dat_phong: {
        include: {
          khach_san: { select: { ten_khachsan: true } },
        },
      },
    },
    orderBy: { id_thanhtoan: 'desc' },
  });

  if (!payment) {
    return {
      rspCode: '01',
      rspMessage: 'Order not found',
      verified: true,
      paid: false,
      message: 'Không tìm thấy giao dịch thanh toán tương ứng trong hệ thống.',
    };
  }

  const expectedAmount = Number(payment.so_tien || 0);
  if (Math.abs(expectedAmount - vnpAmount) > 1) {
    return {
      rspCode: '04',
      rspMessage: 'Invalid amount',
      verified: true,
      paid: false,
      id_dondat: Number(payment.id_dondat),
      id_thanhtoan: Number(payment.id_thanhtoan),
      message: 'Số tiền thanh toán từ VNPAY không khớp với giá trị đơn đặt phòng.',
    };
  }

  const currentPayStatus = String(payment.trang_thai_tt || '').toUpperCase();
  const bookingId = Number(payment.id_dondat);
  const paymentId = Number(payment.id_thanhtoan);

  // Idempotent: nếu đã xử lý thành công trước đó (VD: IPN chạy trước Return URL)
  if (currentPayStatus === 'DA_THANH_TOAN') {
    return {
      rspCode: '02',
      rspMessage: 'Order already confirmed',
      verified: true,
      paid: true,
      id_dondat: bookingId,
      id_thanhtoan: paymentId,
      ma_giao_dich: payment.ma_giao_dich,
      vnp_transaction_no: vnpTxnNo || null,
      response_code: responseCode || '00',
      hotel_name: payment.don_dat_phong?.khach_san?.ten_khachsan || 'Khách sạn',
      amount: expectedAmount,
      message: 'Giao dịch VNPAY đã được xác nhận thanh toán thành công!',
    };
  }

  const isSuccess = responseCode === '00' && txnStatus === '00';

  if (isSuccess) {
    await prisma.$transaction(async (tx) => {
      await tx.thanh_toan.update({
        where: { id_thanhtoan: payment.id_thanhtoan },
        data: { trang_thai_tt: 'DA_THANH_TOAN' },
      });

      await tx.thanh_toan.updateMany({
        where: {
          id_dondat: payment.id_dondat,
          id_thanhtoan: { not: payment.id_thanhtoan },
          trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
        },
        data: { trang_thai_tt: 'THAT_BAI' },
      });

      const bkStatus = String(payment.don_dat_phong?.trang_thai_don || '').toUpperCase();
      if (bkStatus === 'CHO_XAC_NHAN') {
        await tx.don_dat_phong.update({
          where: { id_dondat: payment.id_dondat },
          data: { trang_thai_don: 'DA_XAC_NHAN' },
        });
      }
    });

    return {
      rspCode: '00',
      rspMessage: 'Confirm Success',
      verified: true,
      paid: true,
      id_dondat: bookingId,
      id_thanhtoan: paymentId,
      ma_giao_dich: payment.ma_giao_dich,
      vnp_transaction_no: vnpTxnNo || null,
      response_code: '00',
      hotel_name: payment.don_dat_phong?.khach_san?.ten_khachsan || 'Khách sạn',
      amount: expectedAmount,
      message: `Thanh toán VNPAY thành công cho đơn đặt phòng #${bookingId}!`,
    };
  }

  // Giao dịch thất bại / khách bấm hủy (24) / hết hạn 15 phút (11) -> hủy đơn tự động
  await prisma.$transaction(async (tx) => {
    await tx.thanh_toan.update({
      where: { id_thanhtoan: payment.id_thanhtoan },
      data: { trang_thai_tt: 'THAT_BAI' },
    });

    const bkStatus = String(payment.don_dat_phong?.trang_thai_don || '').toUpperCase();
    if (bkStatus === 'CHO_XAC_NHAN') {
      await tx.don_dat_phong.update({
        where: { id_dondat: payment.id_dondat },
        data: { trang_thai_don: 'DA_HUY' },
      });
    }
  });

  return {
    rspCode: '00',
    rspMessage: 'Confirm Success',
    verified: true,
    paid: false,
    cancelled: true,
    id_dondat: bookingId,
    id_thanhtoan: paymentId,
    ma_giao_dich: payment.ma_giao_dich,
    response_code: responseCode,
    hotel_name: payment.don_dat_phong?.khach_san?.ten_khachsan || 'Khách sạn',
    amount: expectedAmount,
    message: getVnpayResponseMessage(responseCode),
  };
};

/**
 * POST /api/payments/vnpay/create-url
 * Tạo giao dịch CHO_THANH_TOAN và trả về URL chuyển hướng sang VNPAY Sandbox (hiệu lực 15 phút).
 */
const createVnpayPaymentUrl = async (req, res, next) => {
  try {
    if (!isVnpayConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'VNPAY_NOT_CONFIGURED',
        message:
          'Cổng thanh toán VNPAY Sandbox chưa được cấu hình. Vui lòng thêm VNP_TMN_CODE và VNP_HASH_SECRET vào file backend/.env rồi khởi động lại server.',
      });
    }

    const bookingId = Number(req.body.id_dondat);
    const bankCode = String(req.body.bank_code || '').trim();
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ success: false, message: 'Mã đơn đặt phòng không hợp lệ.' });
    }

    const payment = await prisma.$transaction(async (tx) => {
      const booking = await tx.don_dat_phong.findUnique({
        where: { id_dondat: BigInt(bookingId) },
        include: { khach_san: { include: { ho_so_ncc: true } } },
      });

      if (!booking) {
        const err = new Error('Không tìm thấy đơn đặt phòng.');
        err.statusCode = 404;
        throw err;
      }

      const canPay =
        req.user.vai_tro === ROLES.ADMIN ||
        Number(booking.id_nguoidung) === Number(req.user.id_nguoidung);
      if (!canPay) {
        const err = new Error('Bạn không có quyền thanh toán cho đơn đặt phòng này.');
        err.statusCode = 403;
        throw err;
      }

      const bookingStatus = String(booking.trang_thai_don).toUpperCase();
      if (['DA_HUY', 'TU_CHOI'].includes(bookingStatus)) {
        const err = new Error(
          `Đơn đặt phòng đang ở trạng thái "${formatStatusLabel(bookingStatus)}", không thể thanh toán.`
        );
        err.statusCode = 400;
        throw err;
      }

      const paidCheck = await tx.thanh_toan.findFirst({
        where: {
          id_dondat: BigInt(bookingId),
          trang_thai_tt: { equals: 'DA_THANH_TOAN', mode: 'insensitive' },
        },
        select: { id_thanhtoan: true },
      });
      if (paidCheck) {
        const err = new Error('Đơn đặt phòng này đã được thanh toán hoàn tất trước đó.');
        err.statusCode = 409;
        throw err;
      }

      // Tạo mã tham chiếu VNPAY duy nhất (chỉ gồm chữ và số, tối đa 100 ký tự)
      const txnRef = `VNP${bookingId}${Date.now()}`;

      const pendingExisting = await tx.thanh_toan.findFirst({
        where: {
          id_dondat: BigInt(bookingId),
          trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
        },
        orderBy: { id_thanhtoan: 'desc' },
      });

      if (pendingExisting) {
        return tx.thanh_toan.update({
          where: { id_thanhtoan: pendingExisting.id_thanhtoan },
          data: {
            phuong_thuc: 'VNPAY',
            so_tien: Number(booking.tong_tien),
            ma_giao_dich: txnRef,
            trang_thai_tt: 'CHO_THANH_TOAN',
          },
        });
      }

      return tx.thanh_toan.create({
        data: {
          id_dondat: BigInt(bookingId),
          phuong_thuc: 'VNPAY',
          so_tien: Number(booking.tong_tien),
          ma_giao_dich: txnRef,
          trang_thai_tt: 'CHO_THANH_TOAN',
        },
      });
    });

    const ipAddr =
      req.headers['x-forwarded-for'] ||
      req.socket?.remoteAddress ||
      req.ip ||
      '127.0.0.1';

    const paymentUrl = buildVnpayPaymentUrl({
      txnRef: payment.ma_giao_dich,
      amount: Number(payment.so_tien),
      orderInfo: `Thanh toan don dat phong StayWithUs #${bookingId}`,
      ipAddr,
      bankCode,
      expireMinutes: 15,
    });

    return res.status(200).json({
      success: true,
      message: 'Khởi tạo đường dẫn thanh toán VNPAY Sandbox thành công.',
      data: {
        payment_url: paymentUrl,
        id_thanhtoan: Number(payment.id_thanhtoan),
        id_dondat: bookingId,
        ma_giao_dich: payment.ma_giao_dich,
        so_tien: Number(payment.so_tien),
        expires_in_seconds: 900,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/payments/vnpay/return
 * Frontend trang /payment/vnpay-return chuyển tiếp toàn bộ query params vnp_* về đây để xác thực chữ ký.
 */
const handleVnpayReturn = async (req, res, next) => {
  try {
    const result = await settleVnpayCallback(req.query || {});
    return res.status(result.verified ? 200 : 400).json({
      success: result.verified,
      data: result,
      message: result.message,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/payments/vnpay/ipn
 * Webhook Server-to-Server chuẩn VNPAY IPN (trả đúng định dạng { RspCode, Message }).
 */
const handleVnpayIpn = async (req, res) => {
  try {
    const result = await settleVnpayCallback(req.query || {});
    return res.status(200).json({
      RspCode: result.rspCode,
      Message: result.rspMessage,
    });
  } catch (_error) {
    return res.status(200).json({
      RspCode: '99',
      Message: 'Unknown error',
    });
  }
};

module.exports = {
  createVnpayPaymentUrl,
  handleVnpayReturn,
  handleVnpayIpn,
};

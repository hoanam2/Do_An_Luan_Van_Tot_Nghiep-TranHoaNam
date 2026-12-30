const { prisma } = require('../../shared/config/prisma');

const ONLINE_PAYMENT_TIMEOUT_MS = 15 * 60 * 1000; // 15 phút
const SWEEP_INTERVAL_MS = 60 * 1000; // Quét định kỳ mỗi 60 giây

/**
 * Trích xuất timestamp (ms) từ mã giao dịch online:
 * - VNPAY: `VNP{bookingId}{13-digit-epoch-ms}`
 * - Khác:  `{PREFIX}-{13-digit-epoch-ms}-{RAND}`
 */
const extractCreatedAtMs = (txnCode) => {
  const raw = String(txnCode || '').trim();
  if (!raw) return null;

  const dashMatch = raw.match(/-(\d{13})-/);
  if (dashMatch) return Number(dashMatch[1]);

  const vnpMatch = raw.match(/(\d{13})$/);
  if (vnpMatch) return Number(vnpMatch[1]);

  return null;
};

/**
 * Tự động hủy các giao dịch thanh toán online quá hạn 15 phút chưa hoàn tất
 * (phòng trường hợp khách tắt trình duyệt / mất mạng ngang khi đang ở cổng thanh toán).
 */
const cleanupExpiredOnlinePayments = async () => {
  const now = Date.now();
  const pendingOnline = await prisma.thanh_toan.findMany({
    where: {
      trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
      phuong_thuc: { not: 'TIEN_MAT' },
      don_dat_phong: {
        trang_thai_don: { equals: 'CHO_XAC_NHAN', mode: 'insensitive' },
      },
    },
    select: {
      id_thanhtoan: true,
      id_dondat: true,
      ma_giao_dich: true,
    },
  });

  const expired = pendingOnline.filter((p) => {
    const createdAt = extractCreatedAtMs(p.ma_giao_dich);
    if (!createdAt || !Number.isFinite(createdAt)) return false;
    return now - createdAt >= ONLINE_PAYMENT_TIMEOUT_MS;
  });

  if (expired.length === 0) return 0;

  let cancelledCount = 0;
  for (const item of expired) {
    try {
      await prisma.$transaction(async (tx) => {
        await tx.thanh_toan.update({
          where: { id_thanhtoan: item.id_thanhtoan },
          data: { trang_thai_tt: 'THAT_BAI' },
        });
        await tx.don_dat_phong.updateMany({
          where: {
            id_dondat: item.id_dondat,
            trang_thai_don: 'CHO_XAC_NHAN',
          },
          data: { trang_thai_don: 'DA_HUY' },
        });
      });
      cancelledCount += 1;
    } catch (err) {
      console.warn(
        `[PaymentExpiry] Không thể tự hủy đơn #${Number(item.id_dondat)}:`,
        err.message
      );
    }
  }

  if (cancelledCount > 0) {
    console.log(
      `[PaymentExpiry] Đã tự động hủy ${cancelledCount} đơn thanh toán online quá hạn 15 phút.`
    );
  }
  return cancelledCount;
};

const startPaymentExpiryJob = () => {
  setTimeout(() => {
    cleanupExpiredOnlinePayments().catch((err) => {
      console.warn('[PaymentExpiry] Lỗi quét ban đầu:', err.message);
    });
  }, 5000);

  const timer = setInterval(() => {
    cleanupExpiredOnlinePayments().catch((err) => {
      console.warn('[PaymentExpiry] Lỗi quét định kỳ:', err.message);
    });
  }, SWEEP_INTERVAL_MS);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  return timer;
};

module.exports = {
  cleanupExpiredOnlinePayments,
  startPaymentExpiryJob,
};

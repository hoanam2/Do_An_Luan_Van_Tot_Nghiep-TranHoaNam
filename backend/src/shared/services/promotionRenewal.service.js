const { prisma } = require('../config/prisma');

const RENEW_DURATION_DAYS = 180;
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // Kiểm tra định kỳ mỗi 6 giờ

let renewalTimer = null;

/**
 * Tự động quét các mã giảm giá (khuyen_mai) và sự kiện đặc quyền (su_kien_dac_quyen)
 * đã hết hiệu lực (ngay_ketthuc < NOW()):
 * - Nếu voucher chưa gắn với đơn đặt phòng lịch sử: xóa bản ghi cũ và tạo mới với thời hạn hiệu lực mới (+180 ngày).
 * - Nếu voucher đã gắn với đơn lịch sử (khóa ngoại don_dat_phong): gia hạn thời gian trực tiếp để không mất lịch sử đơn.
 * - Với sự kiện đặc quyền hết hạn: xóa bản ghi cũ và tạo mới với thời hạn mới (+180 ngày, DANG_DIEN_RA).
 */
const renewExpiredPromotions = async () => {
  const now = new Date();
  const nextEnd = new Date(now.getTime() + RENEW_DURATION_DAYS * 24 * 60 * 60 * 1000);

  let renewedVouchers = 0;
  let renewedEvents = 0;

  try {
    const expiredVouchers = await prisma.khuyen_mai.findMany({
      where: { ngay_ketthuc: { lt: now } },
      include: { _count: { select: { don_dat_phong: true } } },
    });

    for (const v of expiredVouchers) {
      if (v._count.don_dat_phong === 0) {
        await prisma.$transaction(async (tx) => {
          await tx.khuyen_mai.delete({ where: { id_khuyenmai: v.id_khuyenmai } });
          await tx.khuyen_mai.create({
            data: {
              id_khachsan: v.id_khachsan,
              ma_voucher: v.ma_voucher,
              loai_giamgia: v.loai_giamgia,
              gia_tri_giam: v.gia_tri_giam,
              ngay_batdau: now,
              ngay_ketthuc: nextEnd,
            },
          });
        });
      } else {
        await prisma.khuyen_mai.update({
          where: { id_khuyenmai: v.id_khuyenmai },
          data: { ngay_batdau: now, ngay_ketthuc: nextEnd },
        });
      }
      renewedVouchers += 1;
    }

    const expiredEvents = await prisma.su_kien_dac_quyen.findMany({
      where: { ngay_ketthuc: { lt: now } },
    });

    for (const ev of expiredEvents) {
      await prisma.$transaction(async (tx) => {
        await tx.su_kien_dac_quyen.delete({ where: { id_sukien: ev.id_sukien } });
        await tx.su_kien_dac_quyen.create({
          data: {
            tieu_de: ev.tieu_de,
            mo_ta: ev.mo_ta,
            doi_tuong: ev.doi_tuong,
            dac_quyen: ev.dac_quyen,
            ma_voucher_kem: ev.ma_voucher_kem,
            ngay_batdau: now,
            ngay_ketthuc: nextEnd,
            trang_thai: 'DANG_DIEN_RA',
          },
        });
      });
      renewedEvents += 1;
    }

    if (renewedVouchers > 0 || renewedEvents > 0) {
      console.log(
        `[PromotionRenewal] Đã làm mới ${renewedVouchers} mã giảm giá và ${renewedEvents} sự kiện hết hạn.`
      );
    }
  } catch (err) {
    console.warn('[PromotionRenewal] Lỗi khi kiểm tra ưu đãi hết hạn:', err.message);
  }

  return { renewedVouchers, renewedEvents };
};

const startPromotionRenewalJob = () => {
  if (renewalTimer) return;
  renewExpiredPromotions();
  renewalTimer = setInterval(renewExpiredPromotions, CHECK_INTERVAL_MS);
  if (typeof renewalTimer.unref === 'function') {
    renewalTimer.unref();
  }
};

module.exports = {
  renewExpiredPromotions,
  startPromotionRenewalJob,
};

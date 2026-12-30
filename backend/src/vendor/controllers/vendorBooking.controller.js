const { prisma } = require('../../shared/config/prisma');
const {
  ROLES,
  BOOKING_STATUSES,
  ALLOWED_BOOKING_TRANSITIONS: ALLOWED_TRANSITIONS,
  formatStatusLabel,
} = require('../../shared/constants');
const { generateTransactionCode } = require('../../shared/utils/helpers');
const { getOverdueCheckoutInfo } = require('../../shared/utils/dateTime.util');
const { sendBookingStatusEmail } = require('../../user/utils/bookingEmail.util');
const { summarizeBookingPayments } = require('../../user/controllers/booking.controller');

/**
 * GET /api/bookings/vendor/list (Vendor)
 * Danh sách đơn đặt phòng thuộc các khách sạn của Nhà cung cấp.
 */
const listVendorBookings = async (req, res, next) => {
  try {
    if (!req.user.ho_so_ncc && req.user.vai_tro !== ROLES.ADMIN) {
      return res.status(404).json({ success: false, message: 'Chưa có hồ sơ nhà cung cấp.' });
    }

    const { id_khachsan, trang_thai_don } = req.query;
    const where = {};
    if (req.user.vai_tro !== ROLES.ADMIN) {
      where.khach_san = { id_ncc: BigInt(req.user.ho_so_ncc.id_ncc) };
    }
    if (id_khachsan) {
      where.id_khachsan = BigInt(id_khachsan);
    }
    if (trang_thai_don) {
      where.trang_thai_don = { equals: String(trang_thai_don).trim(), mode: 'insensitive' };
    }

    const bookings = await prisma.don_dat_phong.findMany({
      where,
      include: {
        khach_san: { select: { ten_khachsan: true } },
        nguoi_dung: { select: { ho_ten: true, email: true, sdt: true } },
        _count: { select: { chi_tiet_dat_phong: true } },
        thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
      },
      orderBy: { id_dondat: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: bookings.map((b) => ({
        id_dondat: Number(b.id_dondat),
        id_nguoidung: Number(b.id_nguoidung),
        id_khachsan: Number(b.id_khachsan),
        id_khuyenmai: b.id_khuyenmai ? Number(b.id_khuyenmai) : null,
        ngay_nhan_phong: b.ngay_nhan_phong,
        ngay_tra_phong: b.ngay_tra_phong,
        loai_dat_phong: b.loai_dat_phong || 'THEO_DEM',
        gio_nhan_phong: b.gio_nhan_phong || null,
        gio_tra_phong: b.gio_tra_phong || null,
        so_gio: b.so_gio ?? null,
        tong_tien: Number(b.tong_tien),
        phi_hoa_hong: Number(b.phi_hoa_hong),
        trang_thai_don: b.trang_thai_don,
        ten_khachsan: b.khach_san.ten_khachsan,
        khach_ho_ten: b.nguoi_dung.ho_ten,
        khach_email: b.nguoi_dung.email,
        khach_sdt: b.nguoi_dung.sdt,
        so_phong: b._count.chi_tiet_dat_phong,
        ...summarizeBookingPayments(b.thanh_toan, b.trang_thai_don),
        ...getOverdueCheckoutInfo(b),
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/bookings/:id/status (Vendor / Admin)
 * Cập nhật trạng thái đơn đặt phòng (nhận phòng, trả phòng hoàn thành, từ chối, thu tiền mặt tại quầy).
 */
const updateBookingStatus = async (req, res, next) => {
  try {
    const bookingId = BigInt(req.params.id);
    const nextStatus = String(req.body.trang_thai_don || '').trim().toUpperCase();
    const confirmCashCollected = Boolean(req.body.xac_nhan_thu_tien_mat);
    const confirmRefundNow = Boolean(req.body.xac_nhan_hoan_tien);
    const rejectReason = String(req.body.ly_do || '').trim();

    if (!BOOKING_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái đơn đặt phòng không hợp lệ.',
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.don_dat_phong.findUnique({
        where: { id_dondat: bookingId },
        include: {
          nguoi_dung: { select: { ho_ten: true, email: true } },
          khach_san: { include: { ho_so_ncc: true } },
          chi_tiet_dat_phong: { select: { id_phong: true } },
          thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
        },
      });

      if (!booking) {
        const err = new Error('Không tìm thấy đơn đặt phòng.');
        err.statusCode = 404;
        throw err;
      }

      if (
        req.user.vai_tro !== ROLES.ADMIN &&
        Number(booking.khach_san.ho_so_ncc.id_nguoidung) !== Number(req.user.id_nguoidung)
      ) {
        const err = new Error('Bạn không có quyền cập nhật đơn đặt phòng của khách sạn khác.');
        err.statusCode = 403;
        throw err;
      }

      const currentStatus = String(booking.trang_thai_don).toUpperCase();
      const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
      if (currentStatus !== nextStatus && !allowedNext.includes(nextStatus)) {
        const allowedLabels = allowedNext.map((s) => formatStatusLabel(s)).join(', ') || 'không có';
        const err = new Error(
          `Không thể chuyển đơn từ "${formatStatusLabel(currentStatus)}" sang "${formatStatusLabel(nextStatus)}". Cho phép: ${allowedLabels}.`
        );
        err.statusCode = 400;
        throw err;
      }

      let paidPayment = booking.thanh_toan.find(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'DA_THANH_TOAN'
      );
      const pendingPayment = booking.thanh_toan.find(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'CHO_THANH_TOAN'
      );

      let cashCollectedNow = false;
      let refundedNow = false;

      if (!paidPayment && (nextStatus === 'HOAN_THANH' || (nextStatus === 'DA_CHECKIN' && confirmCashCollected))) {
        if (!confirmCashCollected) {
          const err = new Error(
            'Đơn đặt phòng này chưa được xác nhận thanh toán. Vui lòng xác nhận đã thu tiền mặt tại quầy trước khi hoàn tất trả phòng.'
          );
          err.statusCode = 400;
          throw err;
        }

        if (pendingPayment) {
          paidPayment = await tx.thanh_toan.update({
            where: { id_thanhtoan: pendingPayment.id_thanhtoan },
            data: {
              phuong_thuc: 'TIEN_MAT',
              so_tien: Number(booking.tong_tien),
              trang_thai_tt: 'DA_THANH_TOAN',
            },
          });
          await tx.thanh_toan.updateMany({
            where: {
              id_dondat: bookingId,
              id_thanhtoan: { not: pendingPayment.id_thanhtoan },
              trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
            },
            data: { trang_thai_tt: 'THAT_BAI' },
          });
        } else {
          paidPayment = await tx.thanh_toan.create({
            data: {
              id_dondat: bookingId,
              phuong_thuc: 'TIEN_MAT',
              so_tien: Number(booking.tong_tien),
              ma_giao_dich: generateTransactionCode('TIEN_MAT'),
              trang_thai_tt: 'DA_THANH_TOAN',
            },
          });
        }
        cashCollectedNow = true;
      }

      if (nextStatus === 'TU_CHOI') {
        await tx.thanh_toan.updateMany({
          where: {
            id_dondat: bookingId,
            trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
          },
          data: { trang_thai_tt: 'THAT_BAI' },
        });

        if (paidPayment && confirmRefundNow) {
          await tx.thanh_toan.update({
            where: { id_thanhtoan: paidPayment.id_thanhtoan },
            data: { trang_thai_tt: 'DA_HOAN_TIEN' },
          });
          refundedNow = true;
        }
      }

      const saved = await tx.don_dat_phong.update({
        where: { id_dondat: bookingId },
        data: { trang_thai_don: nextStatus },
      });

      const roomIds = booking.chi_tiet_dat_phong.map((r) => r.id_phong);
      if (roomIds.length > 0) {
        if (nextStatus === 'DA_CHECKIN') {
          await tx.phong.updateMany({
            where: { id_phong: { in: roomIds } },
            data: { trang_thai_phong: 'DANG_SU_DUNG' },
          });
        } else if (nextStatus === 'HOAN_THANH' || nextStatus === 'DA_HUY') {
          await tx.phong.updateMany({
            where: {
              id_phong: { in: roomIds },
              trang_thai_phong: { equals: 'DANG_SU_DUNG', mode: 'insensitive' },
            },
            data: { trang_thai_phong: 'TRONG' },
          });
        }
      }

      return {
        saved,
        previousStatus: currentStatus,
        cashCollectedNow,
        refundedNow,
        hasPaidPayment: Boolean(paidPayment),
        guestEmail: booking.nguoi_dung?.email,
        guestName: booking.nguoi_dung?.ho_ten,
        hotelName: booking.khach_san?.ten_khachsan,
      };
    });

    const {
      saved: updated,
      previousStatus,
      cashCollectedNow,
      refundedNow,
      hasPaidPayment,
      guestEmail,
      guestName,
      hotelName,
    } = result;
    const bookingNumId = Number(updated.id_dondat);
    if (previousStatus !== nextStatus) {
      sendBookingStatusEmail({
        to: guestEmail,
        guestName,
        bookingId: bookingNumId,
        hotelName,
        nextStatus,
        total: updated.tong_tien,
        hasPaidPayment,
        cashCollectedNow,
        refundedNow,
        rejectReason,
      });
    }

    const statusLabelVi = formatStatusLabel(nextStatus);
    return res.status(200).json({
      success: true,
      message: cashCollectedNow
        ? `Đã xác nhận thu tiền mặt tại quầy và cập nhật đơn thành "${statusLabelVi}".`
        : refundedNow
        ? 'Đã từ chối đơn đặt phòng và xác nhận hoàn tiền thành công.'
        : `Đã cập nhật trạng thái đơn đặt phòng thành "${statusLabelVi}".`,
      data: {
        ...updated,
        id_dondat: bookingNumId,
        id_nguoidung: Number(updated.id_nguoidung),
        id_khachsan: Number(updated.id_khachsan),
        id_khuyenmai: updated.id_khuyenmai ? Number(updated.id_khuyenmai) : null,
        tong_tien: Number(updated.tong_tien),
        phi_hoa_hong: Number(updated.phi_hoa_hong),
        da_thu_tien_mat: cashCollectedNow,
        da_hoan_tien: refundedNow,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listVendorBookings,
  updateBookingStatus,
};

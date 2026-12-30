const { prisma } = require('../../shared/config/prisma');
const { ROLES } = require('../../shared/constants');
const { generateTransactionCode } = require('../../shared/utils/helpers');
const { sendMail } = require('../../shared/utils/mailer');

/**
 * POST /api/payments/booking/:bookingId/collect-cash
 * Dành cho Nhà cung cấp chủ khách sạn (hoặc Admin) xác nhận thu tiền mặt tại quầy lễ tân.
 */
const collectCashAtCounter = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.bookingId);
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ success: false, message: 'Mã đơn đặt phòng không hợp lệ.' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.don_dat_phong.findUnique({
        where: { id_dondat: BigInt(bookingId) },
        include: {
          nguoi_dung: { select: { ho_ten: true, email: true } },
          khach_san: { include: { ho_so_ncc: true } },
          thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
        },
      });

      if (!booking) {
        const err = new Error('Không tìm thấy đơn đặt phòng.');
        err.statusCode = 404;
        throw err;
      }

      const isVendorOrAdmin =
        req.user.vai_tro === ROLES.ADMIN ||
        Number(booking.khach_san.ho_so_ncc.id_nguoidung) === Number(req.user.id_nguoidung);

      if (!isVendorOrAdmin) {
        const err = new Error('Chỉ nhà cung cấp chủ khách sạn hoặc quản trị viên mới được xác nhận thu tiền tại quầy.');
        err.statusCode = 403;
        throw err;
      }

      const bookingStatus = String(booking.trang_thai_don || '').toUpperCase();
      if (['DA_HUY', 'TU_CHOI'].includes(bookingStatus)) {
        const err = new Error('Đơn đặt phòng đã hủy hoặc bị từ chối, không thể thu tiền.');
        err.statusCode = 400;
        throw err;
      }

      const alreadyPaid = booking.thanh_toan.find(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'DA_THANH_TOAN'
      );
      if (alreadyPaid) {
        const err = new Error('Đơn đặt phòng này đã được thanh toán hoàn tất trước đó.');
        err.statusCode = 409;
        throw err;
      }

      const pendingRow = booking.thanh_toan.find(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'CHO_THANH_TOAN'
      );

      let saved;
      if (pendingRow) {
        saved = await tx.thanh_toan.update({
          where: { id_thanhtoan: pendingRow.id_thanhtoan },
          data: {
            phuong_thuc: 'TIEN_MAT',
            so_tien: Number(booking.tong_tien),
            trang_thai_tt: 'DA_THANH_TOAN',
          },
        });
        await tx.thanh_toan.updateMany({
          where: {
            id_dondat: booking.id_dondat,
            id_thanhtoan: { not: pendingRow.id_thanhtoan },
            trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
          },
          data: { trang_thai_tt: 'THAT_BAI' },
        });
      } else {
        saved = await tx.thanh_toan.create({
          data: {
            id_dondat: booking.id_dondat,
            phuong_thuc: 'TIEN_MAT',
            so_tien: Number(booking.tong_tien),
            ma_giao_dich: generateTransactionCode('TIEN_MAT'),
            trang_thai_tt: 'DA_THANH_TOAN',
          },
        });
      }

      if (bookingStatus === 'CHO_XAC_NHAN') {
        await tx.don_dat_phong.update({
          where: { id_dondat: booking.id_dondat },
          data: { trang_thai_don: 'DA_XAC_NHAN' },
        });
      }

      return {
        saved,
        guestEmail: booking.nguoi_dung?.email,
        guestName: booking.nguoi_dung?.ho_ten,
        hotelName: booking.khach_san?.ten_khachsan,
      };
    });

    const { saved, guestEmail, guestName, hotelName } = result;
    const amountFormatted = Number(saved.so_tien).toLocaleString('vi-VN');

    if (guestEmail) {
      sendMail({
        to: guestEmail,
        subject: `[StayWithUs] Biên lai thu tiền mặt tại khách sạn — Đơn #${bookingId}`,
        text: `Xin chào ${guestName}, khách sạn ${hotelName} đã xác nhận thu ${amountFormatted} VNĐ tiền mặt cho đơn đặt phòng #${bookingId} (Mã GD: ${saved.ma_giao_dich}).`,
        html: `<p>Xin chào <strong>${guestName}</strong>,</p>
               <p>Lễ tân khách sạn <strong>${hotelName}</strong> đã xác nhận thu tiền mặt tại quầy cho đơn <strong>#${bookingId}</strong>:</p>
               <ul>
                 <li><strong>Số tiền đã thu:</strong> ${amountFormatted} VNĐ</li>
                 <li><strong>Phương thức:</strong> Tiền mặt tại khách sạn</li>
                 <li><strong>Mã giao dịch:</strong> ${saved.ma_giao_dich}</li>
               </ul>`,
      }).catch((err) => console.warn('[Mailer] Không gửi được email biên lai tiền mặt:', err.message));
    }

    return res.status(200).json({
      success: true,
      message: `Đã xác nhận thu ${amountFormatted} VNĐ tiền mặt cho đơn #${bookingId}.`,
      data: {
        ...saved,
        id_thanhtoan: Number(saved.id_thanhtoan),
        id_dondat: Number(saved.id_dondat),
        so_tien: Number(saved.so_tien),
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  collectCashAtCounter,
};

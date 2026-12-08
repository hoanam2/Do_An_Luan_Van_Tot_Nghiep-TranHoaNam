const { prisma } = require('../config/prisma');
const {
  ROLES,
  ALLOWED_PAYMENT_METHODS: ALLOWED_METHODS,
  ALLOWED_PAYMENT_STATUSES,
  EMAIL_REGEX,
} = require('../constants');
const { generateTransactionCode } = require('../utils/helpers');
const { sendMail } = require('../utils/mailer');

/**
 * POST /api/payments
 */
const createPayment = async (req, res, next) => {
  try {
    const bookingId = Number(req.body.id_dondat);
    const method = String(req.body.phuong_thuc || '').trim().toUpperCase();

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return res.status(400).json({ success: false, message: 'id_dondat không hợp lệ.' });
    }
    if (!ALLOWED_METHODS.includes(method)) {
      return res.status(400).json({
        success: false,
        message: `phuong_thuc không hợp lệ. Chỉ chấp nhận: ${ALLOWED_METHODS.join(', ')}.`,
      });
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
        Number(booking.id_nguoidung) === Number(req.user.id_nguoidung) ||
        Number(booking.khach_san.ho_so_ncc.id_nguoidung) === Number(req.user.id_nguoidung);

      if (!canPay) {
        const err = new Error('Bạn không có quyền thanh toán cho đơn đặt phòng này.');
        err.statusCode = 403;
        throw err;
      }

      const bookingStatus = String(booking.trang_thai_don).toUpperCase();
      if (['DA_HUY', 'TU_CHOI'].includes(bookingStatus)) {
        const err = new Error(`Đơn đặt phòng đang ở trạng thái "${bookingStatus}", không thể thanh toán.`);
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

      // Nếu đơn đang có giao dịch CHO_THANH_TOAN trước đó (VD: đổi từ TIEN_MAT sang thanh toán online),
      // cập nhật lại giao dịch chờ đó để tránh tạo trùng nhiều dòng CHO_THANH_TOAN trên cùng 1 đơn.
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
            phuong_thuc: method,
            so_tien: Number(booking.tong_tien),
            ma_giao_dich: generateTransactionCode(method),
            trang_thai_tt: 'CHO_THANH_TOAN',
          },
        });
      }

      return tx.thanh_toan.create({
        data: {
          id_dondat: BigInt(bookingId),
          phuong_thuc: method,
          so_tien: Number(booking.tong_tien),
          ma_giao_dich: generateTransactionCode(method),
          trang_thai_tt: 'CHO_THANH_TOAN',
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Khởi tạo giao dịch thanh toán thành công.',
      data: {
        ...payment,
        id_thanhtoan: Number(payment.id_thanhtoan),
        id_dondat: Number(payment.id_dondat),
        so_tien: Number(payment.so_tien),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/payments/:id/confirm
 */
const confirmPayment = async (req, res, next) => {
  try {
    const paymentId = BigInt(req.params.id);
    const nextStatus = String(req.body.trang_thai_tt || 'DA_THANH_TOAN').trim().toUpperCase();
    const externalTxnCode = req.body.ma_giao_dich ? String(req.body.ma_giao_dich).trim() : null;

    if (!ALLOWED_PAYMENT_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `trang_thai_tt không hợp lệ. Chỉ chấp nhận: ${ALLOWED_PAYMENT_STATUSES.join(', ')}.`,
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.thanh_toan.findUnique({
        where: { id_thanhtoan: paymentId },
        include: {
          don_dat_phong: {
            include: {
              nguoi_dung: { select: { ho_ten: true, email: true } },
              khach_san: { include: { ho_so_ncc: true } },
            },
          },
        },
      });

      if (!payment) {
        const err = new Error('Không tìm thấy giao dịch thanh toán.');
        err.statusCode = 404;
        throw err;
      }

      const isVendorOrAdmin =
        req.user.vai_tro === ROLES.ADMIN ||
        Number(payment.don_dat_phong.khach_san.ho_so_ncc.id_nguoidung) === Number(req.user.id_nguoidung);
      const isOwner = Number(payment.don_dat_phong.id_nguoidung) === Number(req.user.id_nguoidung);

      if (nextStatus === 'DA_HOAN_TIEN' && !isVendorOrAdmin) {
        const err = new Error('Chỉ nhà cung cấp hoặc quản trị viên mới có quyền xác nhận hoàn tiền.');
        err.statusCode = 403;
        throw err;
      }
      if (!isVendorOrAdmin && !isOwner) {
        const err = new Error('Bạn không có quyền xác nhận giao dịch thanh toán này.');
        err.statusCode = 403;
        throw err;
      }

      const currentPayStatus = String(payment.trang_thai_tt || '').toUpperCase();
      const bookingStatus = String(payment.don_dat_phong.trang_thai_don || '').toUpperCase();

      if (nextStatus === 'DA_THANH_TOAN') {
        if (['DA_HUY', 'TU_CHOI'].includes(bookingStatus)) {
          const err = new Error(
            'Đơn đặt phòng này đã hủy hoặc bị từ chối, không thể xác nhận thu tiền.'
          );
          err.statusCode = 400;
          throw err;
        }
        if (currentPayStatus === 'DA_HOAN_TIEN') {
          const err = new Error('Giao dịch này đã được hoàn tiền, không thể chuyển lại thành đã thanh toán.');
          err.statusCode = 400;
          throw err;
        }
        const otherPaid = await tx.thanh_toan.findFirst({
          where: {
            id_dondat: payment.id_dondat,
            id_thanhtoan: { not: paymentId },
            trang_thai_tt: { equals: 'DA_THANH_TOAN', mode: 'insensitive' },
          },
          select: { id_thanhtoan: true },
        });
        if (otherPaid) {
          const err = new Error('Đơn đặt phòng này đã có giao dịch thanh toán thành công khác.');
          err.statusCode = 409;
          throw err;
        }
      }

      if (nextStatus === 'DA_HOAN_TIEN') {
        if (currentPayStatus !== 'DA_THANH_TOAN') {
          const err = new Error(
            'Chỉ có thể hoàn tiền cho giao dịch đang ở trạng thái Đã thanh toán (DA_THANH_TOAN).'
          );
          err.statusCode = 400;
          throw err;
        }
        if (!['DA_HUY', 'TU_CHOI'].includes(bookingStatus)) {
          const err = new Error(
            'Chỉ có thể xác nhận hoàn tiền cho đơn đặt phòng đã Hủy hoặc bị Từ chối.'
          );
          err.statusCode = 400;
          throw err;
        }
      }

      const saved = await tx.thanh_toan.update({
        where: { id_thanhtoan: paymentId },
        data: {
          trang_thai_tt: nextStatus,
          ...(externalTxnCode ? { ma_giao_dich: externalTxnCode } : {}),
        },
      });

      if (nextStatus === 'DA_THANH_TOAN') {
        // Hủy các giao dịch CHO_THANH_TOAN dư thừa khác của cùng đơn (nếu có)
        await tx.thanh_toan.updateMany({
          where: {
            id_dondat: payment.id_dondat,
            id_thanhtoan: { not: paymentId },
            trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
          },
          data: { trang_thai_tt: 'THAT_BAI' },
        });

        if (bookingStatus === 'CHO_XAC_NHAN') {
          await tx.don_dat_phong.update({
            where: { id_dondat: payment.id_dondat },
            data: { trang_thai_don: 'DA_XAC_NHAN' },
          });
        }
      }

      return {
        saved,
        guestEmail: payment.don_dat_phong.nguoi_dung?.email,
        guestName: payment.don_dat_phong.nguoi_dung?.ho_ten,
        hotelName: payment.don_dat_phong.khach_san?.ten_khachsan,
        previousStatus: currentPayStatus,
      };
    });

    const { saved: updated, guestEmail, guestName, hotelName, previousStatus } = result;
    const amountFormatted = Number(updated.so_tien).toLocaleString('vi-VN');

    if (guestEmail && previousStatus !== nextStatus) {
      if (nextStatus === 'DA_THANH_TOAN') {
        sendMail({
          to: guestEmail,
          subject: `[StayWithUs] Xác nhận thanh toán thành công đơn #${Number(updated.id_dondat)}`,
          text: `Xin chào ${guestName}, thanh toán ${amountFormatted} VNĐ (${updated.phuong_thuc} - Mã GD: ${updated.ma_giao_dich}) cho đơn #${Number(updated.id_dondat)} tại ${hotelName} đã được xác nhận thành công.`,
          html: `<p>Xin chào <strong>${guestName}</strong>,</p>
                 <p>StayWithUs xác nhận giao dịch thanh toán cho đơn đặt phòng <strong>#${Number(updated.id_dondat)}</strong> tại <strong>${hotelName}</strong> đã hoàn tất:</p>
                 <ul>
                   <li><strong>Số tiền:</strong> ${amountFormatted} VNĐ</li>
                   <li><strong>Phương thức:</strong> ${updated.phuong_thuc}</li>
                   <li><strong>Mã giao dịch:</strong> ${updated.ma_giao_dich}</li>
                 </ul>`,
        }).catch((err) => console.warn('[Mailer] Không gửi được email xác nhận thanh toán:', err.message));
      } else if (nextStatus === 'DA_HOAN_TIEN') {
        sendMail({
          to: guestEmail,
          subject: `[StayWithUs] Thông báo hoàn tiền thành công cho đơn #${Number(updated.id_dondat)}`,
          text: `Xin chào ${guestName}, khoản thanh toán ${amountFormatted} VNĐ (Mã GD: ${updated.ma_giao_dich}) của đơn #${Number(updated.id_dondat)} tại ${hotelName} đã được hoàn trả thành công.`,
          html: `<p>Xin chào <strong>${guestName}</strong>,</p>
                 <p>Khoản thanh toán cho đơn đặt phòng <strong>#${Number(updated.id_dondat)}</strong> tại <strong>${hotelName}</strong> đã được xác nhận <strong>Đã hoàn tiền</strong>:</p>
                 <ul>
                   <li><strong>Số tiền hoàn:</strong> ${amountFormatted} VNĐ</li>
                   <li><strong>Phương thức gốc:</strong> ${updated.phuong_thuc}</li>
                   <li><strong>Mã giao dịch:</strong> ${updated.ma_giao_dich}</li>
                 </ul>`,
        }).catch((err) => console.warn('[Mailer] Không gửi được email thông báo hoàn tiền:', err.message));
      }
    }

    return res.status(200).json({
      success: true,
      message:
        nextStatus === 'DA_HOAN_TIEN'
          ? 'Đã xác nhận hoàn tiền giao dịch thành công.'
          : nextStatus === 'DA_THANH_TOAN'
          ? 'Đã xác nhận thu tiền thành công.'
          : `Cập nhật trạng thái thanh toán thành "${nextStatus}".`,
      data: {
        ...updated,
        id_thanhtoan: Number(updated.id_thanhtoan),
        id_dondat: Number(updated.id_dondat),
        so_tien: Number(updated.so_tien),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/payments/booking/:bookingId/collect-cash
 * Dành cho Nhà cung cấp chủ khách sạn hoặc Admin xác nhận thu tiền mặt tại quầy lễ tân (1 chạm).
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
                 <li><strong>Phương thức:</strong> TIEN_MAT (Thanh toán tại khách sạn)</li>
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

/**
 * GET /api/payments/booking/:bookingId
 */
const listPaymentsByBooking = async (req, res, next) => {
  try {
    const bookingId = BigInt(req.params.bookingId);
    const booking = await prisma.don_dat_phong.findUnique({
      where: { id_dondat: bookingId },
      include: { khach_san: { include: { ho_so_ncc: true } } },
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt phòng.' });
    }

    const isAllowed =
      req.user.vai_tro === ROLES.ADMIN ||
      Number(booking.id_nguoidung) === Number(req.user.id_nguoidung) ||
      Number(booking.khach_san.ho_so_ncc.id_nguoidung) === Number(req.user.id_nguoidung);

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem thông tin thanh toán của đơn này.',
      });
    }

    const payments = await prisma.thanh_toan.findMany({
      where: { id_dondat: bookingId },
      include: { hoa_don: true },
      orderBy: { id_thanhtoan: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: payments.map((p) => ({
        id_thanhtoan: Number(p.id_thanhtoan),
        id_dondat: Number(p.id_dondat),
        phuong_thuc: p.phuong_thuc,
        so_tien: Number(p.so_tien),
        ma_giao_dich: p.ma_giao_dich,
        trang_thai_tt: p.trang_thai_tt,
        hoa_don: p.hoa_don
          ? {
              id_hoadon: Number(p.hoa_don.id_hoadon),
              ma_so_thue: p.hoa_don.ma_so_thue,
              ten_cong_ty: p.hoa_don.ten_cong_ty,
              email_nhan_hd: p.hoa_don.email_nhan_hd,
              ngay_xuat: p.hoa_don.ngay_xuat,
            }
          : null,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

// ============================================
// HÓA ĐƠN VAT (hoa_don)
// ============================================

const createInvoice = async (req, res, next) => {
  try {
    const paymentId = BigInt(req.params.paymentId);
    const { ma_so_thue, ten_cong_ty, email_nhan_hd } = req.body;

    if (
      !String(ma_so_thue || '').trim() ||
      !String(ten_cong_ty || '').trim() ||
      !String(email_nhan_hd || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: ma_so_thue, ten_cong_ty, email_nhan_hd.',
      });
    }

    const invoiceEmail = String(email_nhan_hd).trim().toLowerCase();
    if (!EMAIL_REGEX.test(invoiceEmail)) {
      return res.status(400).json({ success: false, message: 'email_nhan_hd không hợp lệ.' });
    }

    const payment = await prisma.thanh_toan.findUnique({
      where: { id_thanhtoan: paymentId },
      include: {
        hoa_don: true,
        don_dat_phong: {
          include: { khach_san: { include: { ho_so_ncc: true } } },
        },
      },
    });

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy giao dịch thanh toán.' });
    }

    const isAllowed =
      req.user.vai_tro === ROLES.ADMIN ||
      Number(payment.don_dat_phong.id_nguoidung) === Number(req.user.id_nguoidung) ||
      Number(payment.don_dat_phong.khach_san.ho_so_ncc.id_nguoidung) === Number(req.user.id_nguoidung);

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xuất hóa đơn cho giao dịch này.',
      });
    }

    if (String(payment.trang_thai_tt).toUpperCase() !== 'DA_THANH_TOAN') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ được xuất hóa đơn VAT cho giao dịch đã thanh toán thành công (DA_THANH_TOAN).',
      });
    }

    if (payment.hoa_don) {
      return res.status(409).json({
        success: false,
        message: 'Giao dịch thanh toán này đã được xuất hóa đơn trước đó.',
      });
    }

    const invoice = await prisma.hoa_don.create({
      data: {
        id_thanhtoan: paymentId,
        ma_so_thue: String(ma_so_thue).trim(),
        ten_cong_ty: String(ten_cong_ty).trim(),
        email_nhan_hd: invoiceEmail,
      },
    });

    const hotelName = payment.don_dat_phong.khach_san.ten_khachsan;
    sendMail({
      to: invoiceEmail,
      subject: `[StayWithUs] Hóa đơn điện tử #${invoice.id_hoadon} - ${hotelName}`,
      text: `Hóa đơn #${invoice.id_hoadon} cho đơn vị ${invoice.ten_cong_ty} (MST: ${invoice.ma_so_thue}), số tiền: ${Number(payment.so_tien).toLocaleString('vi-VN')} VNĐ, mã giao dịch: ${payment.ma_giao_dich}.`,
      html: `<h3>Hóa đơn điện tử #${invoice.id_hoadon}</h3>
             <p><strong>Đơn vị mua hàng:</strong> ${invoice.ten_cong_ty}</p>
             <p><strong>Mã số thuế:</strong> ${invoice.ma_so_thue}</p>
             <p><strong>Khách sạn:</strong> ${hotelName}</p>
             <p><strong>Mã giao dịch:</strong> ${payment.ma_giao_dich}</p>
             <p><strong>Tổng tiền thanh toán:</strong> ${Number(payment.so_tien).toLocaleString('vi-VN')} VNĐ</p>`,
    }).catch((err) => console.warn('[Mailer] Không gửi được email hóa đơn:', err.message));

    return res.status(201).json({
      success: true,
      message: 'Xuất hóa đơn VAT thành công.',
      data: {
        ...invoice,
        id_hoadon: Number(invoice.id_hoadon),
        id_thanhtoan: Number(invoice.id_thanhtoan),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const listMyInvoices = async (req, res, next) => {
  try {
    const invoices = await prisma.hoa_don.findMany({
      where: {
        thanh_toan: { don_dat_phong: { id_nguoidung: BigInt(req.user.id_nguoidung) } },
      },
      include: {
        thanh_toan: {
          include: {
            don_dat_phong: { include: { khach_san: { select: { ten_khachsan: true } } } },
          },
        },
      },
      orderBy: { ngay_xuat: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: invoices.map((inv) => ({
        id_hoadon: Number(inv.id_hoadon),
        id_thanhtoan: Number(inv.id_thanhtoan),
        ma_so_thue: inv.ma_so_thue,
        ten_cong_ty: inv.ten_cong_ty,
        email_nhan_hd: inv.email_nhan_hd,
        ngay_xuat: inv.ngay_xuat,
        id_dondat: Number(inv.thanh_toan.id_dondat),
        phuong_thuc: inv.thanh_toan.phuong_thuc,
        so_tien: Number(inv.thanh_toan.so_tien),
        ma_giao_dich: inv.thanh_toan.ma_giao_dich,
        ten_khachsan: inv.thanh_toan.don_dat_phong.khach_san.ten_khachsan,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

const getInvoiceById = async (req, res, next) => {
  try {
    const inv = await prisma.hoa_don.findUnique({
      where: { id_hoadon: BigInt(req.params.id) },
      include: {
        thanh_toan: {
          include: {
            don_dat_phong: {
              include: { khach_san: { include: { ho_so_ncc: true } } },
            },
          },
        },
      },
    });

    if (!inv) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hóa đơn.' });
    }

    const ddp = inv.thanh_toan.don_dat_phong;
    const isAllowed =
      req.user.vai_tro === ROLES.ADMIN ||
      Number(ddp.id_nguoidung) === Number(req.user.id_nguoidung) ||
      Number(ddp.khach_san.ho_so_ncc.id_nguoidung) === Number(req.user.id_nguoidung);

    if (!isAllowed) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xem hóa đơn này.' });
    }

    return res.status(200).json({
      success: true,
      data: {
        id_hoadon: Number(inv.id_hoadon),
        id_thanhtoan: Number(inv.id_thanhtoan),
        ma_so_thue: inv.ma_so_thue,
        ten_cong_ty: inv.ten_cong_ty,
        email_nhan_hd: inv.email_nhan_hd,
        ngay_xuat: inv.ngay_xuat,
        id_dondat: Number(inv.thanh_toan.id_dondat),
        phuong_thuc: inv.thanh_toan.phuong_thuc,
        so_tien: Number(inv.thanh_toan.so_tien),
        ma_giao_dich: inv.thanh_toan.ma_giao_dich,
        trang_thai_tt: inv.thanh_toan.trang_thai_tt,
        ngay_nhan_phong: ddp.ngay_nhan_phong,
        ngay_tra_phong: ddp.ngay_tra_phong,
        ten_khachsan: ddp.khach_san.ten_khachsan,
        dia_chi: ddp.khach_san.dia_chi,
        ncc_ten_doanh_nghiep: ddp.khach_san.ho_so_ncc.ten_doanh_nghiep,
        ncc_ma_so_thue: ddp.khach_san.ho_so_ncc.ma_so_thue,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/payments/admin/all (Admin)
 */
const listAllPaymentsAdmin = async (req, res, next) => {
  try {
    const { trang_thai_tt, phuong_thuc, keyword } = req.query;
    const where = {};

    if (trang_thai_tt) {
      where.trang_thai_tt = { equals: String(trang_thai_tt).trim(), mode: 'insensitive' };
    }
    if (phuong_thuc) {
      where.phuong_thuc = { equals: String(phuong_thuc).trim(), mode: 'insensitive' };
    }
    if (keyword) {
      const kw = String(keyword).trim();
      where.OR = [
        { ma_giao_dich: { contains: kw, mode: 'insensitive' } },
        { don_dat_phong: { nguoi_dung: { ho_ten: { contains: kw, mode: 'insensitive' } } } },
        { don_dat_phong: { nguoi_dung: { email: { contains: kw, mode: 'insensitive' } } } },
        { don_dat_phong: { khach_san: { ten_khachsan: { contains: kw, mode: 'insensitive' } } } },
      ];
    }

    const rows = await prisma.thanh_toan.findMany({
      where,
      include: {
        hoa_don: true,
        don_dat_phong: {
          include: {
            nguoi_dung: { select: { id_nguoidung: true, ho_ten: true, email: true } },
            khach_san: { select: { ten_khachsan: true } },
          },
        },
      },
      orderBy: { id_thanhtoan: 'desc' },
    });

    const mapped = rows.map((r) => {
      const payStatus = String(r.trang_thai_tt || '').toUpperCase();
      const bookStatus = String(r.don_dat_phong.trang_thai_don || '').toUpperCase();
      const canHoanTien =
        payStatus === 'DA_THANH_TOAN' && ['DA_HUY', 'TU_CHOI'].includes(bookStatus);

      return {
        id_thanhtoan: Number(r.id_thanhtoan),
        id_dondat: Number(r.id_dondat),
        phuong_thuc: r.phuong_thuc,
        so_tien: Number(r.so_tien),
        phi_hoa_hong: Number(r.don_dat_phong.phi_hoa_hong),
        ma_giao_dich: r.ma_giao_dich,
        trang_thai_tt: r.trang_thai_tt,
        trang_thai_don: r.don_dat_phong.trang_thai_don,
        can_hoan_tien: canHoanTien,
        ngay_nhan_phong: r.don_dat_phong.ngay_nhan_phong,
        ngay_tra_phong: r.don_dat_phong.ngay_tra_phong,
        khach_hang: {
          id_nguoidung: Number(r.don_dat_phong.nguoi_dung.id_nguoidung),
          ho_ten: r.don_dat_phong.nguoi_dung.ho_ten,
          email: r.don_dat_phong.nguoi_dung.email,
        },
        ten_khachsan: r.don_dat_phong.khach_san.ten_khachsan,
        hoa_don: r.hoa_don
          ? {
              id_hoadon: Number(r.hoa_don.id_hoadon),
              ma_so_thue: r.hoa_don.ma_so_thue,
              ten_cong_ty: r.hoa_don.ten_cong_ty,
              email_nhan_hd: r.hoa_don.email_nhan_hd,
              ngay_xuat: r.hoa_don.ngay_xuat,
            }
          : null,
      };
    });

    return res.status(200).json({
      success: true,
      summary: {
        tong_giao_dich: mapped.length,
        can_hoan_tien_so_luong: mapped.filter((p) => p.can_hoan_tien).length,
        cho_thanh_toan_so_luong: mapped.filter(
          (p) =>
            String(p.trang_thai_tt).toUpperCase() === 'CHO_THANH_TOAN' &&
            !['DA_HUY', 'TU_CHOI'].includes(String(p.trang_thai_don).toUpperCase())
        ).length,
      },
      data: mapped,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createPayment,
  confirmPayment,
  collectCashAtCounter,
  listPaymentsByBooking,
  listAllPaymentsAdmin,
  createInvoice,
  listMyInvoices,
  getInvoiceById,
};

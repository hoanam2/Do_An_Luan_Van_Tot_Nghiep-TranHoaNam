const { prisma } = require('../../shared/config/prisma');
const { ROLES, ALLOWED_DISCOUNT_TYPES } = require('../../shared/constants');
const { assertHotelOwnership } = require('./hotel.controller.js');

const ensureVoucherHotelColumn = async () => true;

const calculateVoucherDiscount = (voucher, subtotal) => {
  const amount = Math.max(0, Number(subtotal) || 0);
  const type = String(voucher.loai_giamgia || '').trim().toUpperCase();
  const value = Number(voucher.gia_tri_giam) || 0;

  const discount =
    type === 'PHAN_TRAM'
      ? Math.round((amount * Math.min(100, Math.max(0, value))) / 100)
      : Math.min(amount, Math.max(0, value));

  return {
    tam_tinh: amount,
    so_tien_giam: discount,
    tong_sau_giam: Math.max(0, amount - discount),
  };
};

const formatVoucher = (row) => ({
  id_khuyenmai: Number(row.id_khuyenmai),
  id_khachsan: row.id_khachsan ? Number(row.id_khachsan) : null,
  ten_khachsan: row.khach_san?.ten_khachsan || row.ten_khachsan || null,
  ma_voucher: row.ma_voucher,
  loai_giamgia: row.loai_giamgia,
  gia_tri_giam: Number(row.gia_tri_giam),
  ngay_batdau: row.ngay_batdau,
  ngay_ketthuc: row.ngay_ketthuc,
});

/**
 * GET /api/vouchers
 */
const listVouchers = async (req, res, next) => {
  try {
    const showAll =
      String(req.query.all).toLowerCase() === 'true' && req.user?.vai_tro === ROLES.ADMIN;
    const hotelId = req.query.id_khachsan ? BigInt(req.query.id_khachsan) : null;
    const now = new Date();

    const where = {};
    if (!showAll) {
      where.ngay_batdau = { lte: now };
      where.ngay_ketthuc = { gte: now };
    }
    if (hotelId) {
      where.OR = [{ id_khachsan: null }, { id_khachsan: hotelId }];
    }

    const rows = await prisma.khuyen_mai.findMany({
      where,
      include: { khach_san: { select: { ten_khachsan: true } } },
      orderBy: { id_khuyenmai: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: rows.map(formatVoucher),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/vouchers/vendor/my-vouchers (Vendor / Admin)
 */
const listVendorVouchers = async (req, res, next) => {
  try {
    if (!req.user.ho_so_ncc && req.user.vai_tro !== ROLES.ADMIN) {
      return res.status(404).json({ success: false, message: 'Chưa có hồ sơ nhà cung cấp.' });
    }

    const where = { id_khachsan: { not: null } };
    if (req.user.vai_tro !== ROLES.ADMIN) {
      where.khach_san = { id_ncc: BigInt(req.user.ho_so_ncc.id_ncc) };
    }
    if (req.query.id_khachsan) {
      where.id_khachsan = BigInt(req.query.id_khachsan);
    }

    const rows = await prisma.khuyen_mai.findMany({
      where,
      include: { khach_san: { select: { ten_khachsan: true } } },
      orderBy: { id_khuyenmai: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: rows.map(formatVoucher),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/vouchers/validate
 */
const validateVoucher = async (req, res, next) => {
  try {
    const code = String(req.body.ma_voucher || '').trim().toUpperCase();
    const subtotal = Number(req.body.tam_tinh || 0);
    const hotelId = req.body.id_khachsan ? Number(req.body.id_khachsan) : null;

    if (!code) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập mã khuyến mãi.' });
    }

    const voucher = await prisma.khuyen_mai.findFirst({
      where: { ma_voucher: { equals: code, mode: 'insensitive' } },
      include: { khach_san: { select: { ten_khachsan: true } } },
    });

    if (!voucher) {
      return res.status(404).json({
        success: false,
        message: `Mã khuyến mãi "${code}" không tồn tại.`,
      });
    }

    if (voucher.id_khachsan && hotelId && Number(voucher.id_khachsan) !== hotelId) {
      return res.status(400).json({
        success: false,
        message: `Mã "${code}" chỉ áp dụng riêng cho khách sạn "${voucher.khach_san?.ten_khachsan || `#${voucher.id_khachsan}`}".`,
      });
    }

    const now = new Date();
    if (now < new Date(voucher.ngay_batdau)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khuyến mãi chưa đến thời gian áp dụng.',
      });
    }
    if (now > new Date(voucher.ngay_ketthuc)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khuyến mãi đã hết hạn sử dụng.',
      });
    }

    const preview = calculateVoucherDiscount(voucher, subtotal);
    return res.status(200).json({
      success: true,
      message: 'Mã khuyến mãi hợp lệ.',
      data: {
        voucher: formatVoucher(voucher),
        ...preview,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/vouchers
 */
const createVoucher = async (req, res, next) => {
  try {
    const {
      id_khachsan = null,
      ma_voucher,
      loai_giamgia,
      gia_tri_giam,
      ngay_batdau,
      ngay_ketthuc,
    } = req.body;

    const code = String(ma_voucher || '').trim().toUpperCase();
    const type = String(loai_giamgia || '').trim().toUpperCase();
    const value = Number(gia_tri_giam);
    const targetHotelId = id_khachsan ? Number(id_khachsan) : null;

    if (req.user.vai_tro === ROLES.ADMIN) {
      if (targetHotelId) {
        return res.status(403).json({
          success: false,
          message:
            'Quản trị viên chỉ tạo voucher toàn sàn (không tạo voucher riêng thay cho khách sạn đối tác).',
        });
      }
    } else {
      if (!targetHotelId) {
        return res.status(400).json({
          success: false,
          message: 'Nhà cung cấp bắt buộc phải chọn khách sạn thuộc quyền quản lý của mình.',
        });
      }
      await assertHotelOwnership(targetHotelId, req.user);
    }

    if (!code || !type || gia_tri_giam === undefined || !ngay_batdau || !ngay_ketthuc) {
      return res.status(400).json({
        success: false,
        message:
          'Vui lòng nhập đầy đủ: ma_voucher, loai_giamgia, gia_tri_giam, ngay_batdau, ngay_ketthuc.',
      });
    }

    if (!ALLOWED_DISCOUNT_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Loại giảm giá không hợp lệ (chỉ chấp nhận theo phần trăm hoặc theo số tiền).',
      });
    }

    if (!Number.isFinite(value) || value <= 0) {
      return res.status(400).json({ success: false, message: 'Giá trị giảm giá phải lớn hơn 0.' });
    }
    if (type === 'PHAN_TRAM' && value > 100) {
      return res.status(400).json({
        success: false,
        message: 'Giảm giá theo PHAN_TRAM không được vượt quá 100%.',
      });
    }

    const startDate = new Date(ngay_batdau);
    const endDate = new Date(ngay_ketthuc);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return res.status(400).json({
        success: false,
        message: 'Thời gian hiệu lực không hợp lệ (ngày kết thúc phải sau ngày bắt đầu).',
      });
    }

    const dup = await prisma.khuyen_mai.findFirst({
      where: { ma_voucher: { equals: code, mode: 'insensitive' } },
      select: { id_khuyenmai: true },
    });
    if (dup) {
      return res.status(409).json({
        success: false,
        message: `Mã khuyến mãi "${code}" đã tồn tại.`,
      });
    }

    const created = await prisma.khuyen_mai.create({
      data: {
        id_khachsan: targetHotelId ? BigInt(targetHotelId) : null,
        ma_voucher: code,
        loai_giamgia: type,
        gia_tri_giam: value,
        ngay_batdau: startDate,
        ngay_ketthuc: endDate,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo mã khuyến mãi thành công.',
      data: formatVoucher(created),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/vouchers/:id
 */
const updateVoucher = async (req, res, next) => {
  try {
    const voucherId = BigInt(req.params.id);
    const current = await prisma.khuyen_mai.findUnique({ where: { id_khuyenmai: voucherId } });
    if (!current) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mã khuyến mãi.' });
    }

    if (req.user.vai_tro === ROLES.ADMIN) {
      if (current.id_khachsan) {
        return res.status(403).json({
          success: false,
          message: 'Quản trị viên không được chỉnh sửa voucher riêng của khách sạn đối tác.',
        });
      }
    } else {
      if (!current.id_khachsan) {
        return res.status(403).json({
          success: false,
          message: 'Bạn không có quyền chỉnh sửa voucher toàn sàn của hệ thống.',
        });
      }
      await assertHotelOwnership(Number(current.id_khachsan), req.user);
    }

    const nextCode =
      req.body.ma_voucher !== undefined
        ? String(req.body.ma_voucher).trim().toUpperCase()
        : current.ma_voucher;
    const nextType =
      req.body.loai_giamgia !== undefined
        ? String(req.body.loai_giamgia).trim().toUpperCase()
        : current.loai_giamgia;
    const nextValue =
      req.body.gia_tri_giam !== undefined
        ? Number(req.body.gia_tri_giam)
        : Number(current.gia_tri_giam);
    const nextStart =
      req.body.ngay_batdau !== undefined ? new Date(req.body.ngay_batdau) : new Date(current.ngay_batdau);
    const nextEnd =
      req.body.ngay_ketthuc !== undefined ? new Date(req.body.ngay_ketthuc) : new Date(current.ngay_ketthuc);

    if (!ALLOWED_DISCOUNT_TYPES.includes(nextType)) {
      return res.status(400).json({
        success: false,
        message: 'Loại giảm giá không hợp lệ (chỉ chấp nhận theo phần trăm hoặc theo số tiền).',
      });
    }
    if (!Number.isFinite(nextValue) || nextValue <= 0 || (nextType === 'PHAN_TRAM' && nextValue > 100)) {
      return res.status(400).json({ success: false, message: 'Giá trị giảm giá không hợp lệ.' });
    }
    if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime()) || nextEnd <= nextStart) {
      return res.status(400).json({
        success: false,
        message: 'Ngày kết thúc phải lớn hơn ngày bắt đầu.',
      });
    }

    const updated = await prisma.khuyen_mai.update({
      where: { id_khuyenmai: voucherId },
      data: {
        ma_voucher: nextCode,
        loai_giamgia: nextType,
        gia_tri_giam: nextValue,
        ngay_batdau: nextStart,
        ngay_ketthuc: nextEnd,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật mã khuyến mãi thành công.',
      data: formatVoucher(updated),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/vouchers/:id
 */
const deleteVoucher = async (req, res, next) => {
  try {
    const voucherId = BigInt(req.params.id);
    const existing = await prisma.khuyen_mai.findUnique({
      where: { id_khuyenmai: voucherId },
      select: { id_khuyenmai: true, id_khachsan: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy mã khuyến mãi.' });
    }

    if (req.user.vai_tro === ROLES.ADMIN) {
      if (existing.id_khachsan) {
        return res.status(403).json({
          success: false,
          message: 'Quản trị viên không được xóa voucher riêng của khách sạn đối tác.',
        });
      }
    } else {
      if (!existing.id_khachsan) {
        return res.status(403).json({
          success: false,
          message: 'Bạn không có quyền xóa voucher toàn sàn.',
        });
      }
      await assertHotelOwnership(Number(existing.id_khachsan), req.user);
    }

    await prisma.khuyen_mai.delete({ where: { id_khuyenmai: voucherId } });
    return res.status(200).json({
      success: true,
      message: 'Xóa mã khuyến mãi thành công.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  ensureVoucherHotelColumn,
  calculateVoucherDiscount,
  listVouchers,
  listVendorVouchers,
  validateVoucher,
  createVoucher,
  updateVoucher,
  deleteVoucher,
};

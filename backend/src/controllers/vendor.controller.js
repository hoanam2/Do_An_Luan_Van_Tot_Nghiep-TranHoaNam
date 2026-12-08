const { prisma } = require('../config/prisma');
const { ROLES, normalizeRole, ALLOWED_VENDOR_STATUSES, TAX_CODE_REGEX } = require('../constants');
const { sendVendorApprovalEmail } = require('../utils/vendorEmail.util');

const formatVendor = (row) => ({
  id_ncc: Number(row.id_ncc),
  id_nguoidung: Number(row.id_nguoidung),
  ten_doanh_nghiep: row.ten_doanh_nghiep,
  ma_so_thue: row.ma_so_thue,
  so_tai_khoan: row.so_tai_khoan,
  ty_le_chiet_khau: Number(row.ty_le_chiet_khau),
  trang_thai_duyet: row.trang_thai_duyet,
  ...(row.nguoi_dung && {
    nguoi_dung: {
      ho_ten: row.nguoi_dung.ho_ten,
      email: row.nguoi_dung.email,
      sdt: row.nguoi_dung.sdt,
      trang_thai_tk: row.nguoi_dung.trang_thai_tk,
    },
  }),
  ...(row._count && { so_khach_san: row._count.khach_san }),
});

/**
 * POST /api/vendors/register
 */
const registerVendorProfile = async (req, res, next) => {
  try {
    const { ten_doanh_nghiep, ma_so_thue, so_tai_khoan } = req.body;

    if (
      !String(ten_doanh_nghiep || '').trim() ||
      !String(ma_so_thue || '').trim() ||
      !String(so_tai_khoan || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: ten_doanh_nghiep, ma_so_thue, so_tai_khoan.',
      });
    }

    const userId = BigInt(req.user.id_nguoidung);
    const existing = await prisma.ho_so_ncc.findUnique({ where: { id_nguoidung: userId } });

    if (existing) {
      const currentStatus = String(existing.trang_thai_duyet || '').toUpperCase();
      if (currentStatus !== 'TU_CHOI') {
        return res.status(409).json({
          success: false,
          message: `Bạn đã có hồ sơ nhà cung cấp với trạng thái "${currentStatus}".`,
        });
      }

      const resubmitted = await prisma.ho_so_ncc.update({
        where: { id_nguoidung: userId },
        data: {
          ten_doanh_nghiep: String(ten_doanh_nghiep).trim(),
          ma_so_thue: String(ma_so_thue).trim(),
          so_tai_khoan: String(so_tai_khoan).trim(),
          trang_thai_duyet: 'CHO_DUYET',
        },
      });

      return res.status(200).json({
        success: true,
        message: 'Đã gửi lại hồ sơ nhà cung cấp để quản trị viên phê duyệt.',
        data: formatVendor(resubmitted),
      });
    }

    const created = await prisma.ho_so_ncc.create({
      data: {
        id_nguoidung: userId,
        ten_doanh_nghiep: String(ten_doanh_nghiep).trim(),
        ma_so_thue: String(ma_so_thue).trim(),
        so_tai_khoan: String(so_tai_khoan).trim(),
        trang_thai_duyet: 'CHO_DUYET',
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Đăng ký hồ sơ nhà cung cấp thành công. Vui lòng chờ quản trị viên phê duyệt.',
      data: formatVendor(created),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/vendors/me
 */
const getMyVendorProfile = async (req, res, next) => {
  try {
    const profile = await prisma.ho_so_ncc.findUnique({
      where: { id_nguoidung: BigInt(req.user.id_nguoidung) },
      include: { _count: { select: { khach_san: true } } },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Bạn chưa có hồ sơ nhà cung cấp.',
      });
    }

    return res.status(200).json({
      success: true,
      data: formatVendor(profile),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/vendors/me
 */
const updateMyVendorProfile = async (req, res, next) => {
  try {
    const { ten_doanh_nghiep, ma_so_thue, so_tai_khoan } = req.body;
    const current = await prisma.ho_so_ncc.findUnique({
      where: { id_nguoidung: BigInt(req.user.id_nguoidung) },
    });

    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy hồ sơ nhà cung cấp.',
      });
    }

    const nextBizName =
      ten_doanh_nghiep !== undefined ? String(ten_doanh_nghiep || '').trim() : current.ten_doanh_nghiep;
    const nextTaxCode =
      ma_so_thue !== undefined ? String(ma_so_thue || '').trim() : current.ma_so_thue;
    const nextBankAcc =
      so_tai_khoan !== undefined ? String(so_tai_khoan || '').trim() : current.so_tai_khoan;

    if (nextBizName.length < 2 || nextBizName.length > 150) {
      return res.status(400).json({
        success: false,
        message: 'Tên doanh nghiệp phải từ 2 đến 150 ký tự.',
      });
    }

    if (!TAX_CODE_REGEX.test(nextTaxCode)) {
      return res.status(400).json({
        success: false,
        message: 'Mã số thuế không hợp lệ (gồm 10 chữ số, hoặc 10 chữ số kèm "-XXX").',
      });
    }

    if (nextBankAcc.length < 6 || nextBankAcc.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Số tài khoản ngân hàng phải từ 6 đến 100 ký tự.',
      });
    }

    const taxDup = await prisma.ho_so_ncc.findFirst({
      where: {
        ma_so_thue: nextTaxCode,
        id_ncc: { not: current.id_ncc },
      },
      select: { id_ncc: true },
    });
    if (taxDup) {
      return res.status(409).json({
        success: false,
        message: 'Mã số thuế doanh nghiệp đã được sử dụng bởi nhà cung cấp khác.',
      });
    }

    const updated = await prisma.ho_so_ncc.update({
      where: { id_ncc: current.id_ncc },
      data: {
        ten_doanh_nghiep: nextBizName,
        ma_so_thue: nextTaxCode,
        so_tai_khoan: nextBankAcc,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật hồ sơ nhà cung cấp thành công.',
      data: formatVendor(updated),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/vendors (Admin)
 */
const listVendorsAdmin = async (req, res, next) => {
  try {
    const { trang_thai_duyet, keyword } = req.query;
    const where = {};

    if (trang_thai_duyet) {
      where.trang_thai_duyet = { equals: String(trang_thai_duyet).trim(), mode: 'insensitive' };
    }
    if (keyword) {
      const kw = String(keyword).trim();
      where.OR = [
        { ten_doanh_nghiep: { contains: kw, mode: 'insensitive' } },
        { ma_so_thue: { contains: kw, mode: 'insensitive' } },
        { nguoi_dung: { ho_ten: { contains: kw, mode: 'insensitive' } } },
        { nguoi_dung: { email: { contains: kw, mode: 'insensitive' } } },
      ];
    }

    const rows = await prisma.ho_so_ncc.findMany({
      where,
      include: {
        nguoi_dung: { select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true } },
        _count: { select: { khach_san: true } },
      },
      orderBy: { id_ncc: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: rows.map(formatVendor),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/vendors/:id/approval (Admin)
 * Phê duyệt / từ chối / tạm ngưng đơn đăng ký đối tác NCC và tự động gửi email thông báo.
 */
const approveVendorAdmin = async (req, res, next) => {
  try {
    const vendorId = BigInt(req.params.id);
    const { trang_thai_duyet, ty_le_chiet_khau, ly_do } = req.body;

    const nextStatus = trang_thai_duyet ? String(trang_thai_duyet).trim().toUpperCase() : null;
    if (nextStatus && !ALLOWED_VENDOR_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `trang_thai_duyet không hợp lệ. Chỉ chấp nhận: ${ALLOWED_VENDOR_STATUSES.join(', ')}.`,
      });
    }

    if (ty_le_chiet_khau !== undefined) {
      const rate = Number(ty_le_chiet_khau);
      if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        return res.status(400).json({
          success: false,
          message: 'ty_le_chiet_khau phải nằm trong khoảng từ 0 đến 100 (%).',
        });
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.ho_so_ncc.findUnique({
        where: { id_ncc: vendorId },
        include: { nguoi_dung: { include: { vai_tro: true } } },
      });
      if (!current) {
        const err = new Error('Không tìm thấy hồ sơ nhà cung cấp.');
        err.statusCode = 404;
        throw err;
      }

      const prevStatus = String(current.trang_thai_duyet || '').toUpperCase();
      const finalStatus = nextStatus || prevStatus;
      const finalRate =
        ty_le_chiet_khau !== undefined ? Number(ty_le_chiet_khau) : Number(current.ty_le_chiet_khau);

      const saved = await tx.ho_so_ncc.update({
        where: { id_ncc: vendorId },
        data: { trang_thai_duyet: finalStatus, ty_le_chiet_khau: finalRate },
        include: {
          nguoi_dung: { select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true } },
          _count: { select: { khach_san: true } },
        },
      });

      if (finalStatus === 'DA_DUYET' && normalizeRole(current.nguoi_dung.vai_tro.ten_vaitro) === ROLES.USER) {
        const allRoles = await tx.vai_tro.findMany();
        const vendorRole = allRoles.find((r) => normalizeRole(r.ten_vaitro) === ROLES.VENDOR);
        if (vendorRole) {
          await tx.nguoi_dung.update({
            where: { id_nguoidung: current.id_nguoidung },
            data: { id_vaitro: vendorRole.id_vaitro },
          });
        }
      }

      return { saved, prevStatus, finalStatus, finalRate, owner: current.nguoi_dung };
    });

    // Tự động gửi email thông báo khi Admin thay đổi trạng thái xét duyệt (DA_DUYET / TU_CHOI / TAM_NGUNG)
    let emailNotification = null;
    if (
      nextStatus &&
      result.finalStatus !== result.prevStatus &&
      ['DA_DUYET', 'TU_CHOI', 'TAM_NGUNG'].includes(result.finalStatus)
    ) {
      emailNotification = await sendVendorApprovalEmail({
        to: result.owner?.email,
        ownerName: result.owner?.ho_ten,
        businessName: result.saved.ten_doanh_nghiep,
        taxCode: result.saved.ma_so_thue,
        commissionRate: result.finalRate,
        status: result.finalStatus,
        reason: ly_do,
      });
    }

    let message = 'Cập nhật trạng thái phê duyệt nhà cung cấp thành công.';
    if (result.finalStatus === 'DA_DUYET' && nextStatus) {
      message = emailNotification?.sent
        ? `Đã phê duyệt đối tác "${result.saved.ten_doanh_nghiep}" và gửi email thông báo tới ${emailNotification.to}.`
        : `Đã phê duyệt đối tác "${result.saved.ten_doanh_nghiep}" (chưa gửi được email thông báo).`;
    } else if (result.finalStatus === 'TU_CHOI' && nextStatus) {
      message = emailNotification?.sent
        ? `Đã từ chối hồ sơ "${result.saved.ten_doanh_nghiep}" và gửi email thông báo tới ${emailNotification.to}.`
        : `Đã từ chối hồ sơ "${result.saved.ten_doanh_nghiep}".`;
    } else if (result.finalStatus === 'TAM_NGUNG' && nextStatus) {
      message = emailNotification?.sent
        ? `Đã tạm ngưng hợp tác với "${result.saved.ten_doanh_nghiep}" và gửi email thông báo tới ${emailNotification.to}.`
        : `Đã tạm ngưng hợp tác với "${result.saved.ten_doanh_nghiep}".`;
    }

    return res.status(200).json({
      success: true,
      message,
      email_notification: emailNotification,
      data: formatVendor(result.saved),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  registerVendorProfile,
  getMyVendorProfile,
  updateMyVendorProfile,
  listVendorsAdmin,
  approveVendorAdmin,
};

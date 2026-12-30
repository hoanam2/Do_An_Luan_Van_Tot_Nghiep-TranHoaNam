const { prisma } = require('../../shared/config/prisma');
const { TAX_CODE_REGEX, formatStatusLabel } = require('../../shared/constants');

/**
 * Đọc bổ sung 4 cột đề xuất thay đổi hoa hồng từ bảng ho_so_ncc (không phụ thuộc Prisma Client cache).
 */
const fetchProposalMap = async (vendorIds = []) => {
  const ids = vendorIds.map((id) => BigInt(id));
  if (ids.length === 0) return new Map();
  const rows = await prisma.$queryRaw`
    SELECT id_ncc, chiet_khau_de_xuat, ly_do_de_xuat, trang_thai_de_xuat, ngay_de_xuat
    FROM ho_so_ncc
    WHERE id_ncc = ANY(${ids}::bigint[])
  `;
  const map = new Map();
  for (const r of rows) {
    map.set(Number(r.id_ncc), {
      chiet_khau_de_xuat: r.chiet_khau_de_xuat !== null ? Number(r.chiet_khau_de_xuat) : null,
      ly_do_de_xuat: r.ly_do_de_xuat || null,
      trang_thai_de_xuat: r.trang_thai_de_xuat || null,
      ngay_de_xuat: r.ngay_de_xuat || null,
    });
  }
  return map;
};

const formatVendor = (row, proposal = null) => ({
  id_ncc: Number(row.id_ncc),
  id_nguoidung: Number(row.id_nguoidung),
  ten_doanh_nghiep: row.ten_doanh_nghiep,
  ma_so_thue: row.ma_so_thue,
  so_tai_khoan: row.so_tai_khoan,
  ty_le_chiet_khau: Number(row.ty_le_chiet_khau),
  chiet_khau_de_xuat: proposal?.chiet_khau_de_xuat ?? null,
  ly_do_de_xuat: proposal?.ly_do_de_xuat ?? null,
  trang_thai_de_xuat: proposal?.trang_thai_de_xuat ?? null,
  ngay_de_xuat: proposal?.ngay_de_xuat ?? null,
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
          message: `Bạn đã có hồ sơ nhà cung cấp với trạng thái "${formatStatusLabel(currentStatus)}".`,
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
      include: {
        nguoi_dung: {
          select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true },
        },
        _count: { select: { khach_san: true } },
      },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Bạn chưa có hồ sơ nhà cung cấp.',
      });
    }

    const propMap = await fetchProposalMap([profile.id_ncc]);
    return res.status(200).json({
      success: true,
      data: formatVendor(profile, propMap.get(Number(profile.id_ncc))),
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
 * POST /api/vendors/me/pause
 * Nhà cung cấp tạm ngưng nhận đặt phòng (ẩn khách sạn tạm thời, có thể mở lại bất cứ lúc nào).
 * Các đơn đặt phòng đang có vẫn được giữ nguyên để khách sạn tiếp tục phục vụ.
 */
const pauseMyService = async (req, res, next) => {
  try {
    const profile = await prisma.ho_so_ncc.findUnique({
      where: { id_nguoidung: BigInt(req.user.id_nguoidung) },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy hồ sơ nhà cung cấp.',
      });
    }

    const currentStatus = String(profile.trang_thai_duyet || '').toUpperCase();
    if (currentStatus === 'NGUNG_HOP_TAC') {
      return res.status(400).json({
        success: false,
        message: 'Hợp đồng hợp tác đã chấm dứt, không thể chuyển sang trạng thái tạm ngưng.',
      });
    }
    if (currentStatus === 'TAM_NGUNG') {
      return res.status(400).json({
        success: false,
        message: 'Dịch vụ của bạn hiện đã ở trạng thái tạm ngưng nhận đơn.',
      });
    }
    if (currentStatus !== 'DA_DUYET') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ nhà cung cấp đang hoạt động mới có thể tạm ngưng dịch vụ.',
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const savedProfile = await tx.ho_so_ncc.update({
        where: { id_ncc: profile.id_ncc },
        data: { trang_thai_duyet: 'TAM_NGUNG' },
        include: {
          nguoi_dung: {
            select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true },
          },
          _count: { select: { khach_san: true } },
        },
      });

      await tx.khach_san.updateMany({
        where: { id_ncc: profile.id_ncc, trang_thai_duyet: 'DA_DUYET' },
        data: { trang_thai_duyet: 'AN' },
      });

      return savedProfile;
    });

    return res.status(200).json({
      success: true,
      message:
        'Đã tạm ngưng nhận đặt phòng mới. Toàn bộ khách sạn đã tạm ẩn khỏi sàn, các đơn hiện có vẫn giữ nguyên để bạn tiếp tục phục vụ.',
      data: formatVendor(updated),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/vendors/me/resume
 * Nhà cung cấp mở lại dịch vụ sau khi tạm ngưng (chỉ áp dụng cho trạng thái TAM_NGUNG).
 */
const resumeMyService = async (req, res, next) => {
  try {
    const profile = await prisma.ho_so_ncc.findUnique({
      where: { id_nguoidung: BigInt(req.user.id_nguoidung) },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy hồ sơ nhà cung cấp.',
      });
    }

    const currentStatus = String(profile.trang_thai_duyet || '').toUpperCase();
    if (currentStatus === 'NGUNG_HOP_TAC') {
      return res.status(400).json({
        success: false,
        message: 'Hợp đồng đã chấm dứt hoàn toàn. Vui lòng liên hệ quản trị viên StayWithUs nếu muốn ký hợp tác lại.',
      });
    }
    if (currentStatus !== 'TAM_NGUNG') {
      return res.status(400).json({
        success: false,
        message: 'Hồ sơ nhà cung cấp không ở trạng thái tạm ngưng.',
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const savedProfile = await tx.ho_so_ncc.update({
        where: { id_ncc: profile.id_ncc },
        data: { trang_thai_duyet: 'DA_DUYET' },
        include: {
          nguoi_dung: {
            select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true },
          },
          _count: { select: { khach_san: true } },
        },
      });

      await tx.khach_san.updateMany({
        where: { id_ncc: profile.id_ncc, trang_thai_duyet: 'AN' },
        data: { trang_thai_duyet: 'DA_DUYET' },
      });

      return savedProfile;
    });

    return res.status(200).json({
      success: true,
      message:
        'Đã mở lại dịch vụ thành công! Các khách sạn của bạn đã hiển thị trở lại để tiếp tục nhận đặt phòng.',
      data: formatVendor(updated),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/vendors/me/terminate
 * Nhà cung cấp chủ động chấm dứt hợp tác với StayWithUs.
 * - Bắt buộc thanh toán xong toàn bộ hóa đơn / đơn đặt phòng chưa thanh toán và hoàn tất các giao dịch chờ hoàn tiền trước khi chấm dứt.
 * - Các đơn đặt phòng đang có (Chờ xác nhận / Đã xác nhận / Đang lưu trú) KHÔNG bị xóa mà vẫn giữ nguyên để khách sạn tự tiếp tục cung cấp dịch vụ.
 * - Chuyển hồ sơ NCC sang NGUNG_HOP_TAC và ẩn toàn bộ khách sạn để ngừng nhận đơn mới.
 */
const terminateMyCooperation = async (req, res, next) => {
  try {
    const profile = await prisma.ho_so_ncc.findUnique({
      where: { id_nguoidung: BigInt(req.user.id_nguoidung) },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy hồ sơ nhà cung cấp.',
      });
    }

    const currentStatus = String(profile.trang_thai_duyet || '').toUpperCase();
    if (currentStatus === 'NGUNG_HOP_TAC') {
      return res.status(400).json({
        success: false,
        message: 'Hồ sơ nhà cung cấp đã chấm dứt hợp tác với StayWithUs.',
      });
    }

    // 1. Kiểm tra các đơn/hóa đơn chưa thanh toán (bắt buộc thanh toán xong trước khi chấm dứt)
    const unpaidBookingCount = await prisma.don_dat_phong.count({
      where: {
        khach_san: { id_ncc: profile.id_ncc },
        trang_thai_don: { in: ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN', 'HOAN_THANH'] },
        thanh_toan: {
          none: { trang_thai_tt: 'DA_THANH_TOAN' },
        },
      },
    });

    if (unpaidBookingCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể chấm dứt hợp tác vì vẫn còn ${unpaidBookingCount} hóa đơn / đơn đặt phòng chưa thanh toán. Vui lòng hoàn tất thanh toán các đơn này trước.`,
      });
    }

    // 2. Kiểm tra các giao dịch chờ hoàn tiền (đơn đã hủy/từ chối nhưng đã thu tiền)
    const pendingRefundCount = await prisma.thanh_toan.count({
      where: {
        trang_thai_tt: 'DA_THANH_TOAN',
        don_dat_phong: {
          khach_san: { id_ncc: profile.id_ncc },
          trang_thai_don: { in: ['DA_HUY', 'TU_CHOI'] },
        },
      },
    });

    if (pendingRefundCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể chấm dứt hợp tác vì còn ${pendingRefundCount} giao dịch chờ hoàn tiền cho khách. Vui lòng hoàn tất đối soát trước.`,
      });
    }

    // 3. Đếm số đơn đang có sẽ được bảo lưu để khách sạn tiếp tục tự cung cấp
    const activeBookingCount = await prisma.don_dat_phong.count({
      where: {
        khach_san: { id_ncc: profile.id_ncc },
        trang_thai_don: { in: ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN'] },
      },
    });

    const updated = await prisma.$transaction(async (tx) => {
      const savedProfile = await tx.ho_so_ncc.update({
        where: { id_ncc: profile.id_ncc },
        data: { trang_thai_duyet: 'NGUNG_HOP_TAC' },
        include: {
          nguoi_dung: {
            select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true },
          },
          _count: { select: { khach_san: true } },
        },
      });

      await tx.khach_san.updateMany({
        where: { id_ncc: profile.id_ncc },
        data: { trang_thai_duyet: 'AN' },
      });

      return savedProfile;
    });

    return res.status(200).json({
      success: true,
      message:
        activeBookingCount > 0
          ? `Đã chấm dứt hợp tác với StayWithUs và ẩn toàn bộ khách sạn để ngừng nhận đơn mới. ${activeBookingCount} đơn đặt phòng đang có vẫn được giữ nguyên để khách sạn tiếp tục tự phục vụ.`
          : 'Đã chấm dứt hợp tác với StayWithUs. Toàn bộ khách sạn của bạn đã được ẩn khỏi hệ thống đặt phòng.',
      data: {
        ...formatVendor(updated),
        active_bookings_remaining: activeBookingCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/vendors/me/commission-proposal/respond (Vendor)
 * Nhà cung cấp phản hồi đồng ý (ACCEPT) hoặc từ chối (REJECT) đề xuất điều chỉnh hoa hồng của Admin.
 */
const respondCommissionProposalVendor = async (req, res, next) => {
  try {
    const action = String(req.body.hanh_dong || req.body.action || '').trim().toUpperCase();
    const replyReason = String(req.body.ly_do_tu_choi || req.body.ly_do || '').trim();
    if (!['ACCEPT', 'REJECT'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Hành động phản hồi không hợp lệ.',
      });
    }

    const profile = await prisma.ho_so_ncc.findUnique({
      where: { id_nguoidung: BigInt(req.user.id_nguoidung) },
      include: {
        nguoi_dung: {
          select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true },
        },
        _count: { select: { khach_san: true } },
      },
    });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ nhà cung cấp.' });
    }

    const propMap = await fetchProposalMap([profile.id_ncc]);
    const prop = propMap.get(Number(profile.id_ncc));
    if (!prop || prop.trang_thai_de_xuat !== 'CHO_NCC_XAC_NHAN' || prop.chiet_khau_de_xuat === null) {
      return res.status(400).json({
        success: false,
        message: 'Hiện không có đề xuất thay đổi hoa hồng nào đang chờ xác nhận.',
      });
    }

    if (action === 'ACCEPT') {
      const nextRate = Number(prop.chiet_khau_de_xuat);
      await prisma.$executeRaw`
        UPDATE ho_so_ncc
        SET ty_le_chiet_khau = ${nextRate},
            chiet_khau_de_xuat = NULL,
            trang_thai_de_xuat = 'DA_DONG_Y'
        WHERE id_ncc = ${profile.id_ncc}
      `;
      const updated = await prisma.ho_so_ncc.findUnique({
        where: { id_ncc: profile.id_ncc },
        include: { _count: { select: { khach_san: true } } },
      });
      const updatedPropMap = await fetchProposalMap([profile.id_ncc]);
      return res.status(200).json({
        success: true,
        message: `Bạn đã đồng ý áp dụng mức phí hoa hồng mới ${nextRate}% (áp dụng cho các đơn đặt phòng mới từ thời điểm này).`,
        data: formatVendor(updated, updatedPropMap.get(Number(profile.id_ncc))),
      });
    }

    const rejectNote = replyReason
      ? `NCC từ chối: ${replyReason}`
      : 'NCC từ chối đề xuất điều chỉnh hoa hồng.';
    await prisma.$executeRaw`
      UPDATE ho_so_ncc
      SET chiet_khau_de_xuat = NULL,
          ly_do_de_xuat = ${rejectNote},
          trang_thai_de_xuat = 'DA_TU_CHOI'
      WHERE id_ncc = ${profile.id_ncc}
    `;
    const updatedPropMap = await fetchProposalMap([profile.id_ncc]);
    return res.status(200).json({
      success: true,
      message: `Bạn đã từ chối đề xuất. Mức phí hoa hồng tiếp tục giữ nguyên ở ${Number(profile.ty_le_chiet_khau)}%.`,
      data: formatVendor(profile, updatedPropMap.get(Number(profile.id_ncc))),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  fetchProposalMap,
  formatVendor,
  registerVendorProfile,
  getMyVendorProfile,
  updateMyVendorProfile,
  pauseMyService,
  resumeMyService,
  terminateMyCooperation,
  respondCommissionProposalVendor,
};

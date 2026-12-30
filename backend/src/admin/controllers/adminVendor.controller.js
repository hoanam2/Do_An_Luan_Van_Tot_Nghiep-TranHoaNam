const { prisma } = require('../../shared/config/prisma');
const { ROLES, ALLOWED_VENDOR_STATUSES, normalizeRole } = require('../../shared/constants');
const {
  sendVendorApprovalEmail,
  sendCommissionProposalEmail,
} = require('../../vendor/utils/vendorEmail.util');
const { fetchProposalMap, formatVendor } = require('../../vendor/controllers/vendor.controller');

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

    const propMap = await fetchProposalMap(rows.map((r) => r.id_ncc));
    return res.status(200).json({
      success: true,
      data: rows.map((r) => formatVendor(r, propMap.get(Number(r.id_ncc)))),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/vendors/:id/detail (Admin)
 * Xem đầy đủ hồ sơ doanh nghiệp, hợp đồng, danh sách khách sạn và thống kê tài chính/nghĩa vụ thanh toán của 1 NCC.
 */
const getVendorDetailAdmin = async (req, res, next) => {
  try {
    const vendorId = BigInt(req.params.id);
    const vendor = await prisma.ho_so_ncc.findUnique({
      where: { id_ncc: vendorId },
      include: {
        nguoi_dung: { select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true } },
        khach_san: {
          include: { dia_diem: { select: { tinh_thanh: true, quan_huyen: true } } },
          orderBy: { id_khachsan: 'desc' },
        },
        _count: { select: { khach_san: true } },
      },
    });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy hồ sơ nhà cung cấp.',
      });
    }

    const [propMap, bookings] = await Promise.all([
      fetchProposalMap([vendor.id_ncc]),
      prisma.don_dat_phong.findMany({
        where: { khach_san: { id_ncc: vendor.id_ncc } },
        select: {
          id_dondat: true,
          tong_tien: true,
          phi_hoa_hong: true,
          trang_thai_don: true,
          thanh_toan: { select: { trang_thai_tt: true } },
        },
      }),
    ]);

    let totalRevenue = 0;
    let totalCommission = 0;
    let activeBookings = 0;
    let unpaidBookings = 0;
    let unpaidAmount = 0;
    let pendingRefunds = 0;

    for (const b of bookings) {
      const st = String(b.trang_thai_don || '').toUpperCase();
      const amount = Number(b.tong_tien || 0);
      const commission = Number(b.phi_hoa_hong || 0);
      const hasPaid = b.thanh_toan.some(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'DA_THANH_TOAN'
      );

      if (['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN'].includes(st)) {
        activeBookings += 1;
      }

      if (!['DA_HUY', 'TU_CHOI'].includes(st)) {
        totalRevenue += amount;
        totalCommission += commission;
        if (!hasPaid) {
          unpaidBookings += 1;
          unpaidAmount += amount;
        }
      } else if (hasPaid) {
        pendingRefunds += 1;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        vendor: formatVendor(vendor, propMap.get(Number(vendor.id_ncc))),
        hotels: vendor.khach_san.map((h) => ({
          id_khachsan: Number(h.id_khachsan),
          ten_khachsan: h.ten_khachsan,
          loai_hinh: h.loai_hinh,
          dia_chi: h.dia_chi,
          hang_sao: h.hang_sao,
          trang_thai_duyet: h.trang_thai_duyet,
          tinh_thanh: h.dia_diem?.tinh_thanh || null,
          quan_huyen: h.dia_diem?.quan_huyen || null,
        })),
        summary: {
          total_bookings: bookings.length,
          active_bookings: activeBookings,
          unpaid_bookings: unpaidBookings,
          unpaid_amount: unpaidAmount,
          pending_refunds: pendingRefunds,
          total_revenue: totalRevenue,
          total_commission: totalCommission,
          net_revenue: Math.max(0, totalRevenue - totalCommission),
        },
      },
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
        message: 'Trạng thái phê duyệt đối tác không hợp lệ.',
      });
    }

    if (ty_le_chiet_khau !== undefined) {
      const rate = Number(ty_le_chiet_khau);
      if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
        return res.status(400).json({
          success: false,
          message: 'Tỷ lệ chiết khấu phải nằm trong khoảng từ 0 đến 100 (%).',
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
      const currentRate = Number(current.ty_le_chiet_khau);

      if (
        prevStatus === 'DA_DUYET' &&
        ty_le_chiet_khau !== undefined &&
        Number(ty_le_chiet_khau) !== currentRate
      ) {
        const err = new Error(
          'Không thể thay đổi trực tiếp phí hoa hồng của đối tác đang hợp tác. Vui lòng gửi đề xuất điều chỉnh (kèm Email) để Nhà cung cấp xác nhận đồng ý trước.'
        );
        err.statusCode = 400;
        throw err;
      }

      const finalRate = ty_le_chiet_khau !== undefined ? Number(ty_le_chiet_khau) : currentRate;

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

/**
 * POST /api/vendors/:id/commission-proposal (Admin)
 * Admin gửi đề xuất điều chỉnh phí hoa hồng kèm Email thông báo; chỉ có hiệu lực sau khi NCC xác nhận đồng ý.
 */
const proposeCommissionAdmin = async (req, res, next) => {
  try {
    const vendorId = BigInt(req.params.id);
    const proposedRate = Number(req.body.chiet_khau_de_xuat);
    const reason = String(req.body.ly_do || '').trim();

    if (!Number.isFinite(proposedRate) || proposedRate < 0 || proposedRate > 100) {
      return res.status(400).json({
        success: false,
        message: 'Tỷ lệ chiết khấu đề xuất phải nằm trong khoảng từ 0 đến 100 (%).',
      });
    }
    if (reason.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập rõ lý do đề xuất điều chỉnh phí hoa hồng (tối thiểu 5 ký tự).',
      });
    }

    const vendor = await prisma.ho_so_ncc.findUnique({
      where: { id_ncc: vendorId },
      include: {
        nguoi_dung: { select: { ho_ten: true, email: true } },
        _count: { select: { khach_san: true } },
      },
    });

    if (!vendor) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hồ sơ nhà cung cấp.' });
    }
    if (String(vendor.trang_thai_duyet).toUpperCase() !== 'DA_DUYET') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ gửi đề xuất điều chỉnh hoa hồng cho đối tác đang hợp tác.',
      });
    }
    if (proposedRate === Number(vendor.ty_le_chiet_khau)) {
      return res.status(400).json({
        success: false,
        message: 'Mức chiết khấu đề xuất đang trùng với mức hiện tại.',
      });
    }

    await prisma.$executeRaw`
      UPDATE ho_so_ncc
      SET chiet_khau_de_xuat = ${proposedRate},
          ly_do_de_xuat = ${reason},
          trang_thai_de_xuat = 'CHO_NCC_XAC_NHAN',
          ngay_de_xuat = NOW()
      WHERE id_ncc = ${vendorId}
    `;

    const emailResult = await sendCommissionProposalEmail({
      to: vendor.nguoi_dung?.email,
      ownerName: vendor.nguoi_dung?.ho_ten,
      businessName: vendor.ten_doanh_nghiep,
      currentRate: Number(vendor.ty_le_chiet_khau),
      proposedRate,
      reason,
    });

    const propMap = await fetchProposalMap([vendor.id_ncc]);
    return res.status(200).json({
      success: true,
      message: emailResult?.sent
        ? `Đã gửi đề xuất điều chỉnh hoa hồng (${proposedRate}%) qua Email tới ${emailResult.to}. Đang chờ Nhà cung cấp xác nhận.`
        : `Đã lưu đề xuất điều chỉnh hoa hồng (${proposedRate}%). Đang chờ Nhà cung cấp xác nhận trên Kênh NCC.`,
      data: formatVendor(vendor, propMap.get(Number(vendor.id_ncc))),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/vendors/:id/terminate (Admin)
 * Admin chấm dứt hợp tác với Nhà cung cấp.
 * - Bắt buộc thanh toán xong các hóa đơn/đơn chưa thanh toán & hoàn tất giao dịch chờ hoàn tiền.
 * - Giữ nguyên các đơn đang có để khách sạn tiếp tục tự cung cấp dịch vụ.
 * - Chuyển trạng thái sang NGUNG_HOP_TAC, ẩn toàn bộ khách sạn & gửi Email thông báo.
 */
const terminateVendorAdmin = async (req, res, next) => {
  try {
    const vendorId = BigInt(req.params.id);
    const reason = String(req.body.ly_do || '').trim();

    const profile = await prisma.ho_so_ncc.findUnique({
      where: { id_ncc: vendorId },
      include: {
        nguoi_dung: { select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true } },
        _count: { select: { khach_san: true } },
      },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy hồ sơ nhà cung cấp.',
      });
    }

    if (String(profile.trang_thai_duyet || '').toUpperCase() === 'NGUNG_HOP_TAC') {
      return res.status(400).json({
        success: false,
        message: 'Đối tác này đã ở trạng thái chấm dứt hợp tác.',
      });
    }

    const unpaidBookingCount = await prisma.don_dat_phong.count({
      where: {
        khach_san: { id_ncc: profile.id_ncc },
        trang_thai_don: { in: ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN', 'HOAN_THANH'] },
        thanh_toan: { none: { trang_thai_tt: 'DA_THANH_TOAN' } },
      },
    });

    if (unpaidBookingCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Không thể chấm dứt hợp tác vì còn ${unpaidBookingCount} hóa đơn / đơn đặt phòng chưa thanh toán. Cần hoàn tất thanh toán trước.`,
      });
    }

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
        message: `Không thể chấm dứt hợp tác vì còn ${pendingRefundCount} giao dịch chờ hoàn tiền cho khách.`,
      });
    }

    const activeBookingCount = await prisma.don_dat_phong.count({
      where: {
        khach_san: { id_ncc: profile.id_ncc },
        trang_thai_don: { in: ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN'] },
      },
    });

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.ho_so_ncc.update({
        where: { id_ncc: profile.id_ncc },
        data: { trang_thai_duyet: 'NGUNG_HOP_TAC' },
        include: {
          nguoi_dung: { select: { ho_ten: true, email: true, sdt: true, trang_thai_tk: true } },
          _count: { select: { khach_san: true } },
        },
      });

      await tx.khach_san.updateMany({
        where: { id_ncc: profile.id_ncc },
        data: { trang_thai_duyet: 'AN' },
      });

      return saved;
    });

    await sendVendorApprovalEmail({
      to: profile.nguoi_dung?.email,
      ownerName: profile.nguoi_dung?.ho_ten,
      businessName: profile.ten_doanh_nghiep,
      taxCode: profile.ma_so_thue,
      commissionRate: Number(profile.ty_le_chiet_khau),
      status: 'TAM_NGUNG',
      reason: reason || 'Quản trị viên StayWithUs đã thực hiện chấm dứt hợp đồng hợp tác.',
    }).catch(() => null);

    return res.status(200).json({
      success: true,
      message:
        activeBookingCount > 0
          ? `Đã chấm dứt hợp tác với "${profile.ten_doanh_nghiep}" và ẩn toàn bộ khách sạn. ${activeBookingCount} đơn đang có vẫn được bảo lưu để khách sạn tiếp tục phục vụ.`
          : `Đã chấm dứt hợp tác với "${profile.ten_doanh_nghiep}" và ẩn toàn bộ khách sạn khỏi sàn.`,
      data: formatVendor(updated),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listVendorsAdmin,
  getVendorDetailAdmin,
  approveVendorAdmin,
  proposeCommissionAdmin,
  terminateVendorAdmin,
};

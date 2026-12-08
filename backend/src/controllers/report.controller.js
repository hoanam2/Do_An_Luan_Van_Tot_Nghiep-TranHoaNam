const { prisma } = require('../config/prisma');
const { ROLES } = require('../constants');
const { fillTwelveMonths } = require('../utils/helpers');

// ============================================
// BÁO CÁO QUẢN TRỊ VIÊN (ADMIN DASHBOARD)
// ============================================

/**
 * GET /api/reports/admin/overview
 */
const getAdminOverview = async (_req, res, next) => {
  try {
    const [roles, vendors, hotels, bookings, paidAgg, pendingRefundAgg, refundedAgg] = await Promise.all([
      prisma.vai_tro.findMany({
        include: { _count: { select: { nguoi_dung: true } } },
        orderBy: { id_vaitro: 'asc' },
      }),
      prisma.ho_so_ncc.findMany({ select: { trang_thai_duyet: true } }),
      prisma.khach_san.findMany({ select: { trang_thai_duyet: true } }),
      prisma.don_dat_phong.findMany({
        select: { trang_thai_don: true, tong_tien: true, phi_hoa_hong: true },
      }),
      prisma.thanh_toan.aggregate({
        where: {
          trang_thai_tt: { equals: 'DA_THANH_TOAN', mode: 'insensitive' },
          don_dat_phong: { trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] } },
        },
        _sum: { so_tien: true },
        _count: { id_thanhtoan: true },
      }),
      prisma.thanh_toan.aggregate({
        where: {
          trang_thai_tt: { equals: 'DA_THANH_TOAN', mode: 'insensitive' },
          don_dat_phong: { trang_thai_don: { in: ['DA_HUY', 'TU_CHOI'] } },
        },
        _sum: { so_tien: true },
        _count: { id_thanhtoan: true },
      }),
      prisma.thanh_toan.aggregate({
        where: { trang_thai_tt: { equals: 'DA_HOAN_TIEN', mode: 'insensitive' } },
        _sum: { so_tien: true },
        _count: { id_thanhtoan: true },
      }),
    ]);

    const vendorStats = {
      tong_ncc: vendors.length,
      da_duyet: vendors.filter((v) => String(v.trang_thai_duyet).toUpperCase() === 'DA_DUYET').length,
      cho_duyet: vendors.filter((v) => String(v.trang_thai_duyet).toUpperCase() === 'CHO_DUYET').length,
    };

    const hotelStats = {
      tong_khach_san: hotels.length,
      da_duyet: hotels.filter((h) => String(h.trang_thai_duyet).toUpperCase() === 'DA_DUYET').length,
      cho_duyet: hotels.filter((h) => String(h.trang_thai_duyet).toUpperCase() === 'CHO_DUYET').length,
    };

    const bookingStats = {
      tong_don: bookings.length,
      cho_xac_nhan: 0,
      da_xac_nhan: 0,
      da_checkin: 0,
      hoan_thanh: 0,
      da_huy_tu_choi: 0,
      tong_doanh_thu: 0,
      tong_hoa_hong: 0,
    };

    for (const b of bookings) {
      const st = String(b.trang_thai_don || '').toUpperCase();
      if (st === 'CHO_XAC_NHAN') bookingStats.cho_xac_nhan += 1;
      else if (st === 'DA_XAC_NHAN') bookingStats.da_xac_nhan += 1;
      else if (st === 'DA_CHECKIN') bookingStats.da_checkin += 1;
      else if (st === 'HOAN_THANH') bookingStats.hoan_thanh += 1;
      else if (st === 'DA_HUY' || st === 'TU_CHOI') bookingStats.da_huy_tu_choi += 1;

      if (st !== 'DA_HUY' && st !== 'TU_CHOI') {
        bookingStats.tong_doanh_thu += Number(b.tong_tien || 0);
        bookingStats.tong_hoa_hong += Number(b.phi_hoa_hong || 0);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        nguoi_dung_theo_vai_tro: roles.map((r) => ({
          ten_vaitro: r.ten_vaitro,
          so_luong: r._count.nguoi_dung,
        })),
        nha_cung_cap: vendorStats,
        khach_san: hotelStats,
        don_dat_phong: bookingStats,
        thanh_toan: {
          so_giao_dich_thanh_cong: paidAgg._count.id_thanhtoan,
          tong_da_thanh_toan: Number(paidAgg._sum.so_tien || 0),
          so_giao_dich_cho_hoan_tien: pendingRefundAgg._count.id_thanhtoan,
          tong_cho_hoan_tien: Number(pendingRefundAgg._sum.so_tien || 0),
          so_giao_dich_da_hoan_tien: refundedAgg._count.id_thanhtoan,
          tong_da_hoan_tien: Number(refundedAgg._sum.so_tien || 0),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/reports/admin/revenue?year=2026
 */
const getAdminRevenue = async (req, res, next) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const yearStart = new Date(Date.UTC(year, 0, 1));
    const yearEnd = new Date(Date.UTC(year + 1, 0, 1));

    const bookings = await prisma.don_dat_phong.findMany({
      where: {
        ngay_nhan_phong: { gte: yearStart, lt: yearEnd },
        trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] },
      },
      include: {
        khach_san: { include: { dia_diem: true } },
      },
    });

    const monthlyMap = new Map();
    const hotelMap = new Map();
    const locMap = new Map();

    for (const b of bookings) {
      const m = new Date(b.ngay_nhan_phong).getUTCMonth() + 1;
      const rev = Number(b.tong_tien || 0);
      const comm = Number(b.phi_hoa_hong || 0);

      const mEntry = monthlyMap.get(m) || { so_don: 0, doanh_thu: 0, phi_hoa_hong: 0 };
      mEntry.so_don += 1;
      mEntry.doanh_thu += rev;
      mEntry.phi_hoa_hong += comm;
      monthlyMap.set(m, mEntry);

      const hId = Number(b.id_khachsan);
      const hEntry = hotelMap.get(hId) || {
        id_khachsan: hId,
        ten_khachsan: b.khach_san.ten_khachsan,
        tinh_thanh: b.khach_san.dia_diem.tinh_thanh,
        so_don: 0,
        doanh_thu: 0,
        phi_hoa_hong: 0,
      };
      hEntry.so_don += 1;
      hEntry.doanh_thu += rev;
      hEntry.phi_hoa_hong += comm;
      hotelMap.set(hId, hEntry);

      const ddId = Number(b.khach_san.dia_diem.id_diadiem);
      const lEntry = locMap.get(ddId) || {
        id_diadiem: ddId,
        tinh_thanh: b.khach_san.dia_diem.tinh_thanh,
        quan_huyen: b.khach_san.dia_diem.quan_huyen,
        so_don: 0,
        doanh_thu: 0,
      };
      lEntry.so_don += 1;
      lEntry.doanh_thu += rev;
      locMap.set(ddId, lEntry);
    }

    return res.status(200).json({
      success: true,
      data: {
        nam: year,
        theo_thang: fillTwelveMonths(monthlyMap),
        top_khach_san: [...hotelMap.values()].sort((a, b) => b.doanh_thu - a.doanh_thu).slice(0, 5),
        top_dia_diem: [...locMap.values()].sort((a, b) => b.doanh_thu - a.doanh_thu).slice(0, 5),
      },
    });
  } catch (error) {
    return next(error);
  }
};

// ============================================
// BÁO CÁO NHÀ CUNG CẤP (VENDOR DASHBOARD)
// ============================================

const getVendorOverview = async (req, res, next) => {
  try {
    const vendorId =
      req.user.vai_tro === ROLES.ADMIN && req.query.id_ncc
        ? Number(req.query.id_ncc)
        : req.user.ho_so_ncc?.id_ncc;

    if (!vendorId) {
      return res.status(404).json({ success: false, message: 'Chưa có hồ sơ nhà cung cấp.' });
    }

    const vendorBigId = BigInt(vendorId);
    const [hotels, rooms, bookings, reviewAgg] = await Promise.all([
      prisma.khach_san.findMany({
        where: { id_ncc: vendorBigId },
        select: { trang_thai_duyet: true },
      }),
      prisma.phong.findMany({
        where: { loai_phong: { khach_san: { id_ncc: vendorBigId } } },
        select: { trang_thai_phong: true },
      }),
      prisma.don_dat_phong.findMany({
        where: { khach_san: { id_ncc: vendorBigId } },
        select: { trang_thai_don: true, tong_tien: true, phi_hoa_hong: true },
      }),
      prisma.danh_gia.aggregate({
        where: {
          khach_san: { id_ncc: vendorBigId },
          trang_thai_duyet: { equals: 'HIEN_THI', mode: 'insensitive' },
        },
        _avg: { so_sao: true },
        _count: { id_danhgia: true },
      }),
    ]);

    const bookingStats = {
      tong_don: bookings.length,
      cho_xac_nhan: 0,
      da_xac_nhan: 0,
      da_checkin: 0,
      hoan_thanh: 0,
      tong_doanh_thu: 0,
      tong_hoa_hong: 0,
    };
    for (const b of bookings) {
      const st = String(b.trang_thai_don || '').toUpperCase();
      if (st === 'CHO_XAC_NHAN') bookingStats.cho_xac_nhan += 1;
      else if (st === 'DA_XAC_NHAN') bookingStats.da_xac_nhan += 1;
      else if (st === 'DA_CHECKIN') bookingStats.da_checkin += 1;
      else if (st === 'HOAN_THANH') bookingStats.hoan_thanh += 1;

      if (st !== 'DA_HUY' && st !== 'TU_CHOI') {
        bookingStats.tong_doanh_thu += Number(b.tong_tien || 0);
        bookingStats.tong_hoa_hong += Number(b.phi_hoa_hong || 0);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        id_ncc: vendorId,
        khach_san: {
          tong_khach_san: hotels.length,
          da_duyet: hotels.filter((h) => String(h.trang_thai_duyet).toUpperCase() === 'DA_DUYET').length,
          cho_duyet: hotels.filter((h) => String(h.trang_thai_duyet).toUpperCase() === 'CHO_DUYET').length,
        },
        phong: {
          tong_so_phong: rooms.length,
          phong_trong: rooms.filter((r) => String(r.trang_thai_phong).toUpperCase() === 'TRONG').length,
          dang_su_dung: rooms.filter((r) => String(r.trang_thai_phong).toUpperCase() === 'DANG_SU_DUNG').length,
          bao_tri: rooms.filter((r) =>
            ['BAO_TRI', 'TAM_NGUNG'].includes(String(r.trang_thai_phong).toUpperCase())
          ).length,
        },
        don_dat_phong: {
          ...bookingStats,
          doanh_thu_thuc_nhan: bookingStats.tong_doanh_thu - bookingStats.tong_hoa_hong,
        },
        danh_gia: {
          diem_trung_binh: Math.round(Number(reviewAgg._avg.so_sao || 0) * 100) / 100,
          tong_danh_gia: reviewAgg._count.id_danhgia,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

const getVendorRevenue = async (req, res, next) => {
  try {
    const vendorId =
      req.user.vai_tro === ROLES.ADMIN && req.query.id_ncc
        ? Number(req.query.id_ncc)
        : req.user.ho_so_ncc?.id_ncc;

    if (!vendorId) {
      return res.status(404).json({ success: false, message: 'Chưa có hồ sơ nhà cung cấp.' });
    }

    const year = Number(req.query.year) || new Date().getFullYear();
    const hotelIdFilter = req.query.id_khachsan ? BigInt(req.query.id_khachsan) : null;
    const yearStart = new Date(Date.UTC(year, 0, 1));
    const yearEnd = new Date(Date.UTC(year + 1, 0, 1));

    const hotels = await prisma.khach_san.findMany({
      where: { id_ncc: BigInt(vendorId) },
      include: {
        don_dat_phong: {
          where: {
            ngay_nhan_phong: { gte: yearStart, lt: yearEnd },
            trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] },
          },
          select: { ngay_nhan_phong: true, tong_tien: true, phi_hoa_hong: true },
        },
      },
    });

    const monthlyMap = new Map();
    const byHotel = [];

    for (const h of hotels) {
      let hRev = 0;
      let hComm = 0;
      for (const b of h.don_dat_phong) {
        const rev = Number(b.tong_tien || 0);
        const comm = Number(b.phi_hoa_hong || 0);
        hRev += rev;
        hComm += comm;

        if (!hotelIdFilter || h.id_khachsan === hotelIdFilter) {
          const m = new Date(b.ngay_nhan_phong).getUTCMonth() + 1;
          const mEntry = monthlyMap.get(m) || { so_don: 0, doanh_thu: 0, phi_hoa_hong: 0 };
          mEntry.so_don += 1;
          mEntry.doanh_thu += rev;
          mEntry.phi_hoa_hong += comm;
          monthlyMap.set(m, mEntry);
        }
      }
      byHotel.push({
        id_khachsan: Number(h.id_khachsan),
        ten_khachsan: h.ten_khachsan,
        so_don: h.don_dat_phong.length,
        doanh_thu: hRev,
        phi_hoa_hong: hComm,
        thuc_nhan: hRev - hComm,
      });
    }

    byHotel.sort((a, b) => b.doanh_thu - a.doanh_thu);

    return res.status(200).json({
      success: true,
      data: {
        nam: year,
        theo_thang: fillTwelveMonths(monthlyMap),
        theo_khach_san: byHotel,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/reports/admin/customers (Admin)
 */
const listCustomersAdmin = async (req, res, next) => {
  try {
    const { keyword, trang_thai_tk } = req.query;
    const where = {
      vai_tro: { ten_vaitro: { equals: 'USER', mode: 'insensitive' } },
    };

    if (keyword) {
      const kw = String(keyword).trim();
      where.OR = [
        { ho_ten: { contains: kw, mode: 'insensitive' } },
        { email: { contains: kw, mode: 'insensitive' } },
        { sdt: { contains: kw, mode: 'insensitive' } },
      ];
    }
    if (trang_thai_tk) {
      where.trang_thai_tk = { equals: String(trang_thai_tk).trim(), mode: 'insensitive' };
    }

    const customers = await prisma.nguoi_dung.findMany({
      where,
      include: {
        don_dat_phong: { select: { tong_tien: true, trang_thai_don: true } },
        _count: { select: { danh_gia: true } },
      },
      orderBy: { id_nguoidung: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: customers.map((c) => {
        const tongChiTieu = c.don_dat_phong
          .filter((d) => !['DA_HUY', 'TU_CHOI'].includes(String(d.trang_thai_don).toUpperCase()))
          .reduce((sum, d) => sum + Number(d.tong_tien || 0), 0);

        return {
          id_nguoidung: Number(c.id_nguoidung),
          ho_ten: c.ho_ten,
          email: c.email,
          sdt: c.sdt,
          trang_thai_tk: c.trang_thai_tk,
          tong_so_don: c.don_dat_phong.length,
          tong_chi_tieu: tongChiTieu,
          so_danh_gia: c._count.danh_gia,
        };
      }),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/reports/admin/customers/:id/history (Admin)
 */
const getCustomerHistoryAdmin = async (req, res, next) => {
  try {
    const customerId = BigInt(req.params.id);

    const user = await prisma.nguoi_dung.findUnique({
      where: { id_nguoidung: customerId },
      include: { vai_tro: true },
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách hàng.' });
    }

    const [bookings, payments, reviews] = await Promise.all([
      prisma.don_dat_phong.findMany({
        where: { id_nguoidung: customerId },
        include: {
          khach_san: { select: { ten_khachsan: true } },
          khuyen_mai: { select: { ma_voucher: true } },
        },
        orderBy: { id_dondat: 'desc' },
      }),
      prisma.thanh_toan.findMany({
        where: { don_dat_phong: { id_nguoidung: customerId } },
        include: {
          don_dat_phong: { include: { khach_san: { select: { ten_khachsan: true } } } },
          hoa_don: true,
        },
        orderBy: { id_thanhtoan: 'desc' },
      }),
      prisma.danh_gia.findMany({
        where: { id_nguoidung: customerId },
        include: { khach_san: { select: { ten_khachsan: true } } },
        orderBy: { id_danhgia: 'desc' },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        khach_hang: {
          id_nguoidung: Number(user.id_nguoidung),
          ho_ten: user.ho_ten,
          email: user.email,
          sdt: user.sdt,
          trang_thai_tk: user.trang_thai_tk,
          ten_vaitro: user.vai_tro.ten_vaitro,
        },
        lich_su_dat_phong: bookings.map((b) => ({
          id_dondat: Number(b.id_dondat),
          id_khachsan: Number(b.id_khachsan),
          ngay_nhan_phong: b.ngay_nhan_phong,
          ngay_tra_phong: b.ngay_tra_phong,
          tong_tien: Number(b.tong_tien),
          phi_hoa_hong: Number(b.phi_hoa_hong),
          trang_thai_don: b.trang_thai_don,
          ten_khachsan: b.khach_san.ten_khachsan,
          ma_voucher: b.khuyen_mai?.ma_voucher || null,
        })),
        lich_su_thanh_toan: payments.map((p) => ({
          id_thanhtoan: Number(p.id_thanhtoan),
          id_dondat: Number(p.id_dondat),
          phuong_thuc: p.phuong_thuc,
          so_tien: Number(p.so_tien),
          ma_giao_dich: p.ma_giao_dich,
          trang_thai_tt: p.trang_thai_tt,
          ten_khachsan: p.don_dat_phong.khach_san.ten_khachsan,
          id_hoadon: p.hoa_don ? Number(p.hoa_don.id_hoadon) : null,
          ten_cong_ty: p.hoa_don?.ten_cong_ty || null,
          ma_so_thue: p.hoa_don?.ma_so_thue || null,
        })),
        lich_su_danh_gia: reviews.map((rv) => ({
          id_danhgia: Number(rv.id_danhgia),
          id_khachsan: Number(rv.id_khachsan),
          so_sao: rv.so_sao,
          noi_dung: rv.noi_dung,
          phan_hoi_ncc: rv.phan_hoi_ncc,
          trang_thai_duyet: rv.trang_thai_duyet,
          ten_khachsan: rv.khach_san.ten_khachsan,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/reports/admin/users/:id/status
 */
const updateUserStatusAdmin = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const nextStatus = String(req.body.trang_thai_tk || '').trim().toUpperCase();
    if (!['HOAT_DONG', 'BI_KHOA'].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'trang_thai_tk chỉ chấp nhận HOAT_DONG hoặc BI_KHOA.',
      });
    }

    if (userId === Number(req.user.id_nguoidung)) {
      return res.status(400).json({
        success: false,
        message: 'Không thể tự khóa tài khoản quản trị đang đăng nhập.',
      });
    }

    const existing = await prisma.nguoi_dung.findUnique({
      where: { id_nguoidung: BigInt(userId) },
      select: { id_nguoidung: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
    }

    const updated = await prisma.nguoi_dung.update({
      where: { id_nguoidung: BigInt(userId) },
      data: { trang_thai_tk: nextStatus },
      select: { id_nguoidung: true, ho_ten: true, email: true, trang_thai_tk: true },
    });

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái tài khoản thành ${nextStatus}.`,
      data: { ...updated, id_nguoidung: Number(updated.id_nguoidung) },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAdminOverview,
  getAdminRevenue,
  getVendorOverview,
  getVendorRevenue,
  listCustomersAdmin,
  getCustomerHistoryAdmin,
  updateUserStatusAdmin,
};

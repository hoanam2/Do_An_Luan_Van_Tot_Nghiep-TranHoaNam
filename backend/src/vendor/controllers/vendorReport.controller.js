const { prisma } = require('../../shared/config/prisma');
const { ROLES } = require('../../shared/constants');
const { fillTwelveMonths } = require('../../shared/utils/helpers');

/**
 * GET /api/reports/vendor/overview (Vendor)
 * Báo cáo tổng quan, hiệu suất phòng và đối soát bù trừ Online / Tiền mặt cho Nhà cung cấp.
 */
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
        select: {
          trang_thai_don: true,
          tong_tien: true,
          phi_hoa_hong: true,
          thanh_toan: {
            select: { phuong_thuc: true, trang_thai_tt: true },
            orderBy: { id_thanhtoan: 'desc' },
            take: 1,
          },
        },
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
      doanh_thu_online: 0,
      hoa_hong_online: 0,
      doanh_thu_tien_mat: 0,
      hoa_hong_tien_mat: 0,
    };
    for (const b of bookings) {
      const st = String(b.trang_thai_don || '').toUpperCase();
      if (st === 'CHO_XAC_NHAN') bookingStats.cho_xac_nhan += 1;
      else if (st === 'DA_XAC_NHAN') bookingStats.da_xac_nhan += 1;
      else if (st === 'DA_CHECKIN') bookingStats.da_checkin += 1;
      else if (st === 'HOAN_THANH') bookingStats.hoan_thanh += 1;

      if (st !== 'DA_HUY' && st !== 'TU_CHOI') {
        const total = Number(b.tong_tien || 0);
        const comm = Number(b.phi_hoa_hong || 0);
        bookingStats.tong_doanh_thu += total;
        bookingStats.tong_hoa_hong += comm;

        const latestMethod = String(b.thanh_toan?.[0]?.phuong_thuc || '').toUpperCase();
        if (latestMethod === 'TIEN_MAT') {
          bookingStats.doanh_thu_tien_mat += total;
          bookingStats.hoa_hong_tien_mat += comm;
        } else {
          bookingStats.doanh_thu_online += total;
          bookingStats.hoa_hong_online += comm;
        }
      }
    }
    const thucNhanOnline = Math.max(0, bookingStats.doanh_thu_online - bookingStats.hoa_hong_online);
    const soDuQuyetToan = thucNhanOnline - bookingStats.hoa_hong_tien_mat;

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
          thuc_nhan_online: thucNhanOnline,
          so_du_quyet_toan: soDuQuyetToan,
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

/**
 * GET /api/reports/vendor/revenue (Vendor)
 * Biểu đồ doanh thu 12 tháng & doanh thu theo khách sạn của Nhà cung cấp.
 */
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

module.exports = {
  getVendorOverview,
  getVendorRevenue,
};

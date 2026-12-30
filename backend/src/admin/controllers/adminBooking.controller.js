const { prisma } = require('../../shared/config/prisma');
const { getOverdueCheckoutInfo } = require('../../shared/utils/dateTime.util');
const { summarizeBookingPayments } = require('../../user/controllers/booking.controller');

/**
 * GET /api/bookings/admin/all (Admin)
 * Quản trị viên giám sát toàn bộ đơn đặt phòng, phí hoa hồng và thực nhận của các NCC.
 */
const listAdminBookings = async (req, res, next) => {
  try {
    const { trang_thai_don, id_khachsan, id_ncc } = req.query;

    const where = {};

    if (trang_thai_don) {
      where.trang_thai_don = { equals: String(trang_thai_don).trim(), mode: 'insensitive' };
    }

    if (id_khachsan) {
      where.id_khachsan = BigInt(id_khachsan);
    }
    
    if (id_ncc) {
      where.khach_san = { id_ncc: BigInt(id_ncc) };
    }

    const [bookings, agg] = await Promise.all([
      prisma.don_dat_phong.findMany({
        where,
        include: {
          khach_san: {
            include: {
              ho_so_ncc: {
                select: { id_ncc: true, ten_doanh_nghiep: true, ty_le_chiet_khau: true },
              },
            },
          },
          nguoi_dung: { select: { ho_ten: true, email: true, sdt: true } },
          khuyen_mai: { select: { ma_voucher: true } },
          _count: { select: { chi_tiet_dat_phong: true } },
          thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
        },
        orderBy: { id_dondat: 'desc' },
      }),
      prisma.don_dat_phong.aggregate({
        where: { ...where, trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] } },
        _sum: { tong_tien: true, phi_hoa_hong: true },
      }),
    ]);

    const tongDoanhThu = Number(agg._sum.tong_tien || 0);
    const tongHoaHong = Number(agg._sum.phi_hoa_hong || 0);

    return res.status(200).json({
      success: true,
      summary: {
        tong_so_don: bookings.length,
        tong_doanh_thu: tongDoanhThu,
        tong_hoa_hong: tongHoaHong,
        tong_thuc_nhan_ncc: Math.max(0, tongDoanhThu - tongHoaHong),
      },
      data: bookings.map((b) => {
        const tongTien = Number(b.tong_tien);
        const phiHoaHong = Number(b.phi_hoa_hong);
        return {
          id_dondat: Number(b.id_dondat),
          id_nguoidung: Number(b.id_nguoidung),
          id_khachsan: Number(b.id_khachsan),
          id_ncc: Number(b.khach_san.ho_so_ncc.id_ncc),
          id_khuyenmai: b.id_khuyenmai ? Number(b.id_khuyenmai) : null,
          ma_voucher: b.khuyen_mai?.ma_voucher || null,
          ngay_nhan_phong: b.ngay_nhan_phong,
          ngay_tra_phong: b.ngay_tra_phong,
          loai_dat_phong: b.loai_dat_phong || 'THEO_DEM',
          gio_nhan_phong: b.gio_nhan_phong || null,
          gio_tra_phong: b.gio_tra_phong || null,
          so_gio: b.so_gio ?? null,
          so_phong: b._count.chi_tiet_dat_phong,
          tong_tien: tongTien,
          phi_hoa_hong: phiHoaHong,
          thuc_nhan_ncc: Math.max(0, tongTien - phiHoaHong),
          ty_le_chiet_khau: Number(b.khach_san.ho_so_ncc.ty_le_chiet_khau || 0),
          trang_thai_don: b.trang_thai_don,
          ten_khachsan: b.khach_san.ten_khachsan,
          ten_doanh_nghiep: b.khach_san.ho_so_ncc.ten_doanh_nghiep,
          khach_ho_ten: b.nguoi_dung.ho_ten,
          khach_email: b.nguoi_dung.email,
          khach_sdt: b.nguoi_dung.sdt,
          ...summarizeBookingPayments(b.thanh_toan, b.trang_thai_don),
          ...getOverdueCheckoutInfo(b),
        };
      }),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listAdminBookings,
};

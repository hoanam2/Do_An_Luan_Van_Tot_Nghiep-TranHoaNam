const { prisma } = require('../../shared/config/prisma');

/**
 * GET /api/payments/admin/all (Admin)
 * Quản trị viên theo dõi toàn bộ giao dịch thanh toán & cờ cần hoàn tiền trên sàn.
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
  listAllPaymentsAdmin,
};

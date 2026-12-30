const { prisma } = require('../../shared/config/prisma');
const { formatStatusLabel } = require('../../shared/constants');
const { validateHotelApprovalStatus } = require('../../vendor/validators/hotel.validator.js');

/**
 * GET /api/hotels/admin/all (Admin)
 */
const listHotelsAdmin = async (req, res, next) => {
  try {
    const { trang_thai_duyet, keyword } = req.query;
    const where = {};

    if (trang_thai_duyet) {
      where.trang_thai_duyet = { equals: String(trang_thai_duyet).trim(), mode: 'insensitive' };
    }
    if (keyword) {
      const kw = String(keyword).trim();
      where.OR = [
        { ten_khachsan: { contains: kw, mode: 'insensitive' } },
        { ho_so_ncc: { ten_doanh_nghiep: { contains: kw, mode: 'insensitive' } } },
        { dia_diem: { tinh_thanh: { contains: kw, mode: 'insensitive' } } },
      ];
    }

    const rows = await prisma.khach_san.findMany({
      where,
      include: {
        dia_diem: true,
        ho_so_ncc: { include: { nguoi_dung: { select: { email: true } } } },
      },
      orderBy: { id_khachsan: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: rows.map((h) => ({
        id_khachsan: Number(h.id_khachsan),
        id_ncc: Number(h.id_ncc),
        id_diadiem: Number(h.id_diadiem),
        ten_khachsan: h.ten_khachsan,
        dia_chi: h.dia_chi,
        mo_ta: h.mo_ta,
        hang_sao: h.hang_sao,
        loai_hinh: h.loai_hinh || 'KHACH_SAN',
        cho_phep_dat_theo_gio: Boolean(h.cho_phep_dat_theo_gio),
        trang_thai_duyet: h.trang_thai_duyet,
        tinh_thanh: h.dia_diem.tinh_thanh,
        quan_huyen: h.dia_diem.quan_huyen,
        ten_doanh_nghiep: h.ho_so_ncc.ten_doanh_nghiep,
        vendor_email: h.ho_so_ncc.nguoi_dung.email,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/hotels/:id/approval (Admin)
 */
const approveHotelAdmin = async (req, res, next) => {
  try {
    const hotelId = BigInt(req.params.id);
    const status = String(req.body.trang_thai_duyet || '').trim().toUpperCase();

    const statusCheck = validateHotelApprovalStatus(status);
    if (!statusCheck.valid) {
      return res.status(400).json({
        success: false,
        message: statusCheck.message,
      });
    }

    const existing = await prisma.khach_san.findUnique({
      where: { id_khachsan: hotelId },
      select: { id_khachsan: true },
    });
    
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn.' });
    }

    const updated = await prisma.khach_san.update({
      where: { id_khachsan: hotelId },
      data: { trang_thai_duyet: status },
    });

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái khách sạn thành "${formatStatusLabel(status)}".`,
      data: {
        ...updated,
        id_khachsan: Number(updated.id_khachsan),
        id_ncc: Number(updated.id_ncc),
        id_diadiem: Number(updated.id_diadiem),
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listHotelsAdmin,
  approveHotelAdmin,
};

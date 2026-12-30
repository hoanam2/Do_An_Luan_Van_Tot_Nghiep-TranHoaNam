const { prisma } = require('../../shared/config/prisma');
const { ALLOWED_REVIEW_STATUSES, formatStatusLabel } = require('../../shared/constants');
const { analyzeReviewViolation } = require('../../shared/utils/reviewModeration.util');

/**
 * PATCH /api/reviews/:id/moderation (Admin)
 */
const moderateReviewAdmin = async (req, res, next) => {
  try {
    const reviewId = BigInt(req.params.id);
    const status = String(req.body.trang_thai_duyet || '').trim().toUpperCase();

    if (!ALLOWED_REVIEW_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái kiểm duyệt đánh giá không hợp lệ.',
      });
    }

    const existing = await prisma.danh_gia.findUnique({
      where: { id_danhgia: reviewId },
      select: { id_danhgia: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
    }

    const updated = await prisma.danh_gia.update({
      where: { id_danhgia: reviewId },
      data: { trang_thai_duyet: status },
    });

    return res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái kiểm duyệt đánh giá thành "${formatStatusLabel(status)}".`,
      data: {
        ...updated,
        id_danhgia: Number(updated.id_danhgia),
        id_nguoidung: Number(updated.id_nguoidung),
        id_khachsan: Number(updated.id_khachsan),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/reviews/admin/all (Admin)
 * Lấy danh sách toàn bộ đánh giá trên sàn để Admin kiểm duyệt.
 */
const listAllReviewsAdmin = async (req, res, next) => {
  try {
    const { trang_thai_duyet, so_sao } = req.query;
    const where = {};
    if (trang_thai_duyet) {
      where.trang_thai_duyet = { equals: String(trang_thai_duyet).trim(), mode: 'insensitive' };
    }
    if (so_sao) {
      where.so_sao = Number(so_sao);
    }

    const rows = await prisma.danh_gia.findMany({
      where,
      include: {
        nguoi_dung: { select: { id_nguoidung: true, ho_ten: true, email: true } },
        khach_san: {
          select: {
            id_khachsan: true,
            ten_khachsan: true,
            ho_so_ncc: { select: { ten_doanh_nghiep: true } },
          },
        },
      },
      orderBy: { id_danhgia: 'desc' },
      take: 200,
    });

    return res.status(200).json({
      success: true,
      data: rows.map((r) => {
        const analysis = analyzeReviewViolation(r.noi_dung);
        return {
          id_danhgia: Number(r.id_danhgia),
          id_nguoidung: Number(r.id_nguoidung),
          id_khachsan: Number(r.id_khachsan),
          so_sao: r.so_sao,
          noi_dung: r.noi_dung,
          phan_hoi_ncc: r.phan_hoi_ncc,
          trang_thai_duyet: r.trang_thai_duyet,
          vi_pham_tu_dong: analysis.isViolation,
          ly_do_vi_pham: analysis.reasons,
          khach_ho_ten: r.nguoi_dung?.ho_ten || 'Khách hàng',
          khach_email: r.nguoi_dung?.email || '',
          ten_khachsan: r.khach_san?.ten_khachsan || '',
          ten_doanh_nghiep: r.khach_san?.ho_so_ncc?.ten_doanh_nghiep || '',
        };
      }),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listAllReviewsAdmin,
  moderateReviewAdmin,
};

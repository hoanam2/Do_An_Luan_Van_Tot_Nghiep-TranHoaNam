const { prisma } = require('../../shared/config/prisma');
const { ROLES } = require('../../shared/constants');
const { analyzeReviewViolation } = require('../../shared/utils/reviewModeration.util');

/**
 * GET /api/reviews/hotel/:hotelId
 */
const listReviewsByHotel = async (req, res, next) => {
  try {
    const hotelId = BigInt(req.params.hotelId);
    const { page = 1, limit = 10, so_sao } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const baseWhere = {
      id_khachsan: hotelId,
      trang_thai_duyet: { equals: 'HIEN_THI', mode: 'insensitive' },
    };
    const listWhere = so_sao ? { ...baseWhere, so_sao: Number(so_sao) } : baseWhere;

    const [groupedStars, total, rows] = await Promise.all([
      prisma.danh_gia.groupBy({
        by: ['so_sao'],
        where: baseWhere,
        _count: { so_sao: true },
      }),
      prisma.danh_gia.count({ where: listWhere }),
      prisma.danh_gia.findMany({
        where: listWhere,
        include: { nguoi_dung: { select: { ho_ten: true, avatar: true } } },
        orderBy: { id_danhgia: 'desc' },
        take: limitNum,
        skip,
      }),
    ]);

    const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let totalAll = 0;
    let sumStars = 0;
    for (const g of groupedStars) {
      const cnt = g._count.so_sao;
      if (dist[g.so_sao] !== undefined) dist[g.so_sao] = cnt;
      totalAll += cnt;
      sumStars += g.so_sao * cnt;
    }
    const avg = totalAll > 0 ? Math.round((sumStars / totalAll) * 100) / 100 : 0;

    return res.status(200).json({
      success: true,
      stats: {
        diem_trung_binh: avg,
        tong_danh_gia: totalAll,
        phan_bo_sao: dist,
      },
      data: rows.map((r) => ({
        id_danhgia: Number(r.id_danhgia),
        id_nguoidung: Number(r.id_nguoidung),
        id_khachsan: Number(r.id_khachsan),
        so_sao: r.so_sao,
        noi_dung: r.noi_dung,
        phan_hoi_ncc: r.phan_hoi_ncc,
        trang_thai_duyet: r.trang_thai_duyet,
        ho_ten: r.nguoi_dung.ho_ten,
        avatar: r.nguoi_dung.avatar,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/reviews
 * Chỉ cho phép đánh giá khi đơn đã HOAN_THANH hoặc đã hết thời gian đặt phòng (ngay_tra_phong <= hôm nay).
 */
const createReview = async (req, res, next) => {
  try {
    const hotelId = Number(req.body.id_khachsan);
    const stars = Number(req.body.so_sao);
    const content = req.body.noi_dung !== undefined ? String(req.body.noi_dung).trim() : null;

    if (!Number.isInteger(hotelId) || hotelId <= 0) {
      return res.status(400).json({ success: false, message: 'Thông tin khách sạn không hợp lệ.' });
    }
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return res.status(400).json({ success: false, message: 'Số sao đánh giá phải là số nguyên từ 1 đến 5.' });
    }

    const userId = BigInt(req.user.id_nguoidung);
    const hotelBigId = BigInt(hotelId);

    if (req.user.vai_tro !== ROLES.ADMIN) {
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);

      const eligibleBooking = await prisma.don_dat_phong.findFirst({
        where: {
          id_nguoidung: userId,
          id_khachsan: hotelBigId,
          OR: [
            { trang_thai_don: { equals: 'HOAN_THANH', mode: 'insensitive' } },
            {
              trang_thai_don: { in: ['DA_XAC_NHAN', 'DA_CHECKIN'] },
              ngay_tra_phong: { lte: todayEnd },
            },
          ],
        },
        select: { id_dondat: true },
      });

      if (!eligibleBooking) {
        return res.status(403).json({
          success: false,
          message:
            'Bạn chỉ có thể đánh giá sau khi đã hoàn thành lưu trú hoặc đã hết thời gian đặt phòng tại khách sạn này.',
        });
      }
    }

    const dup = await prisma.danh_gia.findFirst({
      where: { id_nguoidung: userId, id_khachsan: hotelBigId },
      select: { id_danhgia: true },
    });
    if (dup) {
      return res.status(409).json({
        success: false,
        message: 'Bạn đã đánh giá khách sạn này rồi. Bạn có thể chỉnh sửa đánh giá hiện có.',
      });
    }

    const violationCheck = analyzeReviewViolation(content);
    const initialStatus = violationCheck.isViolation ? 'CHO_DUYET' : 'HIEN_THI';

    const created = await prisma.danh_gia.create({
      data: {
        id_nguoidung: userId,
        id_khachsan: hotelBigId,
        so_sao: stars,
        noi_dung: content,
        trang_thai_duyet: initialStatus,
      },
    });

    return res.status(201).json({
      success: true,
      flagged: violationCheck.isViolation,
      violation_reasons: violationCheck.reasons,
      message: violationCheck.isViolation
        ? `Đánh giá đã được ghi nhận nhưng hệ thống phát hiện dấu hiệu vi phạm (${violationCheck.reasons.join('; ')}), nên đang ở trạng thái Chờ duyệt để Quản trị viên kiểm tra.`
        : 'Gửi đánh giá thành công.',
      data: {
        ...created,
        id_danhgia: Number(created.id_danhgia),
        id_nguoidung: Number(created.id_nguoidung),
        id_khachsan: Number(created.id_khachsan),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/reviews/:id
 */
const updateReview = async (req, res, next) => {
  try {
    const reviewId = BigInt(req.params.id);
    const review = await prisma.danh_gia.findUnique({ where: { id_danhgia: reviewId } });
    if (!review) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
    }

    if (
      req.user.vai_tro !== ROLES.ADMIN &&
      Number(review.id_nguoidung) !== Number(req.user.id_nguoidung)
    ) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa đánh giá này.' });
    }

    const nextStars = req.body.so_sao !== undefined ? Number(req.body.so_sao) : review.so_sao;
    if (!Number.isInteger(nextStars) || nextStars < 1 || nextStars > 5) {
      return res.status(400).json({ success: false, message: 'Số sao đánh giá phải là số nguyên từ 1 đến 5.' });
    }

    const nextContent =
      req.body.noi_dung !== undefined ? String(req.body.noi_dung).trim() : review.noi_dung;
    const violationCheck = analyzeReviewViolation(nextContent);
    const nextModStatus = violationCheck.isViolation ? 'CHO_DUYET' : review.trang_thai_duyet;

    const updated = await prisma.danh_gia.update({
      where: { id_danhgia: reviewId },
      data: {
        so_sao: nextStars,
        noi_dung: nextContent,
        trang_thai_duyet: nextModStatus,
      },
    });

    return res.status(200).json({
      success: true,
      flagged: violationCheck.isViolation,
      violation_reasons: violationCheck.reasons,
      message: violationCheck.isViolation
        ? `Đánh giá đã cập nhật nhưng bị tạm chuyển sang Chờ duyệt do phát hiện dấu hiệu vi phạm (${violationCheck.reasons.join('; ')}).`
        : 'Cập nhật đánh giá thành công.',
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
 * DELETE /api/reviews/:id
 */
const deleteReview = async (req, res, next) => {
  try {
    const reviewId = BigInt(req.params.id);
    const existing = await prisma.danh_gia.findUnique({
      where: { id_danhgia: reviewId },
      select: { id_danhgia: true, id_nguoidung: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
    }

    if (
      req.user.vai_tro !== ROLES.ADMIN &&
      Number(existing.id_nguoidung) !== Number(req.user.id_nguoidung)
    ) {
      return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa đánh giá này.' });
    }

    await prisma.danh_gia.delete({ where: { id_danhgia: reviewId } });
    return res.status(200).json({ success: true, message: 'Xóa đánh giá thành công.' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listReviewsByHotel,
  createReview,
  updateReview,
  deleteReview,
};

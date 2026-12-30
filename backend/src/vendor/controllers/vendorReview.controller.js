const { prisma } = require('../../shared/config/prisma');
const { ROLES } = require('../../shared/constants');

/**
 * PATCH /api/reviews/:id/reply (Vendor chủ khách sạn)
 */
const replyReview = async (req, res, next) => {
  try {
    const reviewId = BigInt(req.params.id);
    const replyText = String(req.body.phan_hoi_ncc || '').trim();

    if (!replyText) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung phản hồi đánh giá.',
      });
    }

    const review = await prisma.danh_gia.findUnique({
      where: { id_danhgia: reviewId },
      include: { khach_san: { include: { ho_so_ncc: true } } },
    });

    if (!review) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đánh giá.' });
    }

    if (
      req.user.vai_tro !== ROLES.ADMIN &&
      Number(review.khach_san.ho_so_ncc.id_nguoidung) !== Number(req.user.id_nguoidung)
    ) {
      return res.status(403).json({
        success: false,
        message: 'Chỉ nhà cung cấp sở hữu khách sạn này mới được phản hồi đánh giá.',
      });
    }

    const updated = await prisma.danh_gia.update({
      where: { id_danhgia: reviewId },
      data: { phan_hoi_ncc: replyText },
    });

    return res.status(200).json({
      success: true,
      message: 'Phản hồi đánh giá thành công.',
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

module.exports = {
  replyReview,
};

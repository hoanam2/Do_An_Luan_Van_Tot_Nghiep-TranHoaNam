const { prisma } = require('../../shared/config/prisma');
const { ROLES } = require('../../shared/constants');

let eventsSeeded = false;

const ensureSampleEvents = async () => {
  if (eventsSeeded) return;
  const count = await prisma.su_kien_dac_quyen.count();
  if (count === 0) {
    const now = Date.now();
    await prisma.su_kien_dac_quyen.createMany({
      data: [
        {
          tieu_de: 'Đêm Hội Thành Viên StayWithUs',
          mo_ta:
            'Ưu đãi độc quyền tặng mã giảm giá và miễn phí nhận phòng sớm cho khách hàng đăng nhập tài khoản StayWithUs.',
          doi_tuong: 'THANH_VIEN',
          dac_quyen: 'Giảm 10% tổng đơn + Ưu tiên nhận phòng sớm 2 giờ',
          ma_voucher_kem: 'WELCOME10',
          ngay_batdau: new Date(now - 24 * 60 * 60 * 1000),
          ngay_ketthuc: new Date(now + 180 * 24 * 60 * 60 * 1000),
          trang_thai: 'DANG_DIEN_RA',
        },
        {
          tieu_de: 'Tuần Lễ Nghỉ Dưỡng Biển Hè VIP',
          mo_ta:
            'Sự kiện đặc quyền áp dụng cho các khu nghỉ dưỡng biển 4-5 sao tại Đà Nẵng, Phú Quốc và Nha Trang.',
          doi_tuong: 'THANH_VIEN',
          dac_quyen: 'Giảm trực tiếp 200.000đ + Miễn phí nâng hạng phòng nếu còn trống',
          ma_voucher_kem: 'GIAM200K',
          ngay_batdau: new Date(now - 24 * 60 * 60 * 1000),
          ngay_ketthuc: new Date(now + 120 * 24 * 60 * 60 * 1000),
          trang_thai: 'DANG_DIEN_RA',
        },
      ],
    });
  }
  eventsSeeded = true;
};

const formatEvent = (row) => ({
  id_sukien: Number(row.id_sukien),
  tieu_de: row.tieu_de,
  mo_ta: row.mo_ta,
  doi_tuong: row.doi_tuong,
  dac_quyen: row.dac_quyen,
  ma_voucher_kem: row.ma_voucher_kem || null,
  ngay_batdau: row.ngay_batdau,
  ngay_ketthuc: row.ngay_ketthuc,
  trang_thai: row.trang_thai,
  ngay_tao: row.ngay_tao,
});

/**
 * GET /api/events
 */
const listEvents = async (req, res, next) => {
  try {
    await ensureSampleEvents();
    const showAll =
      String(req.query.all).toLowerCase() === 'true' && req.user?.vai_tro === ROLES.ADMIN;
    const now = new Date();

    const rows = await prisma.su_kien_dac_quyen.findMany({
      where: showAll
        ? {}
        : {
            trang_thai: { equals: 'DANG_DIEN_RA', mode: 'insensitive' },
            ngay_batdau: { lte: now },
            ngay_ketthuc: { gte: now },
          },
      orderBy: { id_sukien: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: rows.map(formatEvent),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/events (Admin)
 */
const createEvent = async (req, res, next) => {
  try {
    await ensureSampleEvents();
    const {
      tieu_de,
      mo_ta,
      doi_tuong = 'TAT_CA',
      dac_quyen,
      ma_voucher_kem = null,
      ngay_batdau,
      ngay_ketthuc,
      trang_thai = 'DANG_DIEN_RA',
    } = req.body;

    if (
      !String(tieu_de || '').trim() ||
      !String(mo_ta || '').trim() ||
      !String(dac_quyen || '').trim() ||
      !ngay_batdau ||
      !ngay_ketthuc
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Vui lòng nhập đầy đủ thông tin sự kiện: Tiêu đề, Mô tả, Đặc quyền, Ngày bắt đầu và Ngày kết thúc.',
      });
    }

    const startDate = new Date(ngay_batdau);
    const endDate = new Date(ngay_ketthuc);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      return res.status(400).json({
        success: false,
        message: 'Thời gian sự kiện không hợp lệ (Ngày kết thúc phải lớn hơn Ngày bắt đầu).',
      });
    }

    const created = await prisma.su_kien_dac_quyen.create({
      data: {
        tieu_de: String(tieu_de).trim(),
        mo_ta: String(mo_ta).trim(),
        doi_tuong: String(doi_tuong).trim().toUpperCase(),
        dac_quyen: String(dac_quyen).trim(),
        ma_voucher_kem: ma_voucher_kem ? String(ma_voucher_kem).trim().toUpperCase() : null,
        ngay_batdau: startDate,
        ngay_ketthuc: endDate,
        trang_thai: String(trang_thai).trim().toUpperCase(),
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo sự kiện đặc quyền cho khách hàng thành công.',
      data: formatEvent(created),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/events/:id (Admin)
 */
const updateEvent = async (req, res, next) => {
  try {
    await ensureSampleEvents();
    const eventId = BigInt(req.params.id);
    const cur = await prisma.su_kien_dac_quyen.findUnique({ where: { id_sukien: eventId } });
    if (!cur) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sự kiện.' });
    }

    const nextStart =
      req.body.ngay_batdau !== undefined ? new Date(req.body.ngay_batdau) : new Date(cur.ngay_batdau);
    const nextEnd =
      req.body.ngay_ketthuc !== undefined ? new Date(req.body.ngay_ketthuc) : new Date(cur.ngay_ketthuc);

    if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime()) || nextEnd <= nextStart) {
      return res.status(400).json({
        success: false,
        message: 'Ngày kết thúc phải lớn hơn ngày bắt đầu.',
      });
    }

    const updated = await prisma.su_kien_dac_quyen.update({
      where: { id_sukien: eventId },
      data: {
        tieu_de: req.body.tieu_de !== undefined ? String(req.body.tieu_de).trim() : cur.tieu_de,
        mo_ta: req.body.mo_ta !== undefined ? String(req.body.mo_ta).trim() : cur.mo_ta,
        doi_tuong:
          req.body.doi_tuong !== undefined ? String(req.body.doi_tuong).trim().toUpperCase() : cur.doi_tuong,
        dac_quyen: req.body.dac_quyen !== undefined ? String(req.body.dac_quyen).trim() : cur.dac_quyen,
        ma_voucher_kem:
          req.body.ma_voucher_kem !== undefined
            ? req.body.ma_voucher_kem
              ? String(req.body.ma_voucher_kem).trim().toUpperCase()
              : null
            : cur.ma_voucher_kem,
        ngay_batdau: nextStart,
        ngay_ketthuc: nextEnd,
        trang_thai:
          req.body.trang_thai !== undefined
            ? String(req.body.trang_thai).trim().toUpperCase()
            : cur.trang_thai,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật sự kiện đặc quyền thành công.',
      data: formatEvent(updated),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/events/:id (Admin)
 */
const deleteEvent = async (req, res, next) => {
  try {
    await ensureSampleEvents();
    const eventId = BigInt(req.params.id);
    const existing = await prisma.su_kien_dac_quyen.findUnique({
      where: { id_sukien: eventId },
      select: { id_sukien: true },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sự kiện.' });
    }

    await prisma.su_kien_dac_quyen.delete({ where: { id_sukien: eventId } });
    return res.status(200).json({
      success: true,
      message: 'Xóa sự kiện đặc quyền thành công.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listEvents,
  createEvent,
  updateEvent,
  deleteEvent,
};

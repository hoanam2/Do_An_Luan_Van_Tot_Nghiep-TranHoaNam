const { prisma } = require('../config/prisma');
const { ROLES, ALLOWED_HOTEL_STATUSES, PROPERTY_TYPES } = require('../constants');
const {
  parseNumberArray,
  validateDateRange,
  validateHourlySlot,
  isHourlyAllowedForHotel,
  getEffectiveHourlyPrice,
  hasBookingTimeOverlap,
  buildAvailableRoomFilter: buildRoomAvailableWhere,
} = require('../utils/helpers');

/**
 * Kiểm tra quyền sở hữu khách sạn (Admin hoặc đúng Vendor sở hữu id_ncc).
 */
const assertHotelOwnership = async (hotelId, user) => {
  const hotel = await prisma.khach_san.findUnique({
    where: { id_khachsan: BigInt(hotelId) },
    include: { ho_so_ncc: true },
  });

  if (!hotel) {
    const err = new Error('Không tìm thấy khách sạn.');
    err.statusCode = 404;
    throw err;
  }

  if (
    user.vai_tro !== ROLES.ADMIN &&
    Number(hotel.ho_so_ncc.id_nguoidung) !== Number(user.id_nguoidung)
  ) {
    const err = new Error('Bạn không có quyền thao tác trên khách sạn này.');
    err.statusCode = 403;
    throw err;
  }

  return hotel;
};

/**
 * GET /api/hotels
 */
const searchHotels = async (req, res, next) => {
  try {
    const {
      keyword,
      id_diadiem,
      tinh_thanh,
      hang_sao,
      min_price,
      max_price,
      tien_ich,
      so_khach,
      loai_hinh,
      cho_phep_dat_theo_gio,
      ngay_nhan_phong,
      ngay_tra_phong,
      sort_by = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const dateError = validateDateRange(ngay_nhan_phong, ngay_tra_phong, { forbidPast: true });
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

    const andConditions = [{ trang_thai_duyet: 'DA_DUYET' }];

    if (loai_hinh) {
      const normalizedType = String(loai_hinh).trim().toUpperCase();
      if (PROPERTY_TYPES.includes(normalizedType)) {
        andConditions.push({ loai_hinh: normalizedType });
      }
    }

    if (String(cho_phep_dat_theo_gio || '').toLowerCase() === 'true') {
      andConditions.push({ cho_phep_dat_theo_gio: true });
    }

    if (keyword) {
      const kw = String(keyword).trim();
      andConditions.push({
        OR: [
          { ten_khachsan: { contains: kw, mode: 'insensitive' } },
          { dia_chi: { contains: kw, mode: 'insensitive' } },
          { mo_ta: { contains: kw, mode: 'insensitive' } },
          { dia_diem: { tinh_thanh: { contains: kw, mode: 'insensitive' } } },
          { dia_diem: { quan_huyen: { contains: kw, mode: 'insensitive' } } },
        ],
      });
    }

    if (id_diadiem) {
      andConditions.push({ id_diadiem: BigInt(id_diadiem) });
    }

    if (tinh_thanh) {
      andConditions.push({
        dia_diem: { tinh_thanh: { contains: String(tinh_thanh).trim(), mode: 'insensitive' } },
      });
    }

    if (hang_sao) {
      const stars = parseNumberArray(hang_sao);
      if (stars.length > 0) {
        andConditions.push({ hang_sao: { in: stars } });
      }
    }

    if (min_price !== undefined && min_price !== '') {
      andConditions.push({ loai_phong: { some: { gia_moi_dem: { gte: Number(min_price) } } } });
    }
    if (max_price !== undefined && max_price !== '') {
      andConditions.push({ loai_phong: { some: { gia_moi_dem: { lte: Number(max_price) } } } });
    }

    const amenityIds = parseNumberArray(tien_ich);
    for (const amId of amenityIds) {
      andConditions.push({
        khach_san_tien_ich: { some: { id_tienich: BigInt(amId) } },
      });
    }

    const guestCount = Number(so_khach) || 0;
    if (ngay_nhan_phong && ngay_tra_phong) {
      andConditions.push({
        loai_phong: {
          some: {
            ...(guestCount > 0 ? { suc_chua: { gte: guestCount } } : {}),
            phong: { some: buildRoomAvailableWhere(ngay_nhan_phong, ngay_tra_phong) },
          },
        },
      });
    } else if (guestCount > 0) {
      andConditions.push({ loai_phong: { some: { suc_chua: { gte: guestCount } } } });
    }

    const hotels = await prisma.khach_san.findMany({
      where: { AND: andConditions },
      include: {
        dia_diem: true,
        loai_phong: { select: { gia_moi_dem: true, gia_theo_gio: true } },
        danh_gia: {
          where: { trang_thai_duyet: 'HIEN_THI' },
          select: { so_sao: true },
        },
        khach_san_tien_ich: {
          include: { tien_ich: true },
          orderBy: { tien_ich: { ten_tienich: 'asc' } },
        },
      },
    });

    const mapped = hotels.map((h) => {
      const prices = h.loai_phong.map((lp) => Number(lp.gia_moi_dem));
      const minP = prices.length > 0 ? Math.min(...prices) : 0;
      const maxP = prices.length > 0 ? Math.max(...prices) : 0;
      const hourlyAllowed = isHourlyAllowedForHotel(h);
      const hourlyPrices = hourlyAllowed
        ? h.loai_phong.map((lp) => getEffectiveHourlyPrice(lp))
        : [];
      const minHourlyP = hourlyPrices.length > 0 ? Math.min(...hourlyPrices) : null;
      const reviewCount = h.danh_gia.length;
      const avgRating =
        reviewCount > 0
          ? Math.round((h.danh_gia.reduce((s, r) => s + r.so_sao, 0) / reviewCount) * 100) / 100
          : 0;

      return {
        id_khachsan: Number(h.id_khachsan),
        id_ncc: Number(h.id_ncc),
        id_diadiem: Number(h.id_diadiem),
        ten_khachsan: h.ten_khachsan,
        dia_chi: h.dia_chi,
        mo_ta: h.mo_ta,
        hang_sao: h.hang_sao,
        loai_hinh: h.loai_hinh || 'KHACH_SAN',
        cho_phep_dat_theo_gio: hourlyAllowed,
        trang_thai_duyet: h.trang_thai_duyet,
        tinh_thanh: h.dia_diem.tinh_thanh,
        quan_huyen: h.dia_diem.quan_huyen,
        dia_diem_slug: h.dia_diem.slug,
        gia_thap_nhat: minP,
        gia_cao_nhat: maxP,
        gia_theo_gio_thap_nhat: minHourlyP,
        so_loai_phong: h.loai_phong.length,
        diem_danh_gia: avgRating,
        so_luot_danh_gia: reviewCount,
        tien_ich: h.khach_san_tien_ich.map((x) => ({
          id_tienich: Number(x.tien_ich.id_tienich),
          ten_tienich: x.tien_ich.ten_tienich,
          loai_tienich: x.tien_ich.loai_tienich,
          icon: x.tien_ich.icon,
        })),
      };
    });

    // Sắp xếp kết quả
    mapped.sort((a, b) => {
      if (sort_by === 'price_asc') return (a.gia_thap_nhat || Infinity) - (b.gia_thap_nhat || Infinity);
      if (sort_by === 'price_desc') return b.gia_thap_nhat - a.gia_thap_nhat;
      if (sort_by === 'rating_desc')
        return b.diem_danh_gia - a.diem_danh_gia || b.so_luot_danh_gia - a.so_luot_danh_gia;
      if (sort_by === 'stars_desc')
        return (b.hang_sao || 0) - (a.hang_sao || 0) || b.diem_danh_gia - a.diem_danh_gia;
      return b.id_khachsan - a.id_khachsan;
    });

    const total = mapped.length;
    const offset = (pageNum - 1) * limitNum;
    const paged = mapped.slice(offset, offset + limitNum);

    return res.status(200).json({
      success: true,
      data: paged,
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
 * GET /api/hotels/:id
 */
const getHotelDetail = async (req, res, next) => {
  try {
    const hotelId = BigInt(req.params.id);
    const {
      ngay_nhan_phong,
      ngay_tra_phong,
      loai_dat_phong = 'THEO_DEM',
      gio_nhan_phong,
      so_gio,
    } = req.query;

    const bookingMode = String(loai_dat_phong || 'THEO_DEM').trim().toUpperCase();
    let requestedInterval = null;

    if (bookingMode === 'THEO_GIO' && ngay_nhan_phong) {
      const hourlyCheck = validateHourlySlot(ngay_nhan_phong, gio_nhan_phong, so_gio, {
        forbidPast: true,
      });
      if (!hourlyCheck.valid) {
        return res.status(400).json({ success: false, message: hourlyCheck.message });
      }
      requestedInterval = {
        loai_dat_phong: 'THEO_GIO',
        ngay_nhan_phong,
        ngay_tra_phong: ngay_nhan_phong,
        gio_nhan_phong: hourlyCheck.gio_nhan_phong,
        gio_tra_phong: hourlyCheck.gio_tra_phong,
      };
    } else if (ngay_nhan_phong || ngay_tra_phong) {
      const dateError = validateDateRange(ngay_nhan_phong, ngay_tra_phong, { forbidPast: true });
      if (dateError) {
        return res.status(400).json({ success: false, message: dateError });
      }
      requestedInterval = {
        loai_dat_phong: 'THEO_DEM',
        ngay_nhan_phong,
        ngay_tra_phong,
      };
    }

    const hotel = await prisma.khach_san.findUnique({
      where: { id_khachsan: hotelId },
      include: {
        dia_diem: true,
        ho_so_ncc: true,
        danh_gia: {
          where: { trang_thai_duyet: 'HIEN_THI' },
          select: { so_sao: true },
        },
        khach_san_tien_ich: {
          include: { tien_ich: true },
          orderBy: [{ tien_ich: { loai_tienich: 'asc' } }, { tien_ich: { ten_tienich: 'asc' } }],
        },
        loai_phong: {
          include: {
            _count: { select: { phong: true } },
            phong: requestedInterval
              ? {
                  where: { trang_thai_phong: { notIn: ['BAO_TRI', 'TAM_NGUNG'] } },
                  include: {
                    chi_tiet_dat_phong: {
                      where: {
                        don_dat_phong: {
                          trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] },
                          ngay_nhan_phong: { lte: new Date(`${requestedInterval.ngay_tra_phong}T00:00:00.000Z`) },
                          ngay_tra_phong: { gte: new Date(`${requestedInterval.ngay_nhan_phong}T00:00:00.000Z`) },
                        },
                      },
                      include: { don_dat_phong: true },
                    },
                  },
                }
              : {
                  where: { trang_thai_phong: { equals: 'TRONG', mode: 'insensitive' } },
                  select: { id_phong: true },
                },
          },
          orderBy: { gia_moi_dem: 'asc' },
        },
        dich_vu: { orderBy: { id_dichvu: 'asc' } },
      },
    });

    if (!hotel) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách sạn.' });
    }

    const isOwnerOrAdmin =
      req.user &&
      (req.user.vai_tro === ROLES.ADMIN ||
        Number(req.user.id_nguoidung) === Number(hotel.ho_so_ncc.id_nguoidung));

    if (hotel.trang_thai_duyet !== 'DA_DUYET' && !isOwnerOrAdmin) {
      return res.status(404).json({
        success: false,
        message: 'Khách sạn không tồn tại hoặc chưa được phê duyệt hiển thị.',
      });
    }

    const reviewCount = hotel.danh_gia.length;
    const avgRating =
      reviewCount > 0
        ? Math.round((hotel.danh_gia.reduce((s, r) => s + r.so_sao, 0) / reviewCount) * 100) / 100
        : 0;

    return res.status(200).json({
      success: true,
      data: {
        id_khachsan: Number(hotel.id_khachsan),
        id_ncc: Number(hotel.id_ncc),
        ten_doanh_nghiep: hotel.ho_so_ncc.ten_doanh_nghiep,
        id_diadiem: Number(hotel.id_diadiem),
        tinh_thanh: hotel.dia_diem.tinh_thanh,
        quan_huyen: hotel.dia_diem.quan_huyen,
        dia_diem_slug: hotel.dia_diem.slug,
        ten_khachsan: hotel.ten_khachsan,
        dia_chi: hotel.dia_chi,
        mo_ta: hotel.mo_ta,
        hang_sao: hotel.hang_sao,
        loai_hinh: hotel.loai_hinh || 'KHACH_SAN',
        cho_phep_dat_theo_gio: isHourlyAllowedForHotel(hotel),
        trang_thai_duyet: hotel.trang_thai_duyet,
        diem_danh_gia: avgRating,
        so_luot_danh_gia: reviewCount,
        tien_ich: hotel.khach_san_tien_ich.map((x) => ({
          id_tienich: Number(x.tien_ich.id_tienich),
          ten_tienich: x.tien_ich.ten_tienich,
          loai_tienich: x.tien_ich.loai_tienich,
          icon: x.tien_ich.icon,
        })),
        loai_phong: hotel.loai_phong.map((lp) => {
          const availCount = requestedInterval
            ? lp.phong.filter(
                (p) =>
                  !(p.chi_tiet_dat_phong || []).some((ct) =>
                    hasBookingTimeOverlap(ct.don_dat_phong, requestedInterval)
                  )
              ).length
            : lp.phong.length;

          return {
            id_loaiphong: Number(lp.id_loaiphong),
            id_khachsan: Number(lp.id_khachsan),
            ten_loaiphong: lp.ten_loaiphong,
            suc_chua: lp.suc_chua,
            gia_moi_dem: Number(lp.gia_moi_dem),
            gia_theo_gio: lp.gia_theo_gio !== null ? Number(lp.gia_theo_gio) : null,
            gia_theo_gio_hieu_luc: getEffectiveHourlyPrice(lp),
            dien_tich: lp.dien_tich,
            mo_ta_lp: lp.mo_ta_lp,
            tong_so_phong: lp._count.phong,
            so_phong_trong: availCount,
          };
        }),
        dich_vu: hotel.dich_vu.map((dv) => ({
          id_dichvu: Number(dv.id_dichvu),
          id_khachsan: Number(dv.id_khachsan),
          ten_dichvu: dv.ten_dichvu,
          gia_dichvu: Number(dv.gia_dichvu),
          don_vi_tinh: dv.don_vi_tinh,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/hotels/vendor/my-hotels (Vendor)
 */
const listMyHotels = async (req, res, next) => {
  try {
    if (!req.user.ho_so_ncc) {
      return res.status(404).json({
        success: false,
        message: 'Tài khoản chưa có hồ sơ nhà cung cấp.',
      });
    }

    const rows = await prisma.khach_san.findMany({
      where: { id_ncc: BigInt(req.user.ho_so_ncc.id_ncc) },
      include: {
        dia_diem: true,
        loai_phong: { include: { _count: { select: { phong: true } } } },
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
        cho_phep_dat_theo_gio: isHourlyAllowedForHotel(h),
        trang_thai_duyet: h.trang_thai_duyet,
        tinh_thanh: h.dia_diem.tinh_thanh,
        quan_huyen: h.dia_diem.quan_huyen,
        so_loai_phong: h.loai_phong.length,
        tong_so_phong: h.loai_phong.reduce((sum, lp) => sum + lp._count.phong, 0),
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/hotels
 */
const createHotel = async (req, res, next) => {
  try {
    const {
      id_ncc,
      id_diadiem,
      ten_khachsan,
      dia_chi,
      mo_ta = null,
      hang_sao = null,
      loai_hinh = 'KHACH_SAN',
      cho_phep_dat_theo_gio,
      tien_ich_ids = [],
    } = req.body;

    const targetVendorId =
      req.user.vai_tro === ROLES.ADMIN && id_ncc ? Number(id_ncc) : req.user.ho_so_ncc?.id_ncc;

    if (!targetVendorId) {
      return res.status(400).json({
        success: false,
        message: 'Không xác định được id_ncc (hồ sơ nhà cung cấp).',
      });
    }
    if (!id_diadiem || !String(ten_khachsan || '').trim() || !String(dia_chi || '').trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: id_diadiem, ten_khachsan, dia_chi.',
      });
    }
    if (hang_sao !== null && hang_sao !== undefined && hang_sao !== '') {
      const starNum = Number(hang_sao);
      if (!Number.isInteger(starNum) || starNum < 1 || starNum > 5) {
        return res.status(400).json({
          success: false,
          message: 'hang_sao phải là số nguyên từ 1 đến 5.',
        });
      }
    }

    const amenityIds = parseNumberArray(tien_ich_ids);
    const initialStatus = req.user.vai_tro === ROLES.ADMIN ? 'DA_DUYET' : 'CHO_DUYET';

    const starVal = hang_sao ? Number(hang_sao) : null;
    const normalizedPropType = String(loai_hinh || 'KHACH_SAN').trim().toUpperCase();
    const safePropType = PROPERTY_TYPES.includes(normalizedPropType)
      ? normalizedPropType
      : 'KHACH_SAN';
    const allowHourly =
      cho_phep_dat_theo_gio !== undefined
        ? Boolean(cho_phep_dat_theo_gio)
        : ['KHACH_SAN_MINI', 'HOMESTAY'].includes(safePropType);

    const created = await prisma.khach_san.create({
      data: {
        id_ncc: BigInt(targetVendorId),
        id_diadiem: BigInt(id_diadiem),
        ten_khachsan: String(ten_khachsan).trim(),
        dia_chi: String(dia_chi).trim(),
        mo_ta,
        hang_sao: starVal,
        loai_hinh: safePropType,
        cho_phep_dat_theo_gio: allowHourly,
        trang_thai_duyet: initialStatus,
        khach_san_tien_ich:
          amenityIds.length > 0
            ? { createMany: { data: amenityIds.map((id) => ({ id_tienich: BigInt(id) })), skipDuplicates: true } }
            : undefined,
      },
    });

    return res.status(201).json({
      success: true,
      message:
        initialStatus === 'DA_DUYET'
          ? 'Tạo khách sạn thành công.'
          : 'Tạo khách sạn thành công. Khách sạn đang chờ quản trị viên phê duyệt.',
      data: {
        ...created,
        id_khachsan: Number(created.id_khachsan),
        id_ncc: Number(created.id_ncc),
        id_diadiem: Number(created.id_diadiem),
        tien_ich_ids: amenityIds,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/hotels/:id
 */
const updateHotel = async (req, res, next) => {
  try {
    const hotelId = Number(req.params.id);
    const current = await assertHotelOwnership(hotelId, req.user);
    const {
      id_diadiem,
      ten_khachsan,
      dia_chi,
      mo_ta,
      hang_sao,
      loai_hinh,
      cho_phep_dat_theo_gio,
      tien_ich_ids,
    } = req.body;

    if (hang_sao !== undefined && hang_sao !== null && hang_sao !== '') {
      const starNum = Number(hang_sao);
      if (!Number.isInteger(starNum) || starNum < 1 || starNum > 5) {
        return res.status(400).json({
          success: false,
          message: 'hang_sao phải là số nguyên từ 1 đến 5.',
        });
      }
    }

    const nextPropType =
      loai_hinh !== undefined
        ? PROPERTY_TYPES.includes(String(loai_hinh).trim().toUpperCase())
          ? String(loai_hinh).trim().toUpperCase()
          : current.loai_hinh
        : current.loai_hinh;

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.khach_san.update({
        where: { id_khachsan: BigInt(hotelId) },
        data: {
          id_diadiem: id_diadiem !== undefined ? BigInt(id_diadiem) : current.id_diadiem,
          ten_khachsan: ten_khachsan !== undefined ? String(ten_khachsan).trim() : current.ten_khachsan,
          dia_chi: dia_chi !== undefined ? String(dia_chi).trim() : current.dia_chi,
          mo_ta: mo_ta !== undefined ? mo_ta : current.mo_ta,
          hang_sao: hang_sao !== undefined ? (hang_sao ? Number(hang_sao) : null) : current.hang_sao,
          loai_hinh: nextPropType,
          cho_phep_dat_theo_gio:
            cho_phep_dat_theo_gio !== undefined
              ? Boolean(cho_phep_dat_theo_gio)
              : current.cho_phep_dat_theo_gio,
        },
      });

      if (tien_ich_ids !== undefined) {
        const amenityIds = parseNumberArray(tien_ich_ids);
        await tx.khach_san_tien_ich.deleteMany({ where: { id_khachsan: BigInt(hotelId) } });
        if (amenityIds.length > 0) {
          await tx.khach_san_tien_ich.createMany({
            data: amenityIds.map((id) => ({ id_khachsan: BigInt(hotelId), id_tienich: BigInt(id) })),
            skipDuplicates: true,
          });
        }
      }

      return saved;
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin khách sạn thành công.',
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

/**
 * DELETE /api/hotels/:id
 */
const deleteHotel = async (req, res, next) => {
  try {
    const hotelId = Number(req.params.id);
    await assertHotelOwnership(hotelId, req.user);
    await prisma.khach_san.delete({ where: { id_khachsan: BigInt(hotelId) } });
    return res.status(200).json({ success: true, message: 'Xóa khách sạn thành công.' });
  } catch (error) {
    return next(error);
  }
};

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
        cho_phep_dat_theo_gio: isHourlyAllowedForHotel(h),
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

    if (!ALLOWED_HOTEL_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `trang_thai_duyet không hợp lệ. Chỉ chấp nhận: ${ALLOWED_HOTEL_STATUSES.join(', ')}.`,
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
      message: `Đã cập nhật trạng thái khách sạn thành "${status}".`,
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
  assertHotelOwnership,
  searchHotels,
  getHotelDetail,
  listMyHotels,
  createHotel,
  updateHotel,
  deleteHotel,
  listHotelsAdmin,
  approveHotelAdmin,
};

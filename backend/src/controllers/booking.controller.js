const { prisma } = require('../config/prisma');
const {
  ROLES,
  BOOKING_TYPES,
  BOOKING_STATUSES,
  ALLOWED_BOOKING_TRANSITIONS: ALLOWED_TRANSITIONS,
} = require('../constants');
const {
  calculateNights,
  isEligibleToReview,
  getOverdueCheckoutInfo,
  generateTransactionCode,
  isHourlyAllowedForHotel,
  getEffectiveHourlyPrice,
  hasBookingTimeOverlap,
  validateHourlySlot,
  validateDateRange,
} = require('../utils/helpers');
const { calculateVoucherDiscount } = require('./voucher.controller');
const {
  sendBookingCreatedEmail,
  sendBookingCanceledEmail,
  sendBookingStatusEmail,
} = require('../utils/bookingEmail.util');

/**
 * Tổng hợp trạng thái thanh toán đại diện của đơn đặt phòng theo thứ tự ưu tiên:
 * DA_THANH_TOAN -> DA_HOAN_TIEN -> CHO_THANH_TOAN -> THAT_BAI -> CHUA_THANH_TOAN
 */
const summarizeBookingPayments = (payments = [], bookingStatus = '') => {
  const list = Array.isArray(payments) ? payments : [];
  const priority = ['DA_THANH_TOAN', 'DA_HOAN_TIEN', 'CHO_THANH_TOAN', 'THAT_BAI'];
  let chosen = null;

  for (const target of priority) {
    chosen = list.find((p) => String(p.trang_thai_tt || '').toUpperCase() === target);
    if (chosen) break;
  }
  if (!chosen && list.length > 0) {
    chosen = list[0];
  }

  const payStatus = chosen ? String(chosen.trang_thai_tt || '').toUpperCase() : 'CHUA_THANH_TOAN';
  const bStatus = String(bookingStatus || '').toUpperCase();
  const canHoanTien =
    payStatus === 'DA_THANH_TOAN' && ['DA_HUY', 'TU_CHOI'].includes(bStatus);

  return {
    id_thanhtoan: chosen ? Number(chosen.id_thanhtoan) : null,
    phuong_thuc_thanh_toan: chosen ? chosen.phuong_thuc : null,
    ma_giao_dich: chosen ? chosen.ma_giao_dich : null,
    trang_thai_thanh_toan: payStatus,
    can_hoan_tien: canHoanTien,
  };
};

/**
 * Tải chi tiết đầy đủ một đơn đặt phòng qua Prisma ORM.
 */
const fetchBookingDetail = async (bookingId) => {
  const b = await prisma.don_dat_phong.findUnique({
    where: { id_dondat: BigInt(bookingId) },
    include: {
      nguoi_dung: { select: { id_nguoidung: true, ho_ten: true, email: true, sdt: true } },
      khach_san: { include: { ho_so_ncc: true } },
      khuyen_mai: true,
      chi_tiet_dat_phong: {
        include: { phong: { include: { loai_phong: true } } },
        orderBy: { phong: { so_phong: 'asc' } },
      },
      chi_tiet_dich_vu: {
        include: { dich_vu: true },
        orderBy: { dich_vu: { ten_dichvu: 'asc' } },
      },
      thanh_toan: {
        include: { hoa_don: true },
        orderBy: { id_thanhtoan: 'desc' },
      },
    },
  });

  if (!b) return null;

  return {
    id_dondat: Number(b.id_dondat),
    id_nguoidung: Number(b.id_nguoidung),
    id_khachsan: Number(b.id_khachsan),
    id_khuyenmai: b.id_khuyenmai ? Number(b.id_khuyenmai) : null,
    ngay_nhan_phong: b.ngay_nhan_phong,
    ngay_tra_phong: b.ngay_tra_phong,
    loai_dat_phong: b.loai_dat_phong || 'THEO_DEM',
    gio_nhan_phong: b.gio_nhan_phong || null,
    gio_tra_phong: b.gio_tra_phong || null,
    so_gio: b.so_gio ?? null,
    tong_tien: Number(b.tong_tien),
    phi_hoa_hong: Number(b.phi_hoa_hong),
    trang_thai_don: b.trang_thai_don,
    ...summarizeBookingPayments(b.thanh_toan, b.trang_thai_don),
    ...getOverdueCheckoutInfo(b),
    vendor_user_id: Number(b.khach_san.ho_so_ncc.id_nguoidung),
    khach_hang: {
      id_nguoidung: Number(b.nguoi_dung.id_nguoidung),
      ho_ten: b.nguoi_dung.ho_ten,
      email: b.nguoi_dung.email,
      sdt: b.nguoi_dung.sdt,
    },
    khach_san: {
      id_khachsan: Number(b.khach_san.id_khachsan),
      ten_khachsan: b.khach_san.ten_khachsan,
      dia_chi: b.khach_san.dia_chi,
      hang_sao: b.khach_san.hang_sao,
      ten_doanh_nghiep: b.khach_san.ho_so_ncc.ten_doanh_nghiep,
    },
    khuyen_mai: b.khuyen_mai
      ? {
          id_khuyenmai: Number(b.khuyen_mai.id_khuyenmai),
          ma_voucher: b.khuyen_mai.ma_voucher,
          loai_giamgia: b.khuyen_mai.loai_giamgia,
          gia_tri_giam: Number(b.khuyen_mai.gia_tri_giam),
        }
      : null,
    phong: b.chi_tiet_dat_phong.map((r) => ({
      id_phong: Number(r.id_phong),
      id_loaiphong: Number(r.phong.loai_phong.id_loaiphong),
      ten_loaiphong: r.phong.loai_phong.ten_loaiphong,
      so_phong: r.phong.so_phong,
      tang: r.phong.tang,
      suc_chua: r.phong.loai_phong.suc_chua,
      trang_thai_phong: r.phong.trang_thai_phong,
      don_gia: Number(r.don_gia),
      so_dem: r.so_dem,
      thanh_tien: Number(r.thanh_tien),
    })),
    chi_tiet_phong: b.chi_tiet_dat_phong.map((r) => ({
      id_phong: Number(r.id_phong),
      id_loaiphong: Number(r.phong.loai_phong.id_loaiphong),
      ten_loaiphong: r.phong.loai_phong.ten_loaiphong,
      so_phong: r.phong.so_phong,
      tang: r.phong.tang,
      suc_chua: r.phong.loai_phong.suc_chua,
      trang_thai_phong: r.phong.trang_thai_phong,
      don_gia: Number(r.don_gia),
      so_dem: r.so_dem,
      thanh_tien: Number(r.thanh_tien),
    })),
    dich_vu: b.chi_tiet_dich_vu.map((s) => ({
      id_dichvu: Number(s.id_dichvu),
      ten_dichvu: s.dich_vu.ten_dichvu,
      don_vi_tinh: s.dich_vu.don_vi_tinh,
      so_luong: s.so_luong,
      don_gia: Number(s.don_gia),
      thanh_tien: Number(s.don_gia) * s.so_luong,
    })),
    chi_tiet_dich_vu: b.chi_tiet_dich_vu.map((s) => ({
      id_dichvu: Number(s.id_dichvu),
      ten_dichvu: s.dich_vu.ten_dichvu,
      don_vi_tinh: s.dich_vu.don_vi_tinh,
      so_luong: s.so_luong,
      don_gia: Number(s.don_gia),
      thanh_tien: Number(s.don_gia) * s.so_luong,
    })),
    thanh_toan: b.thanh_toan.map((p) => ({
      id_thanhtoan: Number(p.id_thanhtoan),
      phuong_thuc: p.phuong_thuc,
      so_tien: Number(p.so_tien),
      ma_giao_dich: p.ma_giao_dich,
      trang_thai_tt: p.trang_thai_tt,
      hoa_don: p.hoa_don
        ? {
            id_hoadon: Number(p.hoa_don.id_hoadon),
            ma_so_thue: p.hoa_don.ma_so_thue,
            ten_cong_ty: p.hoa_don.ten_cong_ty,
            email_nhan_hd: p.hoa_don.email_nhan_hd,
            ngay_xuat: p.hoa_don.ngay_xuat,
          }
        : null,
    })),
  };
};

/**
 * POST /api/bookings
 * Transaction Prisma kết hợp khóa hàng FOR UPDATE chống đặt trùng phòng đồng thời.
 */
const createBooking = async (req, res, next) => {
  try {
    const {
      id_khachsan,
      ngay_nhan_phong,
      ngay_tra_phong,
      loai_dat_phong = 'THEO_DEM',
      gio_nhan_phong = null,
      so_gio = null,
      phong_ids = [],
      dich_vu = [],
      ma_voucher = null,
    } = req.body;

    const hotelId = Number(id_khachsan);
    if (!Number.isInteger(hotelId) || hotelId <= 0) {
      return res.status(400).json({ success: false, message: 'id_khachsan không hợp lệ.' });
    }

    const bookingMode = String(loai_dat_phong || 'THEO_DEM').trim().toUpperCase();
    if (!BOOKING_TYPES.includes(bookingMode)) {
      return res.status(400).json({
        success: false,
        message: `loai_dat_phong không hợp lệ. Chỉ chấp nhận: ${BOOKING_TYPES.join(', ')}.`,
      });
    }

    let effectiveCheckOutStr = ngay_tra_phong;
    let quantityUnits = 1;
    let startTimeStr = null;
    let endTimeStr = null;
    let hoursCount = null;

    if (bookingMode === 'THEO_GIO') {
      const hourlyCheck = validateHourlySlot(ngay_nhan_phong, gio_nhan_phong, so_gio, {
        forbidPast: true,
      });
      if (!hourlyCheck.valid) {
        return res.status(400).json({ success: false, message: hourlyCheck.message });
      }
      effectiveCheckOutStr = ngay_nhan_phong;
      quantityUnits = hourlyCheck.hours;
      startTimeStr = hourlyCheck.gio_nhan_phong;
      endTimeStr = hourlyCheck.gio_tra_phong;
      hoursCount = hourlyCheck.hours;
    } else {
      const dateErr = validateDateRange(ngay_nhan_phong, ngay_tra_phong, { forbidPast: true });
      if (dateErr) {
        return res.status(400).json({ success: false, message: dateErr });
      }
      quantityUnits = calculateNights(ngay_nhan_phong, ngay_tra_phong);
    }

    const uniqueRoomIds = [
      ...new Set(
        (Array.isArray(phong_ids) ? phong_ids : [])
          .map((id) => Number(id))
          .filter((n) => Number.isInteger(n) && n > 0)
      ),
    ];

    if (uniqueRoomIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn ít nhất 1 phòng (phong_ids).',
      });
    }

    const serviceQtyMap = new Map();
    if (Array.isArray(dich_vu)) {
      for (const item of dich_vu) {
        const svcId = Number(item?.id_dichvu);
        const qty = Number(item?.so_luong);
        if (!Number.isInteger(svcId) || svcId <= 0 || !Number.isInteger(qty) || qty <= 0) {
          return res.status(400).json({
            success: false,
            message: 'Mỗi mục trong dich_vu phải có id_dichvu và so_luong là số nguyên dương.',
          });
        }
        serviceQtyMap.set(svcId, (serviceQtyMap.get(svcId) || 0) + qty);
      }
    }

    const checkInDate = new Date(`${ngay_nhan_phong}T00:00:00.000Z`);
    const checkOutDate = new Date(`${effectiveCheckOutStr}T00:00:00.000Z`);
    const roomBigIds = uniqueRoomIds.map((id) => BigInt(id));
    const requestedInterval = {
      loai_dat_phong: bookingMode,
      ngay_nhan_phong,
      ngay_tra_phong: effectiveCheckOutStr,
      gio_nhan_phong: startTimeStr,
      gio_tra_phong: endTimeStr,
    };

    const bookingSummary = await prisma.$transaction(async (tx) => {
      const hotel = await tx.khach_san.findUnique({
        where: { id_khachsan: BigInt(hotelId) },
        include: { ho_so_ncc: true },
      });

      if (!hotel) {
        const err = new Error('Không tìm thấy khách sạn.');
        err.statusCode = 404;
        throw err;
      }
      if (String(hotel.trang_thai_duyet).toUpperCase() !== 'DA_DUYET') {
        const err = new Error('Khách sạn này hiện chưa mở đặt phòng.');
        err.statusCode = 400;
        throw err;
      }
      if (bookingMode === 'THEO_GIO' && !isHourlyAllowedForHotel(hotel)) {
        const err = new Error(
          'Khách sạn này không hỗ trợ đặt phòng theo giờ (chỉ áp dụng cho khách sạn nhỏ hoặc cơ sở có bật đặt theo giờ).'
        );
        err.statusCode = 400;
        throw err;
      }

      // Khóa dòng phòng bằng FOR UPDATE để chống race condition khi nhiều khách đặt cùng lúc
      await tx.$queryRaw`
        SELECT id_phong FROM phong WHERE id_phong = ANY(${roomBigIds}::bigint[]) ORDER BY id_phong ASC FOR UPDATE
      `;

      const rooms = await tx.phong.findMany({
        where: { id_phong: { in: roomBigIds } },
        include: { loai_phong: true },
        orderBy: { id_phong: 'asc' },
      });

      if (rooms.length !== uniqueRoomIds.length) {
        const err = new Error('Một hoặc nhiều phòng bạn chọn không tồn tại.');
        err.statusCode = 404;
        throw err;
      }

      for (const room of rooms) {
        if (Number(room.loai_phong.id_khachsan) !== hotelId) {
          const err = new Error(`Phòng ${room.so_phong} không thuộc khách sạn đã chọn.`);
          err.statusCode = 400;
          throw err;
        }
        const st = String(room.trang_thai_phong || '').toUpperCase();
        if (st === 'BAO_TRI' || st === 'TAM_NGUNG') {
          const err = new Error(`Phòng ${room.so_phong} hiện đang ở trạng thái ${st}, không thể đặt.`);
          err.statusCode = 409;
          throw err;
        }
      }

      // Kiểm tra trùng lịch đặt (chính xác cho cả THEO_DEM và THEO_GIO)
      const candidateDetails = await tx.chi_tiet_dat_phong.findMany({
        where: {
          id_phong: { in: roomBigIds },
          don_dat_phong: {
            trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] },
            ngay_nhan_phong: { lte: checkOutDate },
            ngay_tra_phong: { gte: checkInDate },
          },
        },
        include: {
          phong: { select: { so_phong: true } },
          don_dat_phong: true,
        },
      });

      const conflicts = candidateDetails.filter((c) =>
        hasBookingTimeOverlap(c.don_dat_phong, requestedInterval)
      );

      if (conflicts.length > 0) {
        const bookedNumbers = [...new Set(conflicts.map((c) => c.phong.so_phong))].join(', ');
        const periodLabel =
          bookingMode === 'THEO_GIO'
            ? `ngày ${ngay_nhan_phong} (${startTimeStr} - ${endTimeStr})`
            : `từ ${ngay_nhan_phong} đến ${effectiveCheckOutStr}`;
        const err = new Error(
          `Phòng (${bookedNumbers}) đã có người đặt trong khung thời gian ${periodLabel}.`
        );
        err.statusCode = 409;
        throw err;
      }

      let roomSubtotal = 0;
      const roomItems = rooms.map((room) => {
        const unitPrice =
          bookingMode === 'THEO_GIO'
            ? getEffectiveHourlyPrice(room.loai_phong)
            : Number(room.loai_phong.gia_moi_dem);
        const lineTotal = unitPrice * quantityUnits;
        roomSubtotal += lineTotal;
        return {
          id_phong: room.id_phong,
          don_gia: unitPrice,
          so_dem: quantityUnits,
          thanh_tien: lineTotal,
        };
      });

      let serviceSubtotal = 0;
      const serviceItems = [];
      if (serviceQtyMap.size > 0) {
        const svcIds = [...serviceQtyMap.keys()].map((id) => BigInt(id));
        const services = await tx.dich_vu.findMany({ where: { id_dichvu: { in: svcIds } } });
        if (services.length !== svcIds.length) {
          const err = new Error('Một hoặc nhiều dịch vụ không tồn tại.');
          err.statusCode = 404;
          throw err;
        }

        for (const svc of services) {
          if (Number(svc.id_khachsan) !== hotelId) {
            const err = new Error(`Dịch vụ "${svc.ten_dichvu}" không thuộc khách sạn đã chọn.`);
            err.statusCode = 400;
            throw err;
          }
          const qty = serviceQtyMap.get(Number(svc.id_dichvu));
          const unitPrice = Number(svc.gia_dichvu);
          serviceSubtotal += unitPrice * qty;
          serviceItems.push({
            id_dichvu: svc.id_dichvu,
            so_luong: qty,
            don_gia: unitPrice,
          });
        }
      }

      const subtotal = roomSubtotal + serviceSubtotal;

      let voucherId = null;
      let discountAmount = 0;
      if (ma_voucher && String(ma_voucher).trim()) {
        const code = String(ma_voucher).trim().toUpperCase();
        const voucher = await tx.khuyen_mai.findFirst({
          where: { ma_voucher: { equals: code, mode: 'insensitive' } },
        });
        if (!voucher) {
          const err = new Error(`Mã khuyến mãi "${code}" không tồn tại.`);
          err.statusCode = 404;
          throw err;
        }
        if (voucher.id_khachsan && Number(voucher.id_khachsan) !== hotelId) {
          const err = new Error(`Mã khuyến mãi "${code}" không áp dụng cho khách sạn này.`);
          err.statusCode = 400;
          throw err;
        }
        const now = new Date();
        if (now < new Date(voucher.ngay_batdau) || now > new Date(voucher.ngay_ketthuc)) {
          const err = new Error(`Mã khuyến mãi "${code}" không trong thời gian hiệu lực.`);
          err.statusCode = 400;
          throw err;
        }
        voucherId = voucher.id_khuyenmai;
        discountAmount = calculateVoucherDiscount(voucher, subtotal).so_tien_giam;
      }

      const finalTotal = Math.max(0, subtotal - discountAmount);
      const commissionRate = Number(hotel.ho_so_ncc.ty_le_chiet_khau) || 0;
      const commissionFee = Math.round((finalTotal * commissionRate) / 100);

      const createdBooking = await tx.don_dat_phong.create({
        data: {
          id_nguoidung: BigInt(req.user.id_nguoidung),
          id_khachsan: BigInt(hotelId),
          id_khuyenmai: voucherId,
          ngay_nhan_phong: checkInDate,
          ngay_tra_phong: checkOutDate,
          loai_dat_phong: bookingMode,
          gio_nhan_phong: startTimeStr,
          gio_tra_phong: endTimeStr,
          so_gio: hoursCount,
          tong_tien: finalTotal,
          phi_hoa_hong: commissionFee,
          trang_thai_don: 'CHO_XAC_NHAN',
          chi_tiet_dat_phong: { create: roomItems },
          chi_tiet_dich_vu: serviceItems.length > 0 ? { create: serviceItems } : undefined,
        },
      });

      return {
        bookingId: Number(createdBooking.id_dondat),
        hotelName: hotel.ten_khachsan,
        roomSubtotal,
        serviceSubtotal,
        discountAmount,
        finalTotal,
      };
    });

    const detail = await fetchBookingDetail(bookingSummary.bookingId);
    const stayLabel =
      bookingMode === 'THEO_GIO'
        ? `Theo giờ: ngày ${ngay_nhan_phong} (${startTimeStr} → ${endTimeStr}, ${hoursCount} giờ)`
        : `Theo đêm: ${ngay_nhan_phong} → ${effectiveCheckOutStr} (${quantityUnits} đêm)`;

    sendBookingCreatedEmail({
      to: req.user.email,
      guestName: req.user.ho_ten,
      bookingId: bookingSummary.bookingId,
      hotelName: bookingSummary.hotelName,
      stayLabel,
      total: bookingSummary.finalTotal,
    });

    const { vendor_user_id, ...safeDetail } = detail;
    return res.status(201).json({
      success: true,
      message: 'Đặt phòng thành công.',
      data: {
        ...safeDetail,
        tom_tat_gia: {
          tien_phong: bookingSummary.roomSubtotal,
          tien_dich_vu: bookingSummary.serviceSubtotal,
          giam_gia: bookingSummary.discountAmount,
          tong_thanh_toan: bookingSummary.finalTotal,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/bookings/my-bookings
 */
const listMyBookings = async (req, res, next) => {
  try {
    const { trang_thai_don, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const userId = BigInt(req.user.id_nguoidung);
    const where = {
      id_nguoidung: userId,
      ...(trang_thai_don
        ? { trang_thai_don: { equals: String(trang_thai_don).trim(), mode: 'insensitive' } }
        : {}),
    };

    const [total, bookings, myReviews] = await Promise.all([
      prisma.don_dat_phong.count({ where }),
      prisma.don_dat_phong.findMany({
        where,
        include: {
          khach_san: { select: { ten_khachsan: true, dia_chi: true, hang_sao: true } },
          _count: { select: { chi_tiet_dat_phong: true } },
          thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
        },
        orderBy: { id_dondat: 'desc' },
        take: limitNum,
        skip,
      }),
      prisma.danh_gia.findMany({
        where: { id_nguoidung: userId },
        select: { id_khachsan: true },
      }),
    ]);

    const reviewedHotelIds = new Set(myReviews.map((rv) => Number(rv.id_khachsan)));

    return res.status(200).json({
      success: true,
      data: bookings.map((b) => ({
        id_dondat: Number(b.id_dondat),
        id_nguoidung: Number(b.id_nguoidung),
        id_khachsan: Number(b.id_khachsan),
        id_khuyenmai: b.id_khuyenmai ? Number(b.id_khuyenmai) : null,
        ngay_nhan_phong: b.ngay_nhan_phong,
        ngay_tra_phong: b.ngay_tra_phong,
        loai_dat_phong: b.loai_dat_phong || 'THEO_DEM',
        gio_nhan_phong: b.gio_nhan_phong || null,
        gio_tra_phong: b.gio_tra_phong || null,
        so_gio: b.so_gio ?? null,
        tong_tien: Number(b.tong_tien),
        phi_hoa_hong: Number(b.phi_hoa_hong),
        trang_thai_don: b.trang_thai_don,
        ten_khachsan: b.khach_san.ten_khachsan,
        dia_chi: b.khach_san.dia_chi,
        hang_sao: b.khach_san.hang_sao,
        so_phong: b._count.chi_tiet_dat_phong,
        ...summarizeBookingPayments(b.thanh_toan, b.trang_thai_don),
        da_danh_gia: reviewedHotelIds.has(Number(b.id_khachsan)),
        co_the_danh_gia: isEligibleToReview(b),
        ...getOverdueCheckoutInfo(b),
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
 * GET /api/bookings/vendor/list
 */
const listVendorBookings = async (req, res, next) => {
  try {
    if (!req.user.ho_so_ncc && req.user.vai_tro !== ROLES.ADMIN) {
      return res.status(404).json({ success: false, message: 'Chưa có hồ sơ nhà cung cấp.' });
    }

    const { id_khachsan, trang_thai_don } = req.query;
    const where = {};
    if (req.user.vai_tro !== ROLES.ADMIN) {
      where.khach_san = { id_ncc: BigInt(req.user.ho_so_ncc.id_ncc) };
    }
    if (id_khachsan) {
      where.id_khachsan = BigInt(id_khachsan);
    }
    if (trang_thai_don) {
      where.trang_thai_don = { equals: String(trang_thai_don).trim(), mode: 'insensitive' };
    }

    const bookings = await prisma.don_dat_phong.findMany({
      where,
      include: {
        khach_san: { select: { ten_khachsan: true } },
        nguoi_dung: { select: { ho_ten: true, email: true, sdt: true } },
        _count: { select: { chi_tiet_dat_phong: true } },
        thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
      },
      orderBy: { id_dondat: 'desc' },
    });

    return res.status(200).json({
      success: true,
      data: bookings.map((b) => ({
        id_dondat: Number(b.id_dondat),
        id_nguoidung: Number(b.id_nguoidung),
        id_khachsan: Number(b.id_khachsan),
        id_khuyenmai: b.id_khuyenmai ? Number(b.id_khuyenmai) : null,
        ngay_nhan_phong: b.ngay_nhan_phong,
        ngay_tra_phong: b.ngay_tra_phong,
        loai_dat_phong: b.loai_dat_phong || 'THEO_DEM',
        gio_nhan_phong: b.gio_nhan_phong || null,
        gio_tra_phong: b.gio_tra_phong || null,
        so_gio: b.so_gio ?? null,
        tong_tien: Number(b.tong_tien),
        phi_hoa_hong: Number(b.phi_hoa_hong),
        trang_thai_don: b.trang_thai_don,
        ten_khachsan: b.khach_san.ten_khachsan,
        khach_ho_ten: b.nguoi_dung.ho_ten,
        khach_email: b.nguoi_dung.email,
        khach_sdt: b.nguoi_dung.sdt,
        so_phong: b._count.chi_tiet_dat_phong,
        ...summarizeBookingPayments(b.thanh_toan, b.trang_thai_don),
        ...getOverdueCheckoutInfo(b),
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/bookings/admin/all
 */
const listAdminBookings = async (req, res, next) => {
  try {
    const { trang_thai_don, id_khachsan } = req.query;
    const where = {};
    if (trang_thai_don) {
      where.trang_thai_don = { equals: String(trang_thai_don).trim(), mode: 'insensitive' };
    }
    if (id_khachsan) {
      where.id_khachsan = BigInt(id_khachsan);
    }

    const [bookings, agg] = await Promise.all([
      prisma.don_dat_phong.findMany({
        where,
        include: {
          khach_san: { include: { ho_so_ncc: { select: { ten_doanh_nghiep: true } } } },
          nguoi_dung: { select: { ho_ten: true, email: true } },
          thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
        },
        orderBy: { id_dondat: 'desc' },
      }),
      prisma.don_dat_phong.aggregate({
        where: { ...where, trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] } },
        _sum: { tong_tien: true, phi_hoa_hong: true },
      }),
    ]);

    return res.status(200).json({
      success: true,
      summary: {
        tong_so_don: bookings.length,
        tong_doanh_thu: Number(agg._sum.tong_tien || 0),
        tong_hoa_hong: Number(agg._sum.phi_hoa_hong || 0),
      },
      data: bookings.map((b) => ({
        id_dondat: Number(b.id_dondat),
        id_nguoidung: Number(b.id_nguoidung),
        id_khachsan: Number(b.id_khachsan),
        id_khuyenmai: b.id_khuyenmai ? Number(b.id_khuyenmai) : null,
        ngay_nhan_phong: b.ngay_nhan_phong,
        ngay_tra_phong: b.ngay_tra_phong,
        loai_dat_phong: b.loai_dat_phong || 'THEO_DEM',
        gio_nhan_phong: b.gio_nhan_phong || null,
        gio_tra_phong: b.gio_tra_phong || null,
        so_gio: b.so_gio ?? null,
        tong_tien: Number(b.tong_tien),
        phi_hoa_hong: Number(b.phi_hoa_hong),
        trang_thai_don: b.trang_thai_don,
        ten_khachsan: b.khach_san.ten_khachsan,
        ten_doanh_nghiep: b.khach_san.ho_so_ncc.ten_doanh_nghiep,
        khach_ho_ten: b.nguoi_dung.ho_ten,
        khach_email: b.nguoi_dung.email,
        ...summarizeBookingPayments(b.thanh_toan, b.trang_thai_don),
        ...getOverdueCheckoutInfo(b),
      })),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/bookings/:id
 */
const getBookingById = async (req, res, next) => {
  try {
    const detail = await fetchBookingDetail(Number(req.params.id));
    if (!detail) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt phòng.' });
    }

    const isAllowed =
      req.user.vai_tro === ROLES.ADMIN ||
      Number(req.user.id_nguoidung) === detail.id_nguoidung ||
      Number(req.user.id_nguoidung) === detail.vendor_user_id;

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem đơn đặt phòng này.',
      });
    }

    const { vendor_user_id, ...safeDetail } = detail;
    return res.status(200).json({ success: true, data: safeDetail });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/bookings/:id/cancel
 */
const cancelBooking = async (req, res, next) => {
  try {
    const bookingId = BigInt(req.params.id);

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.don_dat_phong.findUnique({
        where: { id_dondat: bookingId },
        include: {
          nguoi_dung: { select: { ho_ten: true, email: true } },
          khach_san: { select: { ten_khachsan: true } },
          thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
        },
      });
      if (!booking) {
        const err = new Error('Không tìm thấy đơn đặt phòng.');
        err.statusCode = 404;
        throw err;
      }

      if (
        req.user.vai_tro !== ROLES.ADMIN &&
        Number(booking.id_nguoidung) !== Number(req.user.id_nguoidung)
      ) {
        const err = new Error('Bạn không có quyền hủy đơn đặt phòng này.');
        err.statusCode = 403;
        throw err;
      }

      const currentStatus = String(booking.trang_thai_don).toUpperCase();
      if (!['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(currentStatus)) {
        const err = new Error(`Không thể hủy đơn đang ở trạng thái "${currentStatus}".`);
        err.statusCode = 400;
        throw err;
      }

      // Tự động hủy tất cả giao dịch đang CHO_THANH_TOAN của đơn bị hủy
      await tx.thanh_toan.updateMany({
        where: {
          id_dondat: bookingId,
          trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
        },
        data: { trang_thai_tt: 'THAT_BAI' },
      });

      const paidPayment = booking.thanh_toan.find(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'DA_THANH_TOAN'
      );

      const saved = await tx.don_dat_phong.update({
        where: { id_dondat: bookingId },
        data: { trang_thai_don: 'DA_HUY' },
      });

      return {
        saved,
        hasPaidPayment: Boolean(paidPayment),
        paidAmount: paidPayment ? Number(paidPayment.so_tien) : 0,
        guestEmail: booking.nguoi_dung?.email,
        guestName: booking.nguoi_dung?.ho_ten,
        hotelName: booking.khach_san?.ten_khachsan,
      };
    });

    const { saved: updated, hasPaidPayment, paidAmount, guestEmail, guestName, hotelName } = result;
    const bookingNumId = Number(updated.id_dondat);

    sendBookingCanceledEmail({
      to: guestEmail,
      guestName,
      bookingId: bookingNumId,
      hotelName,
      hasPaidPayment,
      paidAmount,
    });

    return res.status(200).json({
      success: true,
      message: hasPaidPayment
        ? 'Đã hủy đơn đặt phòng. Giao dịch đã thanh toán được chuyển sang danh sách chờ hoàn tiền.'
        : 'Hủy đơn đặt phòng thành công.',
      data: {
        ...updated,
        id_dondat: bookingNumId,
        id_nguoidung: Number(updated.id_nguoidung),
        id_khachsan: Number(updated.id_khachsan),
        id_khuyenmai: updated.id_khuyenmai ? Number(updated.id_khuyenmai) : null,
        tong_tien: Number(updated.tong_tien),
        phi_hoa_hong: Number(updated.phi_hoa_hong),
        can_hoan_tien: hasPaidPayment,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/bookings/:id/status (Vendor / Admin)
 */
const updateBookingStatus = async (req, res, next) => {
  try {
    const bookingId = BigInt(req.params.id);
    const nextStatus = String(req.body.trang_thai_don || '').trim().toUpperCase();
    const confirmCashCollected = Boolean(req.body.xac_nhan_thu_tien_mat);
    const confirmRefundNow = Boolean(req.body.xac_nhan_hoan_tien);
    const rejectReason = String(req.body.ly_do || '').trim();

    if (!BOOKING_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `trang_thai_don không hợp lệ. Chỉ chấp nhận: ${BOOKING_STATUSES.join(', ')}.`,
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.don_dat_phong.findUnique({
        where: { id_dondat: bookingId },
        include: {
          nguoi_dung: { select: { ho_ten: true, email: true } },
          khach_san: { include: { ho_so_ncc: true } },
          chi_tiet_dat_phong: { select: { id_phong: true } },
          thanh_toan: { orderBy: { id_thanhtoan: 'desc' } },
        },
      });

      if (!booking) {
        const err = new Error('Không tìm thấy đơn đặt phòng.');
        err.statusCode = 404;
        throw err;
      }

      if (
        req.user.vai_tro !== ROLES.ADMIN &&
        Number(booking.khach_san.ho_so_ncc.id_nguoidung) !== Number(req.user.id_nguoidung)
      ) {
        const err = new Error('Bạn không có quyền cập nhật đơn đặt phòng của khách sạn khác.');
        err.statusCode = 403;
        throw err;
      }

      const currentStatus = String(booking.trang_thai_don).toUpperCase();
      const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
      if (currentStatus !== nextStatus && !allowedNext.includes(nextStatus)) {
        const err = new Error(
          `Không thể chuyển đơn từ "${currentStatus}" sang "${nextStatus}". Cho phép: ${allowedNext.join(', ') || 'không có'}.`
        );
        err.statusCode = 400;
        throw err;
      }

      let paidPayment = booking.thanh_toan.find(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'DA_THANH_TOAN'
      );
      const pendingPayment = booking.thanh_toan.find(
        (p) => String(p.trang_thai_tt || '').toUpperCase() === 'CHO_THANH_TOAN'
      );

      let cashCollectedNow = false;
      let refundedNow = false;

      // 1. Hỗ trợ thu tiền mặt tại quầy khi Check-in hoặc bắt buộc đã thanh toán khi Hoàn thành (Trả phòng)
      if (!paidPayment && (nextStatus === 'HOAN_THANH' || (nextStatus === 'DA_CHECKIN' && confirmCashCollected))) {
        if (!confirmCashCollected) {
          const err = new Error(
            'Đơn đặt phòng này chưa được xác nhận thanh toán. Vui lòng xác nhận đã thu tiền mặt tại quầy trước khi hoàn tất trả phòng.'
          );
          err.statusCode = 400;
          throw err;
        }

        if (pendingPayment) {
          paidPayment = await tx.thanh_toan.update({
            where: { id_thanhtoan: pendingPayment.id_thanhtoan },
            data: {
              phuong_thuc: 'TIEN_MAT',
              so_tien: Number(booking.tong_tien),
              trang_thai_tt: 'DA_THANH_TOAN',
            },
          });
          await tx.thanh_toan.updateMany({
            where: {
              id_dondat: bookingId,
              id_thanhtoan: { not: pendingPayment.id_thanhtoan },
              trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
            },
            data: { trang_thai_tt: 'THAT_BAI' },
          });
        } else {
          paidPayment = await tx.thanh_toan.create({
            data: {
              id_dondat: bookingId,
              phuong_thuc: 'TIEN_MAT',
              so_tien: Number(booking.tong_tien),
              ma_giao_dich: generateTransactionCode('TIEN_MAT'),
              trang_thai_tt: 'DA_THANH_TOAN',
            },
          });
        }
        cashCollectedNow = true;
      }

      // 2. Khi NCC Từ chối đơn (TU_CHOI): hủy giao dịch CHO_THANH_TOAN & tùy chọn hoàn tiền ngay nếu đã trả tiền
      if (nextStatus === 'TU_CHOI') {
        await tx.thanh_toan.updateMany({
          where: {
            id_dondat: bookingId,
            trang_thai_tt: { equals: 'CHO_THANH_TOAN', mode: 'insensitive' },
          },
          data: { trang_thai_tt: 'THAT_BAI' },
        });

        if (paidPayment && confirmRefundNow) {
          await tx.thanh_toan.update({
            where: { id_thanhtoan: paidPayment.id_thanhtoan },
            data: { trang_thai_tt: 'DA_HOAN_TIEN' },
          });
          refundedNow = true;
        }
      }

      const saved = await tx.don_dat_phong.update({
        where: { id_dondat: bookingId },
        data: { trang_thai_don: nextStatus },
      });

      const roomIds = booking.chi_tiet_dat_phong.map((r) => r.id_phong);
      if (roomIds.length > 0) {
        if (nextStatus === 'DA_CHECKIN') {
          await tx.phong.updateMany({
            where: { id_phong: { in: roomIds } },
            data: { trang_thai_phong: 'DANG_SU_DUNG' },
          });
        } else if (nextStatus === 'HOAN_THANH' || nextStatus === 'DA_HUY') {
          await tx.phong.updateMany({
            where: {
              id_phong: { in: roomIds },
              trang_thai_phong: { equals: 'DANG_SU_DUNG', mode: 'insensitive' },
            },
            data: { trang_thai_phong: 'TRONG' },
          });
        }
      }

      return {
        saved,
        previousStatus: currentStatus,
        cashCollectedNow,
        refundedNow,
        hasPaidPayment: Boolean(paidPayment),
        guestEmail: booking.nguoi_dung?.email,
        guestName: booking.nguoi_dung?.ho_ten,
        hotelName: booking.khach_san?.ten_khachsan,
      };
    });

    const {
      saved: updated,
      previousStatus,
      cashCollectedNow,
      refundedNow,
      hasPaidPayment,
      guestEmail,
      guestName,
      hotelName,
    } = result;
    const bookingNumId = Number(updated.id_dondat);
    // Gửi Email thông báo tự động cho khách ở từng cột mốc xử lý đơn
    if (previousStatus !== nextStatus) {
      sendBookingStatusEmail({
        to: guestEmail,
        guestName,
        bookingId: bookingNumId,
        hotelName,
        nextStatus,
        total: updated.tong_tien,
        hasPaidPayment,
        cashCollectedNow,
        refundedNow,
        rejectReason,
      });
    }

    return res.status(200).json({
      success: true,
      message: cashCollectedNow
        ? `Đã xác nhận thu tiền mặt tại quầy và cập nhật đơn thành "${nextStatus}".`
        : refundedNow
        ? 'Đã từ chối đơn đặt phòng và xác nhận hoàn tiền thành công.'
        : `Cập nhật trạng thái đơn đặt phòng thành "${nextStatus}".`,
      data: {
        ...updated,
        id_dondat: bookingNumId,
        id_nguoidung: Number(updated.id_nguoidung),
        id_khachsan: Number(updated.id_khachsan),
        id_khuyenmai: updated.id_khuyenmai ? Number(updated.id_khuyenmai) : null,
        tong_tien: Number(updated.tong_tien),
        phi_hoa_hong: Number(updated.phi_hoa_hong),
        da_thu_tien_mat: cashCollectedNow,
        da_hoan_tien: refundedNow,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createBooking,
  listMyBookings,
  listVendorBookings,
  listAdminBookings,
  getBookingById,
  cancelBooking,
  updateBookingStatus,
};

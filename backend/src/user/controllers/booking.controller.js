const { prisma } = require('../../shared/config/prisma');
const {
  ROLES,
  formatStatusLabel,
} = require('../../shared/constants');
const { validateBookingType } = require('../validators/booking.validator.js');
const {
  calculateNights,
  isEligibleToReview,
  getOverdueCheckoutInfo,
  getEffectiveHourlyPrice,
  hasBookingTimeOverlap,
  validateHourlySlot,
  validateDateRange,
} = require('../../shared/utils/helpers');
const { calculateVoucherDiscount } = require('../../vendor/controllers/voucher.controller.js');
const {
  sendBookingCreatedEmail,
  sendBookingCanceledEmail,
} = require('../utils/bookingEmail.util.js');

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
    thuc_nhan_ncc: Math.max(0, Number(b.tong_tien) - Number(b.phi_hoa_hong)),
    ty_le_chiet_khau: Number(b.khach_san.ho_so_ncc.ty_le_chiet_khau || 0),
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
      id_ncc: Number(b.khach_san.ho_so_ncc.id_ncc),
      ten_khachsan: b.khach_san.ten_khachsan,
      dia_chi: b.khach_san.dia_chi,
      hang_sao: b.khach_san.hang_sao,
      ten_doanh_nghiep: b.khach_san.ho_so_ncc.ten_doanh_nghiep,
      ty_le_chiet_khau: Number(b.khach_san.ho_so_ncc.ty_le_chiet_khau || 0),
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
      return res.status(400).json({ success: false, message: 'Thông tin khách sạn không hợp lệ.' });
    }

    const modeCheck = validateBookingType(loai_dat_phong);
    if (!modeCheck.valid) {
      return res.status(400).json({
        success: false,
        message: modeCheck.message,
      });
    }
    const bookingMode = modeCheck.value;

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
            message: 'Thông tin dịch vụ bổ sung không hợp lệ (số lượng phải là số nguyên dương).',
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
      if (bookingMode === 'THEO_GIO' && !hotel.cho_phep_dat_theo_gio) {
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
          const err = new Error(`Phòng ${room.so_phong} hiện đang ở trạng thái "${formatStatusLabel(st)}", không thể đặt.`);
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
          trang_thai_don: 'DA_CHECKIN',
          chi_tiet_dat_phong: { create: roomItems },
          chi_tiet_dich_vu: serviceItems.length > 0 ? { create: serviceItems } : undefined,
        },
      });

      // Phòng đã được khóa trống và xác nhận đặt thành công -> tự động chuyển sang đang check-in / đang sử dụng
      await tx.phong.updateMany({
        where: { id_phong: { in: roomBigIds } },
        data: { trang_thai_phong: 'DANG_SU_DUNG' },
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

    const { vendor_user_id: _vendor_user_id, ...safeDetail } = detail;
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

    const { vendor_user_id: _vendor_user_id, ...safeDetail } = detail;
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
        Number(booking.id_nguoidung) !== Number(req.user.id_nguoidung)
      ) {
        const err = new Error('Bạn không có quyền hủy đơn đặt phòng này.');
        err.statusCode = 403;
        throw err;
      }

      const currentStatus = String(booking.trang_thai_don).toUpperCase();
      if (!['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN'].includes(currentStatus)) {
        const err = new Error(`Không thể hủy đơn đang ở trạng thái "${formatStatusLabel(currentStatus)}".`);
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

      // Tự động giải phóng trạng thái phòng về TRONG nếu không còn đơn DA_CHECKIN nào khác
      const bookedRoomIds = (booking.chi_tiet_dat_phong || []).map((c) => c.id_phong);
      if (bookedRoomIds.length > 0) {
        const stillBusy = await tx.chi_tiet_dat_phong.findMany({
          where: {
            id_phong: { in: bookedRoomIds },
            id_dondat: { not: bookingId },
            don_dat_phong: { trang_thai_don: 'DA_CHECKIN' },
          },
          select: { id_phong: true },
        });
        const stillBusySet = new Set(stillBusy.map((x) => String(x.id_phong)));
        const freeRoomIds = bookedRoomIds.filter((id) => !stillBusySet.has(String(id)));
        if (freeRoomIds.length > 0) {
          await tx.phong.updateMany({
            where: { id_phong: { in: freeRoomIds }, trang_thai_phong: 'DANG_SU_DUNG' },
            data: { trang_thai_phong: 'TRONG' },
          });
        }
      }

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

module.exports = {
  summarizeBookingPayments,
  createBooking,
  listMyBookings,
  getBookingById,
  cancelBooking,
};

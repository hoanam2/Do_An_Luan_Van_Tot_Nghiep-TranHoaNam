const { prisma } = require('../../shared/config/prisma');
const { ROLES, ALLOWED_ROOM_STATUSES, formatStatusLabel } = require('../../shared/constants');
const {
  buildAvailableRoomFilter,
  validateDateRange,
  validateHourlySlot,
  getEffectiveHourlyPrice,
  hasBookingTimeOverlap,
  getOverdueCheckoutInfo,
} = require('../../shared/utils/helpers');
const { assertHotelOwnership } = require('./hotel.controller.js');

const assertRoomTypeOwnership = async (roomTypeId, user) => {
  const row = await prisma.loai_phong.findUnique({
    where: { id_loaiphong: BigInt(roomTypeId) },
    include: { khach_san: { include: { ho_so_ncc: true } } },
  });

  if (!row) {
    const err = new Error('Không tìm thấy loại phòng.');
    err.statusCode = 404;
    throw err;
  }

  if (
    user.vai_tro !== ROLES.ADMIN &&
    Number(row.khach_san.ho_so_ncc.id_nguoidung) !== Number(user.id_nguoidung)
  ) {
    const err = new Error('Bạn không có quyền thao tác trên loại phòng này.');
    err.statusCode = 403;
    throw err;
  }
  return row;
};

const assertRoomOwnership = async (roomId, user) => {
  const row = await prisma.phong.findUnique({
    where: { id_phong: BigInt(roomId) },
    include: { loai_phong: { include: { khach_san: { include: { ho_so_ncc: true } } } } },
  });

  if (!row) {
    const err = new Error('Không tìm thấy phòng.');
    err.statusCode = 404;
    throw err;
  }

  if (
    user.vai_tro !== ROLES.ADMIN &&
    Number(row.loai_phong.khach_san.ho_so_ncc.id_nguoidung) !== Number(user.id_nguoidung)
  ) {
    const err = new Error('Bạn không có quyền thao tác trên phòng này.');
    err.statusCode = 403;
    throw err;
  }
  return row;
};

const assertServiceOwnership = async (serviceId, user) => {
  const row = await prisma.dich_vu.findUnique({
    where: { id_dichvu: BigInt(serviceId) },
    include: { khach_san: { include: { ho_so_ncc: true } } },
  });

  if (!row) {
    const err = new Error('Không tìm thấy dịch vụ.');
    err.statusCode = 404;
    throw err;
  }

  if (
    user.vai_tro !== ROLES.ADMIN &&
    Number(row.khach_san.ho_so_ncc.id_nguoidung) !== Number(user.id_nguoidung)
  ) {
    const err = new Error('Bạn không có quyền thao tác trên dịch vụ này.');
    err.statusCode = 403;
    throw err;
  }
  return row;
};

// ============================================
// LOẠI PHÒNG (loai_phong)
// ============================================

const listRoomTypesByHotel = async (req, res, next) => {
  try {
    const hotelId = BigInt(req.params.hotelId);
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
      const dateErr = validateDateRange(ngay_nhan_phong, ngay_tra_phong, { forbidPast: true });
      if (dateErr) {
        return res.status(400).json({ success: false, message: dateErr });
      }
      requestedInterval = {
        loai_dat_phong: 'THEO_DEM',
        ngay_nhan_phong,
        ngay_tra_phong,
      };
    }

    const roomTypes = await prisma.loai_phong.findMany({
      where: { id_khachsan: hotelId },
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
    });

    return res.status(200).json({
      success: true,
      data: roomTypes.map((r) => {
        const availCount = requestedInterval
          ? r.phong.filter(
              (p) =>
                !(p.chi_tiet_dat_phong || []).some((ct) =>
                  hasBookingTimeOverlap(ct.don_dat_phong, requestedInterval)
                )
            ).length
          : r.phong.length;

        return {
          id_loaiphong: Number(r.id_loaiphong),
          id_khachsan: Number(r.id_khachsan),
          ten_loaiphong: r.ten_loaiphong,
          suc_chua: r.suc_chua,
          gia_moi_dem: Number(r.gia_moi_dem),
          gia_theo_gio: r.gia_theo_gio !== null ? Number(r.gia_theo_gio) : null,
          gia_theo_gio_hieu_luc: getEffectiveHourlyPrice(r),
          dien_tich: r.dien_tich,
          mo_ta_lp: r.mo_ta_lp,
          tong_so_phong: r._count.phong,
          so_phong_trong: availCount,
        };
      }),
    });
  } catch (error) {
    return next(error);
  }
};

const createRoomType = async (req, res, next) => {
  try {
    const hotelId = Number(req.params.hotelId);
    await assertHotelOwnership(hotelId, req.user);

    const {
      ten_loaiphong,
      suc_chua,
      gia_moi_dem,
      gia_theo_gio = null,
      dien_tich = null,
      mo_ta_lp = null,
    } = req.body;
    if (!String(ten_loaiphong || '').trim() || suc_chua === undefined || gia_moi_dem === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: ten_loaiphong, suc_chua, gia_moi_dem.',
      });
    }
    if (!Number.isInteger(Number(suc_chua)) || Number(suc_chua) <= 0) {
      return res.status(400).json({ success: false, message: 'suc_chua phải là số nguyên lớn hơn 0.' });
    }
    if (!Number.isFinite(Number(gia_moi_dem)) || Number(gia_moi_dem) < 0) {
      return res.status(400).json({ success: false, message: 'gia_moi_dem phải >= 0.' });
    }
    if (
      gia_theo_gio !== null &&
      gia_theo_gio !== undefined &&
      gia_theo_gio !== '' &&
      (!Number.isFinite(Number(gia_theo_gio)) || Number(gia_theo_gio) < 0)
    ) {
      return res.status(400).json({ success: false, message: 'gia_theo_gio phải >= 0.' });
    }

    const created = await prisma.loai_phong.create({
      data: {
        id_khachsan: BigInt(hotelId),
        ten_loaiphong: String(ten_loaiphong).trim(),
        suc_chua: Number(suc_chua),
        gia_moi_dem: Number(gia_moi_dem),
        gia_theo_gio:
          gia_theo_gio !== null && gia_theo_gio !== undefined && gia_theo_gio !== ''
            ? Number(gia_theo_gio)
            : null,
        dien_tich: dien_tich !== null && dien_tich !== '' ? Number(dien_tich) : null,
        mo_ta_lp,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm loại phòng thành công.',
      data: {
        ...created,
        id_loaiphong: Number(created.id_loaiphong),
        id_khachsan: Number(created.id_khachsan),
        gia_moi_dem: Number(created.gia_moi_dem),
        gia_theo_gio: created.gia_theo_gio !== null ? Number(created.gia_theo_gio) : null,
        gia_theo_gio_hieu_luc: getEffectiveHourlyPrice(created),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const updateRoomType = async (req, res, next) => {
  try {
    const roomTypeId = Number(req.params.id);
    const current = await assertRoomTypeOwnership(roomTypeId, req.user);
    const { ten_loaiphong, suc_chua, gia_moi_dem, gia_theo_gio, dien_tich, mo_ta_lp } = req.body;

    if (suc_chua !== undefined && (!Number.isInteger(Number(suc_chua)) || Number(suc_chua) <= 0)) {
      return res.status(400).json({ success: false, message: 'suc_chua phải là số nguyên lớn hơn 0.' });
    }
    if (gia_moi_dem !== undefined && (!Number.isFinite(Number(gia_moi_dem)) || Number(gia_moi_dem) < 0)) {
      return res.status(400).json({ success: false, message: 'gia_moi_dem phải >= 0.' });
    }
    if (
      gia_theo_gio !== undefined &&
      gia_theo_gio !== null &&
      gia_theo_gio !== '' &&
      (!Number.isFinite(Number(gia_theo_gio)) || Number(gia_theo_gio) < 0)
    ) {
      return res.status(400).json({ success: false, message: 'gia_theo_gio phải >= 0.' });
    }

    const updated = await prisma.loai_phong.update({
      where: { id_loaiphong: BigInt(roomTypeId) },
      data: {
        ten_loaiphong: ten_loaiphong !== undefined ? String(ten_loaiphong).trim() : current.ten_loaiphong,
        suc_chua: suc_chua !== undefined ? Number(suc_chua) : current.suc_chua,
        gia_moi_dem: gia_moi_dem !== undefined ? Number(gia_moi_dem) : Number(current.gia_moi_dem),
        gia_theo_gio:
          gia_theo_gio !== undefined
            ? gia_theo_gio === null || gia_theo_gio === ''
              ? null
              : Number(gia_theo_gio)
            : current.gia_theo_gio,
        dien_tich:
          dien_tich !== undefined
            ? dien_tich === null || dien_tich === ''
              ? null
              : Number(dien_tich)
            : current.dien_tich,
        mo_ta_lp: mo_ta_lp !== undefined ? mo_ta_lp : current.mo_ta_lp,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật loại phòng thành công.',
      data: {
        ...updated,
        id_loaiphong: Number(updated.id_loaiphong),
        id_khachsan: Number(updated.id_khachsan),
        gia_moi_dem: Number(updated.gia_moi_dem),
        gia_theo_gio: updated.gia_theo_gio !== null ? Number(updated.gia_theo_gio) : null,
        gia_theo_gio_hieu_luc: getEffectiveHourlyPrice(updated),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const deleteRoomType = async (req, res, next) => {
  try {
    const roomTypeId = Number(req.params.id);
    await assertRoomTypeOwnership(roomTypeId, req.user);
    await prisma.loai_phong.delete({ where: { id_loaiphong: BigInt(roomTypeId) } });
    return res.status(200).json({ success: true, message: 'Xóa loại phòng thành công.' });
  } catch (error) {
    return next(error);
  }
};

// ============================================
// PHÒNG CỤ THỂ (phong)
// ============================================

const listRoomsByType = async (req, res, next) => {
  try {
    const roomTypeId = BigInt(req.params.roomTypeId);
    const {
      trang_thai_phong,
      ngay_nhan_phong,
      ngay_tra_phong,
      loai_dat_phong = 'THEO_DEM',
      gio_nhan_phong,
      so_gio,
    } = req.query;

    const where = { id_loaiphong: roomTypeId };
    if (trang_thai_phong) {
      where.trang_thai_phong = { equals: String(trang_thai_phong).trim(), mode: 'insensitive' };
    }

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
      where.trang_thai_phong = { notIn: ['BAO_TRI', 'TAM_NGUNG'] };
    } else if (ngay_nhan_phong && ngay_tra_phong) {
      const dateErr = validateDateRange(ngay_nhan_phong, ngay_tra_phong, { forbidPast: true });
      if (dateErr) {
        return res.status(400).json({ success: false, message: dateErr });
      }
      requestedInterval = {
        loai_dat_phong: 'THEO_DEM',
        ngay_nhan_phong,
        ngay_tra_phong,
      };
      where.trang_thai_phong = { notIn: ['BAO_TRI', 'TAM_NGUNG'] };
    }

    const rows = await prisma.phong.findMany({
      where,
      include: requestedInterval
        ? {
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
          }
        : {
            chi_tiet_dat_phong: {
              where: {
                don_dat_phong: { trang_thai_don: 'DA_CHECKIN' },
              },
              include: {
                don_dat_phong: {
                  include: { nguoi_dung: { select: { ho_ten: true } } },
                },
              },
            },
          },
      orderBy: [{ tang: 'asc' }, { so_phong: 'asc' }],
    });

    const availableRows = requestedInterval
      ? rows.filter(
          (r) =>
            !(r.chi_tiet_dat_phong || []).some((ct) =>
              hasBookingTimeOverlap(ct.don_dat_phong, requestedInterval)
            )
        )
      : rows;

    return res.status(200).json({
      success: true,
      data: availableRows.map((r) => {
        const activeDetail = !requestedInterval
          ? (r.chi_tiet_dat_phong || [])
              .map((ct) => ct.don_dat_phong)
              .sort((a, b) => Number(b.id_dondat) - Number(a.id_dondat))[0] || null
          : null;
        const overdueInfo = activeDetail ? getOverdueCheckoutInfo(activeDetail) : { qua_han_checkout: false, so_ngay_qua_han: 0 };
        const baseStatus = String(r.trang_thai_phong || 'TRONG').toUpperCase();
        let liveStatus = baseStatus;
        if (overdueInfo.qua_han_checkout) {
          liveStatus = 'QUA_HAN_TRA_PHONG';
        } else if (activeDetail || baseStatus === 'DANG_SU_DUNG') {
          liveStatus = 'DANG_CHECKIN';
        }

        return {
          id_phong: Number(r.id_phong),
          id_loaiphong: Number(r.id_loaiphong),
          so_phong: r.so_phong,
          tang: r.tang,
          trang_thai_phong: r.trang_thai_phong,
          tinh_trang_thuc_te: liveStatus,
          qua_han_checkout: overdueInfo.qua_han_checkout,
          so_ngay_qua_han: overdueInfo.so_ngay_qua_han,
          active_booking: activeDetail
            ? {
                id_dondat: Number(activeDetail.id_dondat),
                khach_ho_ten: activeDetail.nguoi_dung?.ho_ten || 'Khách hàng',
                ngay_nhan_phong: activeDetail.ngay_nhan_phong,
                ngay_tra_phong: activeDetail.ngay_tra_phong,
                loai_dat_phong: activeDetail.loai_dat_phong || 'THEO_DEM',
                gio_nhan_phong: activeDetail.gio_nhan_phong || null,
                gio_tra_phong: activeDetail.gio_tra_phong || null,
              }
            : null,
          ghi_chu: r.ghi_chu,
        };
      }),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Kiểm tra chống trùng số phòng trong cùng một khách sạn (áp dụng cho mọi tầng & mọi loại phòng).
 * Cho phép nhiều loại phòng khác nhau nằm trên cùng 1 tầng (VD: 101-103 loại 1, 104 loại 2; 201-203 loại 1, 204 loại 2).
 */
const validateFloorAndRoomNumbers = async (hotelId, _roomTypeId, items, excludeRoomId = null) => {
  const existingRooms = await prisma.phong.findMany({
    where: {
      loai_phong: { id_khachsan: BigInt(hotelId) },
      ...(excludeRoomId ? { id_phong: { not: BigInt(excludeRoomId) } } : {}),
    },
    include: {
      loai_phong: { select: { id_loaiphong: true, ten_loaiphong: true } },
    },
  });

  const existingNumberMap = new Map();
  for (const r of existingRooms) {
    const key = String(r.so_phong || '').trim().toLowerCase();
    existingNumberMap.set(key, r.loai_phong?.ten_loaiphong || 'loại phòng khác');
  }

  const seenInBatch = new Set();
  for (const item of items) {
    const numStr = String(item.so_phong || '').trim();
    const numKey = numStr.toLowerCase();
    if (seenInBatch.has(numKey)) {
      return {
        valid: false,
        status: 400,
        message: `Số phòng "${numStr}" bị lặp trong danh sách gửi lên.`,
      };
    }
    seenInBatch.add(numKey);

    if (existingNumberMap.has(numKey)) {
      return {
        valid: false,
        status: 409,
        message: `Số phòng "${numStr}" đã tồn tại trong khách sạn (thuộc "${existingNumberMap.get(numKey)}"). Vui lòng chọn số phòng khác.`,
      };
    }
  }

  return { valid: true };
};

const createRooms = async (req, res, next) => {
  try {
    const roomTypeId = Number(req.params.roomTypeId);
    const roomTypeRow = await assertRoomTypeOwnership(roomTypeId, req.user);

    const items = Array.isArray(req.body.rooms)
      ? req.body.rooms
      : [
          {
            so_phong: req.body.so_phong,
            tang: req.body.tang,
            trang_thai_phong: req.body.trang_thai_phong,
            ghi_chu: req.body.ghi_chu,
          },
        ];

    if (items.length === 0) {
      return res.status(400).json({ success: false, message: 'Danh sách phòng cần tạo không được trống.' });
    }

    for (const item of items) {
      if (!String(item.so_phong || '').trim()) {
        return res.status(400).json({ success: false, message: 'Mỗi phòng bắt buộc phải có số phòng.' });
      }
      if (
        item.trang_thai_phong &&
        !ALLOWED_ROOM_STATUSES.includes(String(item.trang_thai_phong).trim().toUpperCase())
      ) {
        return res.status(400).json({
          success: false,
          message: 'Trạng thái phòng không hợp lệ.',
        });
      }
    }

    const floorCheck = await validateFloorAndRoomNumbers(
      Number(roomTypeRow.id_khachsan),
      roomTypeId,
      items
    );
    if (!floorCheck.valid) {
      return res.status(floorCheck.status).json({
        success: false,
        message: floorCheck.message,
      });
    }

    const createdRooms = await prisma.$transaction(
      items.map((item) =>
        prisma.phong.create({
          data: {
            id_loaiphong: BigInt(roomTypeId),
            so_phong: String(item.so_phong).trim(),
            tang: item.tang !== undefined && item.tang !== null && item.tang !== '' ? Number(item.tang) : null,
            trang_thai_phong: item.trang_thai_phong
              ? String(item.trang_thai_phong).trim().toUpperCase()
              : 'TRONG',
            ghi_chu: item.ghi_chu || null,
          },
        })
      )
    );

    const formatted = createdRooms.map((r) => ({
      ...r,
      id_phong: Number(r.id_phong),
      id_loaiphong: Number(r.id_loaiphong),
    }));

    return res.status(201).json({
      success: true,
      message: `Đã tạo thành công ${formatted.length} phòng.`,
      data: formatted.length === 1 ? formatted[0] : formatted,
    });
  } catch (error) {
    return next(error);
  }
};

const updateRoom = async (req, res, next) => {
  try {
    const roomId = Number(req.params.id);
    const current = await assertRoomOwnership(roomId, req.user);
    const { id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu } = req.body;

    const nextStatus =
      trang_thai_phong !== undefined
        ? String(trang_thai_phong).trim().toUpperCase()
        : current.trang_thai_phong;

    if (!ALLOWED_ROOM_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái phòng không hợp lệ.',
      });
    }

    let nextRoomTypeId = current.id_loaiphong;
    let movedToTypeName = null;
    if (id_loaiphong !== undefined && Number(id_loaiphong) !== Number(current.id_loaiphong)) {
      const targetRt = await prisma.loai_phong.findUnique({
        where: { id_loaiphong: BigInt(id_loaiphong) },
      });
      if (!targetRt || Number(targetRt.id_khachsan) !== Number(current.loai_phong.id_khachsan)) {
        return res.status(400).json({
          success: false,
          message: 'Loại phòng đích không hợp lệ hoặc không thuộc cùng khách sạn.',
        });
      }

      const activeCheckinCount = await prisma.chi_tiet_dat_phong.count({
        where: {
          id_phong: BigInt(roomId),
          don_dat_phong: { trang_thai_don: 'DA_CHECKIN' },
        },
      });
      if (activeCheckinCount > 0) {
        return res.status(409).json({
          success: false,
          message: `Phòng ${current.so_phong} đang có khách lưu trú, vui lòng hoàn thành trả phòng trước khi chuyển loại phòng.`,
        });
      }

      nextRoomTypeId = targetRt.id_loaiphong;
      movedToTypeName = targetRt.ten_loaiphong;
    }

    const nextRoomNumber = so_phong !== undefined ? String(so_phong).trim() : current.so_phong;
    if (!nextRoomNumber) {
      return res.status(400).json({ success: false, message: 'Số phòng không được để trống.' });
    }
    if (nextRoomNumber.toLowerCase() !== String(current.so_phong || '').trim().toLowerCase()) {
      const dupCheck = await validateFloorAndRoomNumbers(
        Number(current.loai_phong.id_khachsan),
        Number(nextRoomTypeId),
        [{ so_phong: nextRoomNumber, tang }],
        roomId
      );
      if (!dupCheck.valid) {
        return res.status(dupCheck.status).json({ success: false, message: dupCheck.message });
      }
    }

    const updated = await prisma.phong.update({
      where: { id_phong: BigInt(roomId) },
      data: {
        id_loaiphong: nextRoomTypeId,
        so_phong: nextRoomNumber,
        tang: tang !== undefined ? (tang === null || tang === '' ? null : Number(tang)) : current.tang,
        trang_thai_phong: nextStatus,
        ghi_chu: ghi_chu !== undefined ? ghi_chu : current.ghi_chu,
      },
    });

    return res.status(200).json({
      success: true,
      message: movedToTypeName
        ? `Đã chuyển Phòng ${updated.so_phong} sang loại "${movedToTypeName}".`
        : 'Cập nhật phòng thành công.',
      data: {
        ...updated,
        id_phong: Number(updated.id_phong),
        id_loaiphong: Number(updated.id_loaiphong),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const updateRoomStatus = async (req, res, next) => {
  try {
    const roomId = Number(req.params.id);
    await assertRoomOwnership(roomId, req.user);

    const nextStatus = String(req.body.trang_thai_phong || '').trim().toUpperCase();
    if (!ALLOWED_ROOM_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái phòng không hợp lệ.',
      });
    }

    const updated = await prisma.phong.update({
      where: { id_phong: BigInt(roomId) },
      data: { trang_thai_phong: nextStatus },
    });

    return res.status(200).json({
      success: true,
      message: `Đã chuyển trạng thái phòng sang "${formatStatusLabel(nextStatus)}".`,
      data: {
        ...updated,
        id_phong: Number(updated.id_phong),
        id_loaiphong: Number(updated.id_loaiphong),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const deleteRoom = async (req, res, next) => {
  try {
    const roomId = Number(req.params.id);
    await assertRoomOwnership(roomId, req.user);
    await prisma.phong.delete({ where: { id_phong: BigInt(roomId) } });
    return res.status(200).json({ success: true, message: 'Xóa phòng thành công.' });
  } catch (error) {
    return next(error);
  }
};

// ============================================
// DỊCH VỤ KHÁCH SẠN (dich_vu)
// ============================================

const listServicesByHotel = async (req, res, next) => {
  try {
    const hotelId = BigInt(req.params.hotelId);
    const rows = await prisma.dich_vu.findMany({
      where: { id_khachsan: hotelId },
      orderBy: { id_dichvu: 'asc' },
    });

    return res.status(200).json({
      success: true,
      data: rows.map((r) => ({
        ...r,
        id_dichvu: Number(r.id_dichvu),
        id_khachsan: Number(r.id_khachsan),
        gia_dichvu: Number(r.gia_dichvu),
      })),
    });
  } catch (error) {
    return next(error);
  }
};

const createService = async (req, res, next) => {
  try {
    const hotelId = Number(req.params.hotelId);
    await assertHotelOwnership(hotelId, req.user);

    const { ten_dichvu, gia_dichvu, don_vi_tinh } = req.body;
    if (
      !String(ten_dichvu || '').trim() ||
      gia_dichvu === undefined ||
      !String(don_vi_tinh || '').trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng cung cấp đầy đủ: ten_dichvu, gia_dichvu, don_vi_tinh.',
      });
    }
    if (!Number.isFinite(Number(gia_dichvu)) || Number(gia_dichvu) < 0) {
      return res.status(400).json({ success: false, message: 'gia_dichvu phải >= 0.' });
    }

    const created = await prisma.dich_vu.create({
      data: {
        id_khachsan: BigInt(hotelId),
        ten_dichvu: String(ten_dichvu).trim(),
        gia_dichvu: Number(gia_dichvu),
        don_vi_tinh: String(don_vi_tinh).trim(),
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm dịch vụ thành công.',
      data: {
        ...created,
        id_dichvu: Number(created.id_dichvu),
        id_khachsan: Number(created.id_khachsan),
        gia_dichvu: Number(created.gia_dichvu),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const updateService = async (req, res, next) => {
  try {
    const serviceId = Number(req.params.id);
    const current = await assertServiceOwnership(serviceId, req.user);
    const { ten_dichvu, gia_dichvu, don_vi_tinh } = req.body;

    if (gia_dichvu !== undefined && (!Number.isFinite(Number(gia_dichvu)) || Number(gia_dichvu) < 0)) {
      return res.status(400).json({ success: false, message: 'gia_dichvu phải >= 0.' });
    }

    const updated = await prisma.dich_vu.update({
      where: { id_dichvu: BigInt(serviceId) },
      data: {
        ten_dichvu: ten_dichvu !== undefined ? String(ten_dichvu).trim() : current.ten_dichvu,
        gia_dichvu: gia_dichvu !== undefined ? Number(gia_dichvu) : Number(current.gia_dichvu),
        don_vi_tinh: don_vi_tinh !== undefined ? String(don_vi_tinh).trim() : current.don_vi_tinh,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật dịch vụ thành công.',
      data: {
        ...updated,
        id_dichvu: Number(updated.id_dichvu),
        id_khachsan: Number(updated.id_khachsan),
        gia_dichvu: Number(updated.gia_dichvu),
      },
    });
  } catch (error) {
    return next(error);
  }
};

const deleteService = async (req, res, next) => {
  try {
    const serviceId = Number(req.params.id);
    await assertServiceOwnership(serviceId, req.user);
    await prisma.dich_vu.delete({ where: { id_dichvu: BigInt(serviceId) } });
    return res.status(200).json({ success: true, message: 'Xóa dịch vụ thành công.' });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  buildAvailableRoomFilter,
  listRoomTypesByHotel,
  createRoomType,
  updateRoomType,
  deleteRoomType,
  listRoomsByType,
  createRooms,
  updateRoom,
  updateRoomStatus,
  deleteRoom,
  listServicesByHotel,
  createService,
  updateService,
  deleteService,
};

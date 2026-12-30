const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const {
  DATE_REGEX,
  TIME_REGEX,
  HOURLY_MIN_HOURS,
  HOURLY_MAX_HOURS,
} = require('../constants/validation');
const { toIsoDate } = require('../config/prisma');

dayjs.extend(utc);
dayjs.extend(timezone);

const VN_TZ = 'Asia/Ho_Chi_Minh';
const CLEANING_BUFFER_MINUTES = 30; // Thời gian đệm vệ sinh/dọn phòng giữa 2 đơn theo giờ
const CLEANING_BUFFER_MS = CLEANING_BUFFER_MINUTES * 60 * 1000;

/**
 * Lấy ngày và giờ hiện tại chuẩn theo múi giờ Việt Nam (Asia/Ho_Chi_Minh) nhờ thư viện dayjs.
 */
const getVietnamNow = () => {
  const vn = dayjs().tz(VN_TZ);
  const hours = vn.hour();
  const minutes = vn.minute();
  return {
    todayStr: vn.format('YYYY-MM-DD'),
    hours,
    minutes,
    currentMinutes: hours * 60 + minutes,
    currentTimeStr: vn.format('HH:mm'),
  };
};

const parseTimeToMinutes = (timeStr) => {
  if (!TIME_REGEX.test(String(timeStr || ''))) return null;
  const [h, m] = String(timeStr).split(':').map(Number);
  return h * 60 + m;
};

const formatMinutesToTime = (totalMinutes) => {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const calculateNights = (checkInStr, checkOutStr) => {
  const start = dayjs.utc(checkInStr, 'YYYY-MM-DD').startOf('day');
  const end = dayjs.utc(checkOutStr, 'YYYY-MM-DD').startOf('day');
  return end.diff(start, 'day');
};

/**
 * Quy đổi đơn đặt phòng (THEO_DEM hoặc THEO_GIO) thành khoảng [startMs, endMs) theo giờ Việt Nam
 * để kiểm tra giao thoa lịch chính xác giữa đơn qua đêm và đơn theo giờ.
 */
const getBookingIntervalMs = ({
  loai_dat_phong = 'THEO_DEM',
  ngay_nhan_phong,
  ngay_tra_phong,
  gio_nhan_phong = null,
  gio_tra_phong = null,
}) => {
  const mode = String(loai_dat_phong || 'THEO_DEM').toUpperCase();
  const inStr = toIsoDate(ngay_nhan_phong);
  const outStr = toIsoDate(ngay_tra_phong || ngay_nhan_phong);
  if (!inStr || !outStr) return null;

  if (mode === 'THEO_GIO') {
    const startTime = TIME_REGEX.test(String(gio_nhan_phong || '')) ? gio_nhan_phong : '00:00';
    const endTime = TIME_REGEX.test(String(gio_tra_phong || '')) ? gio_tra_phong : '23:59';
    return {
      startMs: dayjs.tz(`${inStr} ${startTime}`, VN_TZ).valueOf(),
      endMs: dayjs.tz(`${outStr} ${endTime}`, VN_TZ).valueOf(),
    };
  }

  return {
    startMs: dayjs.tz(`${inStr} 14:00`, VN_TZ).valueOf(),
    endMs: dayjs.tz(`${outStr} 12:00`, VN_TZ).valueOf(),
  };
};

const hasBookingTimeOverlap = (bookingA, bookingB) => {
  const a = getBookingIntervalMs(bookingA);
  const b = getBookingIntervalMs(bookingB);
  if (!a || !b) return false;

  // Đơn THEO_GIO cộng thêm 30 phút đệm vệ sinh sau khi trả phòng;
  // đơn THEO_DEM đã có sẵn 2 tiếng dọn phòng (12:00 -> 14:00).
  const modeA = String(bookingA?.loai_dat_phong || 'THEO_DEM').toUpperCase();
  const modeB = String(bookingB?.loai_dat_phong || 'THEO_DEM').toUpperCase();
  const endA = a.endMs + (modeA === 'THEO_GIO' ? CLEANING_BUFFER_MS : 0);
  const endB = b.endMs + (modeB === 'THEO_GIO' ? CLEANING_BUFFER_MS : 0);

  return a.startMs < endB && endA > b.startMs;
};

/**
 * Kiểm tra hợp lệ khung đặt phòng theo giờ (chặn quá khứ cả ngày lẫn giờ hôm nay).
 */
const validateHourlySlot = (
  dateStr,
  startTimeStr,
  hoursInput,
  { forbidPast = true, openMinutes = 9 * 60, closeMinutes = 22 * 60 } = {}
) => {
  if (!DATE_REGEX.test(String(dateStr || ''))) {
    return { valid: false, message: 'Ngày nhận phòng không đúng định dạng (YYYY-MM-DD).' };
  }
  const startMinutes = parseTimeToMinutes(startTimeStr);
  if (startMinutes === null) {
    return { valid: false, message: 'gio_nhan_phong phải theo định dạng HH:MM (VD: 14:00).' };
  }
  const hours = Number(hoursInput);
  if (!Number.isInteger(hours) || hours < HOURLY_MIN_HOURS || hours > HOURLY_MAX_HOURS) {
    return {
      valid: false,
      message: `Số giờ đặt phòng (so_gio) phải là số nguyên từ ${HOURLY_MIN_HOURS} đến ${HOURLY_MAX_HOURS} giờ.`,
    };
  }
  const endMinutes = startMinutes + hours * 60;
  if (startMinutes < openMinutes || endMinutes > closeMinutes) {
    const openStr = formatMinutesToTime(openMinutes);
    const closeStr = formatMinutesToTime(closeMinutes);
    return {
      valid: false,
      message: `Đặt phòng theo giờ chỉ áp dụng trong khung giờ hoạt động ${openStr} – ${closeStr} của khách sạn. Vui lòng chọn giờ nhận từ ${openStr} và trả phòng muộn nhất lúc ${closeStr}.`,
    };
  }

  if (forbidPast) {
    const vnNow = getVietnamNow();
    if (dateStr < vnNow.todayStr) {
      return {
        valid: false,
        message: 'Không thể đặt phòng cho ngày trong quá khứ. Vui lòng chọn từ hôm nay trở đi.',
      };
    }
    if (dateStr === vnNow.todayStr && startMinutes < vnNow.currentMinutes) {
      return {
        valid: false,
        message: `Không thể đặt khung giờ đã trôi qua trong hôm nay (hiện tại là ${vnNow.currentTimeStr}). Vui lòng chọn giờ nhận phòng từ hiện tại trở đi.`,
      };
    }
  }

  return {
    valid: true,
    hours,
    gio_nhan_phong: formatMinutesToTime(startMinutes),
    gio_tra_phong: formatMinutesToTime(endMinutes),
  };
};

const validateDateRange = (checkIn, checkOut, { forbidPast = false } = {}) => {
  if (!checkIn && !checkOut) return null;
  if (!checkIn || !checkOut) {
    return 'Vui lòng cung cấp đầy đủ cả ngay_nhan_phong và ngay_tra_phong (YYYY-MM-DD).';
  }
  if (!DATE_REGEX.test(checkIn) || !DATE_REGEX.test(checkOut)) {
    return 'Định dạng ngày phải là YYYY-MM-DD.';
  }
  if (forbidPast) {
    const { todayStr } = getVietnamNow();
    if (checkIn < todayStr) {
      return 'Không thể đặt phòng cho ngày trong quá khứ (ngày nhận phòng phải từ hôm nay trở đi).';
    }
  }
  if (calculateNights(checkIn, checkOut) <= 0) {
    return 'ngay_tra_phong phải lớn hơn ngay_nhan_phong.';
  }
  return null;
};

const isEligibleToReview = (booking) => {
  const st = String(booking.trang_thai_don || '').toUpperCase();
  if (st === 'HOAN_THANH') return true;
  if (['DA_XAC_NHAN', 'DA_CHECKIN'].includes(st)) {
    const { todayStr } = getVietnamNow();
    return toIsoDate(booking.ngay_tra_phong) <= todayStr;
  }
  return false;
};

/**
 * Kiểm tra đơn đang lưu trú (DA_CHECKIN) đã quá giờ/ngày trả phòng nhưng chưa Check-out hay chưa.
 */
const getOverdueCheckoutInfo = (booking) => {
  const st = String(booking?.trang_thai_don || '').toUpperCase();
  if (st !== 'DA_CHECKIN') {
    return { qua_han_checkout: false, so_ngay_qua_han: 0 };
  }

  const checkOutStr = toIsoDate(booking?.ngay_tra_phong);
  if (!checkOutStr) {
    return { qua_han_checkout: false, so_ngay_qua_han: 0 };
  }

  const vnNow = getVietnamNow();
  const mode = String(booking?.loai_dat_phong || 'THEO_DEM').toUpperCase();

  if (checkOutStr < vnNow.todayStr) {
    return {
      qua_han_checkout: true,
      so_ngay_qua_han: Math.max(1, calculateNights(checkOutStr, vnNow.todayStr)),
    };
  }

  if (checkOutStr === vnNow.todayStr) {
    if (mode === 'THEO_GIO' && booking?.gio_tra_phong) {
      const outMinutes = parseTimeToMinutes(booking.gio_tra_phong);
      if (outMinutes !== null && vnNow.currentMinutes >= outMinutes) {
        return { qua_han_checkout: true, so_ngay_qua_han: 0 };
      }
      return { qua_han_checkout: false, so_ngay_qua_han: 0 };
    }
    if (vnNow.hours >= 12) {
      return { qua_han_checkout: true, so_ngay_qua_han: 0 };
    }
  }

  return { qua_han_checkout: false, so_ngay_qua_han: 0 };
};

module.exports = {
  VN_TZ,
  getVietnamNow,
  parseTimeToMinutes,
  formatMinutesToTime,
  calculateNights,
  getBookingIntervalMs,
  hasBookingTimeOverlap,
  validateHourlySlot,
  validateDateRange,
  isEligibleToReview,
  getOverdueCheckoutInfo,
};

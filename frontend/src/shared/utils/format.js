import { CITY_HOTEL_PHOTOS, RESORT_HOTEL_PHOTOS } from '../data/hotelPhotos';

export {
  DEFAULT_HOURLY_OPEN_HOUR,
  DEFAULT_HOURLY_CLOSE_HOUR,
  HOURLY_START_SLOTS,
  HOURLY_DURATION_OPTIONS,
  toLocalDateStr,
  getTodayDateStr,
  getNextDayStr,
  getDefaultDates,
  formatDate,
  formatDayMonth,
  getDefaultHourlySlot,
  computeHourlyCheckoutTime,
  calculateNights,
  isHourlySlotInPast,
  isHourlySlotOutsideHours,
} from './dateTime';

export const formatCurrency = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
};

/** Định dạng số nguyên kèm dấu phẩy ngăn cách hàng nghìn cho ô nhập giá tiền (VD: 700000 -> "700,000") */
export const formatNumberWithCommas = (val) => {
  if (val === '' || val === null || val === undefined) return '';
  const digits = String(val).replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('en-US');
};

/** Lọc bỏ dấu phẩy/ký tự không phải số khi người dùng gõ vào ô giá tiền (VD: "700,000" -> "700000") */
export const parseNumberInput = (raw) => String(raw || '').replace(/[^\d]/g, '');

export const getEffectiveHourlyPrice = (roomType) => {
  const explicit = Number(roomType?.gia_theo_gio_hieu_luc || roomType?.gia_theo_gio);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const nightly = Number(roomType?.gia_moi_dem) || 0;
  return Math.max(50000, Math.round((nightly * 0.25) / 10000) * 10000);
};

const STATUS_LABELS = {
  CHO_XAC_NHAN: { label: 'Chờ xác nhận', cls: 'badge-warn' },
  DA_XAC_NHAN: { label: 'Đã xác nhận', cls: 'badge-info' },
  DA_CHECKIN: { label: 'Đang lưu trú', cls: 'badge-primary' },
  HOAN_THANH: { label: 'Hoàn thành', cls: 'badge-success' },
  DA_HUY: { label: 'Đã hủy', cls: 'badge-danger' },
  TU_CHOI: { label: 'Từ chối', cls: 'badge-danger' },
  CHO_DUYET: { label: 'Chờ duyệt', cls: 'badge-warn' },
  DA_DUYET: { label: 'Đã duyệt', cls: 'badge-success' },
  AN: { label: 'Đang ẩn', cls: 'badge-muted' },
  CHO_THANH_TOAN: { label: 'Chờ thanh toán', cls: 'badge-warn' },
  DA_THANH_TOAN: { label: 'Đã thanh toán', cls: 'badge-success' },
  CHUA_THANH_TOAN: { label: 'Chưa thanh toán', cls: 'badge-warn' },
  CHO_HOAN_TIEN: { label: 'Chờ hoàn tiền', cls: 'badge-warn' },
  THAT_BAI: { label: 'Đã hủy GD', cls: 'badge-danger' },
  DA_HOAN_TIEN: { label: 'Đã hoàn tiền', cls: 'badge-info' },
  HOAT_DONG: { label: 'Đang hoạt động', cls: 'badge-success' },
  BI_KHOA: { label: 'Đã khóa', cls: 'badge-danger' },
  CHO_XAC_THUC: { label: 'Chờ xác thực', cls: 'badge-warn' },
  TAM_NGUNG: { label: 'Tạm ngưng dịch vụ', cls: 'badge-warn' },
  NGUNG_HOP_TAC: { label: 'Đã chấm dứt hợp tác', cls: 'badge-danger' },
  DANG_DIEN_RA: { label: 'Đang diễn ra', cls: 'badge-success' },
  SAP_DIEN_RA: { label: 'Sắp diễn ra', cls: 'badge-info' },
  KET_THUC: { label: 'Đã kết thúc', cls: 'badge-muted' },
};

const EVENT_AUDIENCE_LABELS = {
  TAT_CA: 'Tất cả khách hàng',
  THANH_VIEN: 'Thành viên StayWithUs',
  KHACH_MOI: 'Khách hàng mới',
  VIP: 'Thành viên VIP',
  KHACH_VIP: 'Khách hàng VIP',
  DOI_TAC: 'Đối tác & Doanh nghiệp',
};

export const formatEventAudience = (audience) => {
  if (!audience) return 'Tất cả khách hàng';
  const key = String(audience).trim().toUpperCase();
  return EVENT_AUDIENCE_LABELS[key] || audience;
};

const PAYMENT_METHOD_LABELS = {
  MOMO: 'Ví MoMo',
  VNPAY: 'VNPAY-QR',
  CHUYEN_KHOAN: 'Chuyển khoản VietQR',
  THE_TIN_DUNG: 'Thẻ tín dụng',
  TIEN_MAT: 'Tiền mặt tại KS',
};

export const formatPaymentMethod = (method) => {
  if (!method) return '';
  const key = String(method).trim().toUpperCase();
  return PAYMENT_METHOD_LABELS[key] || method;
};

export const PROPERTY_TYPE_OPTIONS = [
  { value: 'KHACH_SAN_MINI', label: 'Khách sạn mini / Nhà nghỉ' },
  { value: 'HOMESTAY', label: 'Homestay / Căn hộ dịch vụ' },
  { value: 'BOUTIQUE', label: 'Boutique Hotel' },
  { value: 'KHACH_SAN', label: 'Khách sạn tiêu chuẩn' },
  { value: 'RESORT', label: 'Resort / Khu nghỉ dưỡng' },
  { value: 'VILLA', label: 'Villa nguyên căn' },
];

export const formatPropertyType = (type) => {
  const key = String(type || 'KHACH_SAN').trim().toUpperCase();
  const found = PROPERTY_TYPE_OPTIONS.find((item) => item.value === key);
  return found ? found.label : 'Khách sạn';
};

export const getStatusBadge = (status) =>
  STATUS_LABELS[String(status || '').toUpperCase()] || { label: status || 'N/A', cls: 'badge-muted' };

const CUSTOM_HOTEL_IMAGES_KEY = 'staywithus_hotel_custom_images';

export const getCustomHotelImages = (hotelId) => {
  try {
    const map = JSON.parse(localStorage.getItem(CUSTOM_HOTEL_IMAGES_KEY) || '{}');
    const entry = map[String(hotelId)];
    if (!entry) return { cover: '', roomImages: [] };
    if (Array.isArray(entry)) {
      return { cover: entry[0] || '', roomImages: entry.slice(1) };
    }
    return {
      cover: entry.cover || '',
      roomImages: Array.isArray(entry.roomImages) ? entry.roomImages : [],
    };
  } catch {
    return { cover: '', roomImages: [] };
  }
};

export const saveCustomHotelImages = (hotelId, payload) => {
  if (!hotelId) return;
  try {
    const map = JSON.parse(localStorage.getItem(CUSTOM_HOTEL_IMAGES_KEY) || '{}');
    if (Array.isArray(payload)) {
      map[String(hotelId)] = {
        cover: payload[0] || '',
        roomImages: payload.slice(1, 6),
      };
    } else {
      map[String(hotelId)] = {
        cover: payload?.cover || '',
        roomImages: Array.isArray(payload?.roomImages) ? payload.roomImages.slice(0, 6) : [],
      };
    }
    localStorage.setItem(CUSTOM_HOTEL_IMAGES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
};

const CITY_PHOTO_OFFSETS = {
  'tp. hồ chí minh': 0,
  'hà nội': 11,
  'đà nẵng': 0,
  'lâm đồng': 7,
  'khánh hòa': 15,
  'kiên giang': 23,
};

export const getHotelCover = (hotelId, hotel = null) => {
  const custom = getCustomHotelImages(hotelId);
  if (custom.cover) return custom.cover;
  const city = String(hotel?.tinh_thanh || '').toLowerCase();
  const propType = String(hotel?.loai_hinh || '').toUpperCase();
  const isResortDestination =
    ['đà nẵng', 'kiên giang', 'khánh hòa', 'lâm đồng'].some((c) => city.includes(c)) ||
    ['RESORT', 'VILLA'].includes(propType);
  const pool = isResortDestination ? RESORT_HOTEL_PHOTOS : CITY_HOTEL_PHOTOS;
  const cityOffset = CITY_PHOTO_OFFSETS[city] || 0;
  const idx = (Math.abs(Number(hotelId) || 0) + cityOffset) % pool.length;
  return pool[idx];
};

/**
 * Tạo đường dẫn chuẩn sang trang chi tiết khách sạn (/hotels/:id).
 * Chỉ đính kèm query ngày/giờ khi người dùng thực sự đã chọn (không sinh query rỗng khi ở chế độ "Bất kỳ").
 */
export const buildHotelDetailUrl = (
  hotel,
  { checkIn = '', checkOut = '', hourlyDate = '', hourlyStart = '', hours = 2, preferHourly = false } = {}
) => {
  const base = `/hotels/${hotel.id_khachsan}`;
  const isHourly = Boolean(
    preferHourly && hotel.cho_phep_dat_theo_gio && hotel.gia_theo_gio_thap_nhat && hourlyDate
  );
  if (isHourly) {
    return `${base}?bookingMode=THEO_GIO&checkIn=${encodeURIComponent(hourlyDate)}&startTime=${encodeURIComponent(
      hourlyStart || '09:00'
    )}&hours=${encodeURIComponent(hours || 2)}`;
  }
  if (checkIn && checkOut) {
    return `${base}?bookingMode=THEO_DEM&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(
      checkOut
    )}`;
  }
  return base;
};

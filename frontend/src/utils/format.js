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

export const getEffectiveHourlyPrice = (roomType) => {
  const explicit = Number(roomType?.gia_theo_gio_hieu_luc || roomType?.gia_theo_gio);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const nightly = Number(roomType?.gia_moi_dem) || 0;
  return Math.max(50000, Math.round((nightly * 0.25) / 10000) * 10000);
};

export const STATUS_LABELS = {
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
};

export const PAYMENT_METHOD_LABELS = {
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

// 25 ảnh nội thất khách sạn đô thị / phòng ngủ / boutique / studio khác nhau (không trùng trên 24 KS TP.HCM)
const CITY_HOTEL_PHOTOS = [
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1505693314120-0d443867891c?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1617098900591-3f90928e8c54?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1615874959474-d609969a20ed?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=900&q=80',
];

// Ảnh khu nghỉ dưỡng / biển / villa sinh thái (dành cho Đà Nẵng, Phú Quốc, Nha Trang, Đà Lạt hoặc Resort/Villa)
const RESORT_HOTEL_PHOTOS = [
  'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80',
];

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

export const getHotelCover = (hotelId, hotel = null) => {
  const custom = getCustomHotelImages(hotelId);
  if (custom.cover) return custom.cover;
  const city = String(hotel?.tinh_thanh || '').toLowerCase();
  const propType = String(hotel?.loai_hinh || '').toUpperCase();
  const isResortDestination =
    ['đà nẵng', 'kiên giang', 'khánh hòa', 'lâm đồng'].some((c) => city.includes(c)) ||
    ['RESORT', 'VILLA'].includes(propType);
  const pool = isResortDestination ? RESORT_HOTEL_PHOTOS : CITY_HOTEL_PHOTOS;
  const idx = Math.abs(Number(hotelId) || 0) % pool.length;
  return pool[idx];
};

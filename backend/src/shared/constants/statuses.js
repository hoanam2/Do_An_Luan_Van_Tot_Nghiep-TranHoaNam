/**
 * Toàn bộ danh sách trạng thái hợp lệ & quy tắc chuyển trạng thái nghiệp vụ của StayWithUs.
 */
const ACCOUNT_STATUSES = Object.freeze(['CHO_XAC_THUC', 'HOAT_DONG', 'BI_KHOA']);

const ALLOWED_VENDOR_STATUSES = Object.freeze([
  'CHO_DUYET',
  'DA_DUYET',
  'TU_CHOI',
  'TAM_NGUNG',
  'NGUNG_HOP_TAC',
]);

const ALLOWED_HOTEL_STATUSES = Object.freeze(['CHO_DUYET', 'DA_DUYET', 'TU_CHOI', 'AN']);

const ALLOWED_ROOM_STATUSES = Object.freeze(['TRONG', 'DANG_SU_DUNG', 'BAO_TRI', 'TAM_NGUNG']);

const ALLOWED_DISCOUNT_TYPES = Object.freeze(['PHAN_TRAM', 'SO_TIEN']);

const BOOKING_TYPES = Object.freeze(['THEO_DEM', 'THEO_GIO']);

const PROPERTY_TYPES = Object.freeze([
  'KHACH_SAN_MINI',
  'HOMESTAY',
  'BOUTIQUE',
  'KHACH_SAN',
  'RESORT',
  'VILLA',
]);

const BOOKING_STATUSES = Object.freeze([
  'CHO_XAC_NHAN',
  'DA_XAC_NHAN',
  'DA_CHECKIN',
  'HOAN_THANH',
  'DA_HUY',
  'TU_CHOI',
]);

const ALLOWED_BOOKING_TRANSITIONS = Object.freeze({
  CHO_XAC_NHAN: ['DA_XAC_NHAN', 'TU_CHOI', 'DA_HUY'],
  DA_XAC_NHAN: ['DA_CHECKIN', 'DA_HUY'],
  DA_CHECKIN: ['HOAN_THANH'],
  HOAN_THANH: [],
  DA_HUY: [],
  TU_CHOI: [],
});

const ALLOWED_PAYMENT_METHODS = Object.freeze([
  'TIEN_MAT',
  'CHUYEN_KHOAN',
  'VNPAY',
  'MOMO',
  'THE_TIN_DUNG',
]);

const ALLOWED_PAYMENT_STATUSES = Object.freeze([
  'CHO_THANH_TOAN',
  'DA_THANH_TOAN',
  'THAT_BAI',
  'DA_HOAN_TIEN',
]);

const ALLOWED_REVIEW_STATUSES = Object.freeze(['HIEN_THI', 'AN', 'CHO_DUYET']);

const STATUS_LABELS_VI = Object.freeze({
  CHO_XAC_NHAN: 'Chờ xác nhận',
  DA_XAC_NHAN: 'Đã xác nhận',
  DA_CHECKIN: 'Đang lưu trú',
  HOAN_THANH: 'Hoàn thành',
  DA_HUY: 'Đã hủy',
  TU_CHOI: 'Từ chối',
  CHO_DUYET: 'Chờ duyệt',
  DA_DUYET: 'Đã duyệt',
  AN: 'Đang ẩn',
  HIEN_THI: 'Hiển thị',
  TRONG: 'Trống',
  DANG_SU_DUNG: 'Đang sử dụng',
  BAO_TRI: 'Bảo trì',
  TAM_NGUNG: 'Tạm ngưng dịch vụ',
  NGUNG_HOP_TAC: 'Đã chấm dứt hợp tác',
  HOAT_DONG: 'Đang hoạt động',
  BI_KHOA: 'Đã khóa',
  CHO_XAC_THUC: 'Chờ xác thực',
  CHO_THANH_TOAN: 'Chờ thanh toán',
  DA_THANH_TOAN: 'Đã thanh toán',
  THAT_BAI: 'Đã hủy giao dịch',
  DA_HOAN_TIEN: 'Đã hoàn tiền',
});

const formatStatusLabel = (status) => {
  const key = String(status || '').trim().toUpperCase();
  return STATUS_LABELS_VI[key] || status;
};

module.exports = {
  ACCOUNT_STATUSES,
  ALLOWED_VENDOR_STATUSES,
  ALLOWED_HOTEL_STATUSES,
  ALLOWED_ROOM_STATUSES,
  ALLOWED_DISCOUNT_TYPES,
  BOOKING_TYPES,
  PROPERTY_TYPES,
  BOOKING_STATUSES,
  ALLOWED_BOOKING_TRANSITIONS,
  ALLOWED_PAYMENT_METHODS,
  ALLOWED_PAYMENT_STATUSES,
  ALLOWED_REVIEW_STATUSES,
  STATUS_LABELS_VI,
  formatStatusLabel,
};

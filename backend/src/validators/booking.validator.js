/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Đặt phòng (Backend).
 */
const {
  ALLOWED_BOOKING_TYPES,
  ALLOWED_BOOKING_TRANSITIONS,
} = require('../constants/statuses');

const validateBookingType = (loaiDatPhong = 'THEO_DEM') => {
  const normalized = String(loaiDatPhong || 'THEO_DEM').toUpperCase();
  if (!ALLOWED_BOOKING_TYPES.includes(normalized)) {
    return {
      valid: false,
      message: `Loại đặt phòng không hợp lệ. Chỉ chấp nhận: ${ALLOWED_BOOKING_TYPES.join(', ')}`,
    };
  }
  return { valid: true, value: normalized, message: null };
};

const validateBookingStatusTransition = (currentStatus, nextStatus) => {
  const allowedNext = ALLOWED_BOOKING_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(nextStatus)) {
    return {
      valid: false,
      message: `Không thể chuyển trạng thái đơn từ ${currentStatus} sang ${nextStatus}.`,
    };
  }
  return { valid: true, message: null };
};

const validateBookingRoomsInput = (rooms) => {
  if (!Array.isArray(rooms) || rooms.length === 0) {
    return { valid: false, message: 'Vui lòng chọn ít nhất 1 phòng để đặt.' };
  }
  for (const item of rooms) {
    if (!item?.id_loaiphong || Number(item.id_loaiphong) <= 0) {
      return { valid: false, message: 'Thông tin loại phòng không hợp lệ.' };
    }
    const qty = Number(item.so_luong || 1);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
      return { valid: false, message: 'Số lượng phòng đặt phải là số nguyên từ 1 đến 20.' };
    }
  }
  return { valid: true, message: null };
};

module.exports = {
  validateBookingType,
  validateBookingStatusTransition,
  validateBookingRoomsInput,
};

/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Đặt phòng (Backend) dùng Zod.
 */
const { z } = require('zod');
const {
  BOOKING_TYPES,
  ALLOWED_BOOKING_TRANSITIONS,
  formatStatusLabel,
} = require('../../shared/constants/statuses');

const bookingTypeSchema = z.enum(BOOKING_TYPES, {
  error: 'Hình thức đặt phòng không hợp lệ (chỉ hỗ trợ đặt theo đêm hoặc theo giờ).',
});

const bookingRoomsSchema = z
  .array(
    z.object({
      id_loaiphong: z.coerce.number().int().positive('Thông tin loại phòng không hợp lệ.'),
      so_luong: z.coerce
        .number()
        .int('Số lượng phòng đặt phải là số nguyên từ 1 đến 20.')
        .min(1, 'Số lượng phòng đặt phải là số nguyên từ 1 đến 20.')
        .max(20, 'Số lượng phòng đặt phải là số nguyên từ 1 đến 20.')
        .default(1),
    })
  )
  .min(1, 'Vui lòng chọn ít nhất 1 phòng để đặt.');

const validateBookingType = (loaiDatPhong = 'THEO_DEM') => {
  const parsed = bookingTypeSchema.safeParse(String(loaiDatPhong || 'THEO_DEM').toUpperCase());
  return parsed.success
    ? { valid: true, value: parsed.data, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validateBookingStatusTransition = (currentStatus, nextStatus) => {
  const allowedNext = ALLOWED_BOOKING_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(nextStatus)) {
    return {
      valid: false,
      message: `Không thể chuyển trạng thái đơn từ "${formatStatusLabel(currentStatus)}" sang "${formatStatusLabel(nextStatus)}".`,
    };
  }
  return { valid: true, message: null };
};

const validateBookingRoomsInput = (rooms) => {
  const parsed = bookingRoomsSchema.safeParse(rooms);
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

module.exports = {
  bookingTypeSchema,
  bookingRoomsSchema,
  validateBookingType,
  validateBookingStatusTransition,
  validateBookingRoomsInput,
};

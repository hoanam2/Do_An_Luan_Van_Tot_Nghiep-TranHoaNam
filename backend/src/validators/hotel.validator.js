/**
 * Lớp ràng buộc (Validation Layer) cho Khách sạn, Loại phòng & Phòng (Backend) dùng Zod.
 */
const { z } = require('zod');
const {
  PROPERTY_TYPES,
  ALLOWED_ROOM_STATUSES,
  ALLOWED_HOTEL_STATUSES,
} = require('../constants/statuses');

const hotelPayloadSchema = z.object({
  ten_khachsan: z.string().trim().min(1, 'Tên khách sạn không được để trống.'),
  id_diadiem: z.coerce.number().int().positive('Vui lòng chọn khu vực / địa điểm hợp lệ.'),
  dia_chi: z.string().trim().min(1, 'Địa chỉ chi tiết không được để trống.'),
  loai_hinh: z
    .enum(PROPERTY_TYPES, { error: 'Loại hình lưu trú không hợp lệ.' })
    .optional(),
  hang_sao: z
    .union([z.null(), z.literal(''), z.coerce.number().int().min(1).max(5)])
    .optional(),
});

const roomTypePayloadSchema = z.object({
  ten_loaiphong: z.string().trim().min(1, 'Tên loại phòng không được để trống.'),
  suc_chua: z.coerce.number().int().min(1, 'Sức chứa phải lớn hơn hoặc bằng 1 người.'),
  gia_moi_dem: z.coerce.number().positive('Giá mỗi đêm phải lớn hơn 0.'),
  gia_theo_gio: z
    .union([z.null(), z.literal(''), z.coerce.number().positive('Giá theo giờ phải lớn hơn 0.')])
    .optional(),
});

const roomStatusSchema = z.enum(ALLOWED_ROOM_STATUSES, {
  error: `Trạng thái phòng không hợp lệ. Chỉ chấp nhận: ${ALLOWED_ROOM_STATUSES.join(', ')}`,
});

const hotelApprovalSchema = z.enum(ALLOWED_HOTEL_STATUSES, {
  error: 'Trạng thái duyệt khách sạn không hợp lệ.',
});

const validateHotelPayload = (payload) => {
  const parsed = hotelPayloadSchema.safeParse(payload || {});
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validateRoomTypePayload = (payload) => {
  const parsed = roomTypePayloadSchema.safeParse(payload || {});
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validateRoomStatus = (status) => {
  const parsed = roomStatusSchema.safeParse(status);
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validateHotelApprovalStatus = (status) => {
  const parsed = hotelApprovalSchema.safeParse(status);
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

module.exports = {
  hotelPayloadSchema,
  roomTypePayloadSchema,
  roomStatusSchema,
  hotelApprovalSchema,
  validateHotelPayload,
  validateRoomTypePayload,
  validateRoomStatus,
  validateHotelApprovalStatus,
};

/**
 * Lớp ràng buộc (Validation Layer) cho luồng Khách sạn & Loại phòng NCC dùng thư viện Zod.
 */
import { z } from 'zod';

export const MAX_ROOM_IMAGES = 5;
export const MIN_FLOOR = 1;
export const MAX_FLOOR = 99;
export const MIN_ROOM_COUNT = 1;
export const MAX_ROOM_COUNT = 50;

export function clampFloor(value) {
  return Math.max(MIN_FLOOR, Math.min(MAX_FLOOR, Number(value) || MIN_FLOOR));
}

export function clampRoomCount(value) {
  return Math.max(MIN_ROOM_COUNT, Math.min(MAX_ROOM_COUNT, Number(value) || MIN_ROOM_COUNT));
}

const httpUrlSchema = z
  .string()
  .trim()
  .regex(/^https?:\/\/.+/i);

export function validateImageUrl(url, label = 'ảnh') {
  const trimmed = String(url || '').trim();
  if (!trimmed) {
    return { valid: false, error: '' };
  }
  if (!httpUrlSchema.safeParse(trimmed).success) {
    return {
      valid: false,
      error: `Đường dẫn ${label} phải bắt đầu bằng http:// hoặc https://`,
    };
  }
  return { valid: true, url: trimmed, error: '' };
}

export function parseRoomNumbersInput(raw = '') {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

const createHotelBaseSchema = z.object({
  ten_khachsan: z.string().trim().min(1),
  id_diadiem: z.union([z.string().trim().min(1), z.number().positive()]),
  dia_chi: z.string().trim().min(1),
});

const editRoomTypeSchema = z.object({
  ten_loaiphong: z.string().trim().min(1, 'Vui lòng nhập tên loại phòng.'),
  gia_moi_dem: z.coerce.number().positive('Vui lòng nhập giá mỗi đêm hợp lệ.'),
  gia_theo_gio: z
    .union([z.literal(''), z.null(), z.undefined(), z.coerce.number().positive('Giá theo giờ phải lớn hơn 0 hoặc để trống.')])
    .optional(),
});

export function validateCreateHotelForm(form, roomTypes = []) {
  if (!createHotelBaseSchema.safeParse(form).success) {
    return {
      valid: false,
      error: 'Vui lòng nhập đầy đủ Tên khách sạn, Khu vực và Địa chỉ chi tiết.',
      validRoomTypes: [],
    };
  }

  const validRoomTypes = roomTypes.filter((rt) => rt.ten_loaiphong?.trim());

  for (const rt of validRoomTypes) {
    const roomName = rt.ten_loaiphong.trim();
    if (!z.coerce.number().positive().safeParse(rt.gia_moi_dem).success) {
      return {
        valid: false,
        error: `Vui lòng nhập giá mỗi đêm hợp lệ cho loại phòng "${roomName}".`,
        validRoomTypes: [],
      };
    }
    if (
      form.cho_phep_dat_theo_gio &&
      rt.gia_theo_gio !== '' &&
      !z.coerce.number().positive().safeParse(rt.gia_theo_gio).success
    ) {
      return {
        valid: false,
        error: `Giá theo giờ của loại phòng "${roomName}" phải lớn hơn 0.`,
        validRoomTypes: [],
      };
    }
  }

  return { valid: true, error: '', validRoomTypes };
}

export function validateEditRoomTypeForm(form) {
  const parsed = editRoomTypeSchema.safeParse(form || {});
  return parsed.success
    ? { valid: true, error: '' }
    : { valid: false, error: parsed.error.issues[0].message };
}

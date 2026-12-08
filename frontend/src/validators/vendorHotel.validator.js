/**
 * Lớp ràng buộc (Validation Layer) cho luồng Khách sạn & Loại phòng của Nhà cung cấp.
 * Tập trung toàn bộ quy tắc kiểm tra dữ liệu đầu vào tách biệt khỏi UI và API service.
 */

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

export function validateImageUrl(url, label = 'ảnh') {
  const trimmed = String(url || '').trim();
  if (!trimmed) {
    return { valid: false, error: '' };
  }
  if (!/^https?:\/\/.+/i.test(trimmed)) {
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

export function validateCreateHotelForm(form, roomTypes = []) {
  if (!form.ten_khachsan?.trim() || !form.id_diadiem || !form.dia_chi?.trim()) {
    return {
      valid: false,
      error: 'Vui lòng nhập đầy đủ Tên khách sạn, Khu vực và Địa chỉ chi tiết.',
      validRoomTypes: [],
    };
  }

  const validRoomTypes = roomTypes.filter((rt) => rt.ten_loaiphong?.trim());

  for (const rt of validRoomTypes) {
    const roomName = rt.ten_loaiphong.trim();
    if (!Number(rt.gia_moi_dem) || Number(rt.gia_moi_dem) <= 0) {
      return {
        valid: false,
        error: `Vui lòng nhập giá mỗi đêm hợp lệ cho loại phòng "${roomName}".`,
        validRoomTypes: [],
      };
    }
    if (form.cho_phep_dat_theo_gio && rt.gia_theo_gio !== '' && Number(rt.gia_theo_gio) <= 0) {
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
  if (!form.ten_loaiphong?.trim()) {
    return { valid: false, error: 'Vui lòng nhập tên loại phòng.' };
  }
  if (!Number(form.gia_moi_dem) || Number(form.gia_moi_dem) <= 0) {
    return { valid: false, error: 'Vui lòng nhập giá mỗi đêm hợp lệ.' };
  }
  if (form.gia_theo_gio !== '' && Number(form.gia_theo_gio) <= 0) {
    return { valid: false, error: 'Giá theo giờ phải lớn hơn 0 hoặc để trống.' };
  }
  return { valid: true, error: '' };
}

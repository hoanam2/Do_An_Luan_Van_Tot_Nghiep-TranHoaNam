/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Khách sạn, Loại phòng, Phòng & Dịch vụ (Backend).
 */
const {
  ALLOWED_PROPERTY_TYPES,
  ALLOWED_ROOM_STATUSES,
  ALLOWED_HOTEL_APPROVAL_STATUSES,
} = require('../constants/statuses');

const validateHotelPayload = ({ ten_khachsan, id_diadiem, dia_chi, loai_hinh, hang_sao }) => {
  if (!String(ten_khachsan || '').trim()) {
    return { valid: false, message: 'Tên khách sạn không được để trống.' };
  }
  if (!id_diadiem || Number(id_diadiem) <= 0) {
    return { valid: false, message: 'Vui lòng chọn khu vực / địa điểm hợp lệ.' };
  }
  if (!String(dia_chi || '').trim()) {
    return { valid: false, message: 'Địa chỉ chi tiết không được để trống.' };
  }
  if (loai_hinh && !ALLOWED_PROPERTY_TYPES.includes(loai_hinh)) {
    return { valid: false, message: `Loại hình lưu trú không hợp lệ (${loai_hinh}).` };
  }
  if (hang_sao !== undefined && hang_sao !== null && hang_sao !== '') {
    const stars = Number(hang_sao);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      return { valid: false, message: 'Hạng sao phải nằm trong khoảng từ 1 đến 5.' };
    }
  }
  return { valid: true, message: null };
};

const validateRoomTypePayload = ({ ten_loaiphong, suc_chua, gia_moi_dem, gia_theo_gio }) => {
  if (!String(ten_loaiphong || '').trim()) {
    return { valid: false, message: 'Tên loại phòng không được để trống.' };
  }
  if (!Number(suc_chua) || Number(suc_chua) < 1) {
    return { valid: false, message: 'Sức chứa phải lớn hơn hoặc bằng 1 người.' };
  }
  if (!Number(gia_moi_dem) || Number(gia_moi_dem) <= 0) {
    return { valid: false, message: 'Giá mỗi đêm phải lớn hơn 0.' };
  }
  if (gia_theo_gio !== undefined && gia_theo_gio !== null && gia_theo_gio !== '') {
    if (Number(gia_theo_gio) <= 0) {
      return { valid: false, message: 'Giá theo giờ phải lớn hơn 0.' };
    }
  }
  return { valid: true, message: null };
};

const validateRoomStatus = (status) => {
  if (!ALLOWED_ROOM_STATUSES.includes(status)) {
    return {
      valid: false,
      message: `Trạng thái phòng không hợp lệ. Chỉ chấp nhận: ${ALLOWED_ROOM_STATUSES.join(', ')}`,
    };
  }
  return { valid: true, message: null };
};

const validateHotelApprovalStatus = (status) => {
  if (!ALLOWED_HOTEL_APPROVAL_STATUSES.includes(status)) {
    return {
      valid: false,
      message: `Trạng thái duyệt khách sạn không hợp lệ (${status}).`,
    };
  }
  return { valid: true, message: null };
};

module.exports = {
  validateHotelPayload,
  validateRoomTypePayload,
  validateRoomStatus,
  validateHotelApprovalStatus,
};

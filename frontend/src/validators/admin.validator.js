/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Quản trị viên (Admin).
 */
export function validateVoucherForm({ ma_voucher, gia_tri_giam, ngay_batdau, ngay_ketthuc }) {
  if (!String(ma_voucher || '').trim()) {
    return { valid: false, error: 'Vui lòng nhập mã khuyến mãi.' };
  }
  if (!Number(gia_tri_giam) || Number(gia_tri_giam) <= 0) {
    return { valid: false, error: 'Giá trị giảm phải lớn hơn 0.' };
  }
  if (ngay_batdau && ngay_ketthuc && ngay_ketthuc < ngay_batdau) {
    return { valid: false, error: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.' };
  }
  return { valid: true, error: '' };
}

export function validateEventForm({ tieu_de, ngay_batdau, ngay_ketthuc }) {
  if (!String(tieu_de || '').trim()) {
    return { valid: false, error: 'Vui lòng nhập tiêu đề sự kiện.' };
  }
  if (ngay_batdau && ngay_ketthuc && ngay_ketthuc < ngay_batdau) {
    return { valid: false, error: 'Ngày kết thúc sự kiện phải lớn hơn hoặc bằng ngày bắt đầu.' };
  }
  return { valid: true, error: '' };
}

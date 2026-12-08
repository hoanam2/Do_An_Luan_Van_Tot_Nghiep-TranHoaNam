/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Đặt phòng, Hóa đơn VAT & Đánh giá (Frontend).
 */
import { validateEmailAddress, validateTaxCode } from './auth.validator';

export function validateVatInvoiceForm({ ma_so_thue, ten_cong_ty, email_nhan_hd }) {
  if (!String(ma_so_thue || '').trim() || !String(ten_cong_ty || '').trim()) {
    return { valid: false, error: 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty.' };
  }
  const taxErr = validateTaxCode(ma_so_thue);
  if (taxErr) {
    return { valid: false, error: taxErr };
  }
  if (String(email_nhan_hd || '').trim()) {
    const emailErr = validateEmailAddress(email_nhan_hd, 'Email nhận hóa đơn');
    if (emailErr) {
      return { valid: false, error: emailErr };
    }
  }
  return { valid: true, error: '' };
}

export function validateReviewForm({ so_sao, binh_luan }) {
  const stars = Number(so_sao);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { valid: false, error: 'Vui lòng chọn số sao đánh giá từ 1 đến 5.' };
  }
  if (String(binh_luan || '').trim().length > 1000) {
    return { valid: false, error: 'Nội dung đánh giá tối đa 1000 ký tự.' };
  }
  return { valid: true, error: '' };
}

/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Thanh toán & Hóa đơn VAT (Backend).
 */
const {
  ALLOWED_PAYMENT_METHODS,
  ALLOWED_PAYMENT_STATUSES,
} = require('../constants/statuses');

const validatePaymentMethod = (method) => {
  if (!ALLOWED_PAYMENT_METHODS.includes(method)) {
    return {
      valid: false,
      message: `Phương thức thanh toán không hợp lệ. Chỉ chấp nhận: ${ALLOWED_PAYMENT_METHODS.join(', ')}`,
    };
  }
  return { valid: true, message: null };
};

const validatePaymentStatus = (status) => {
  if (!ALLOWED_PAYMENT_STATUSES.includes(status)) {
    return {
      valid: false,
      message: `Trạng thái thanh toán không hợp lệ (${status}).`,
    };
  }
  return { valid: true, message: null };
};

const validateInvoicePayload = ({ ma_so_thue, ten_cong_ty, email_nhan_hd }) => {
  if (!String(ma_so_thue || '').trim() || !String(ten_cong_ty || '').trim()) {
    return {
      valid: false,
      message: 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty để xuất hóa đơn VAT.',
    };
  }
  if (email_nhan_hd && !String(email_nhan_hd).includes('@')) {
    return { valid: false, message: 'Email nhận hóa đơn không đúng định dạng.' };
  }
  return { valid: true, message: null };
};

module.exports = {
  validatePaymentMethod,
  validatePaymentStatus,
  validateInvoicePayload,
};

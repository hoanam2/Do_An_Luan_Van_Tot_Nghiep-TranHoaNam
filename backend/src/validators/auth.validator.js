/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Xác thực & Hồ sơ người dùng (Backend).
 */
const {
  validateFullName,
  validateEmailAddress,
  validatePasswordStrength,
} = require('../utils/validation.util');
const { TAX_CODE_REGEX, VN_PHONE_REGEX } = require('../constants/validation');

const validateOtpCode = (otp) => {
  const code = String(otp || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return { valid: false, message: 'Mã OTP phải gồm đúng 6 chữ số' };
  }
  return { valid: true, message: null, value: code };
};

const validateTaxCode = (taxCode) => {
  const trimmed = String(taxCode || '').trim();
  if (!trimmed) return { valid: true, message: null, value: '' };
  if (!TAX_CODE_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: 'Mã số thuế không hợp lệ (10 số hoặc 10 số-3 số, VD: 0312345678)',
    };
  }
  return { valid: true, message: null, value: trimmed };
};

const validateOptionalPhone = (phone) => {
  const trimmed = String(phone || '').trim();
  if (!trimmed) return { valid: true, message: null, value: '' };
  if (!VN_PHONE_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: 'Số điện thoại Việt Nam không hợp lệ (VD: 0901234567)',
    };
  }
  return { valid: true, message: null, value: trimmed };
};

module.exports = {
  validateFullName,
  validateEmailAddress,
  validatePasswordStrength,
  validateOtpCode,
  validateTaxCode,
  validateOptionalPhone,
};

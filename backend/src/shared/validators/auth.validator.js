/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Xác thực & Hồ sơ (Backend) dùng Zod.
 */
const { z } = require('zod');
const {
  validateFullName,
  validateEmailAddress,
  validatePasswordStrength,
} = require('../utils/validation.util.js');
const { TAX_CODE_REGEX, VN_PHONE_REGEX } = require('../constants/validation');

const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Mã OTP phải gồm đúng 6 chữ số');

const taxCodeSchema = z
  .string()
  .trim()
  .refine((v) => !v || TAX_CODE_REGEX.test(v), {
    message: 'Mã số thuế không hợp lệ (10 số hoặc 10 số-3 số, VD: 0312345678)',
  });

const phoneSchema = z
  .string()
  .trim()
  .refine((v) => !v || VN_PHONE_REGEX.test(v), {
    message: 'Số điện thoại Việt Nam không hợp lệ (VD: 0901234567)',
  });

const validateOtpCode = (otp) => {
  const parsed = otpSchema.safeParse(String(otp ?? ''));
  return parsed.success
    ? { valid: true, message: null, value: parsed.data }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validateTaxCode = (taxCode) => {
  const parsed = taxCodeSchema.safeParse(String(taxCode ?? ''));
  return parsed.success
    ? { valid: true, message: null, value: parsed.data }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validateOptionalPhone = (phone) => {
  const parsed = phoneSchema.safeParse(String(phone ?? ''));
  return parsed.success
    ? { valid: true, message: null, value: parsed.data }
    : { valid: false, message: parsed.error.issues[0].message };
};

module.exports = {
  otpSchema,
  taxCodeSchema,
  phoneSchema,
  validateFullName,
  validateEmailAddress,
  validatePasswordStrength,
  validateOtpCode,
  validateTaxCode,
  validateOptionalPhone,
};

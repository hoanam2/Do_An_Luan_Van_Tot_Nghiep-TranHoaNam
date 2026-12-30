const {
  EMAIL_REGEX,
  NAME_REGEX,
  REPEATED_CHAR_REGEX,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_UPPERCASE_REGEX,
  PASSWORD_LOWERCASE_REGEX,
  PASSWORD_DIGIT_REGEX,
  PASSWORD_SPECIAL_REGEX,
  PASSWORD_WHITESPACE_REGEX,
} = require('../constants/validation');

/**
 * Kiểm tra họ và tên đầy đủ dùng chung cho Đăng ký Khách hàng, Đối tác & Cập nhật hồ sơ.
 */
const validateFullName = (name, label = 'Họ và tên') => {
  const trimmed = String(name || '').trim().normalize('NFC');
  if (!trimmed) {
    return { valid: false, message: `Thiếu ${label.toLowerCase()}` };
  }

  if (!NAME_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: `${label} chỉ được chứa chữ cái, không chứa số hoặc ký tự đặc biệt`,
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (trimmed.length > 100) {
    return { valid: false, message: `${label} tối đa 100 ký tự` };
  }
  if (words.length < 2 || trimmed.length < 4) {
    return {
      valid: false,
      message: `${label} phải gồm ít nhất 2 từ (Họ và Tên, ví dụ: Nguyễn Văn A)`,
    };
  }

  if (REPEATED_CHAR_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: `${label} không hợp lệ (vui lòng nhập họ và tên thật, ví dụ: Nguyễn Văn A)`,
    };
  }

  return { valid: true, message: null };
};

/**
 * Kiểm tra định dạng Email chặt chẽ dùng chung cho Đăng ký / Đăng nhập / OTP.
 */
const validateEmailAddress = (email, label = 'Email') => {
  const trimmed = String(email || '').trim();
  if (!trimmed) {
    return { valid: false, message: `Thiếu ${label.toLowerCase()}` };
  }

  if (/\s/.test(trimmed)) {
    return { valid: false, message: `${label} không được chứa khoảng trắng` };
  }
  if (!trimmed.includes('@')) {
    return {
      valid: false,
      message: `${label} phải có ký tự '@' (ví dụ: ten@gmail.com)`,
    };
  }
  if (trimmed.length > 150 || trimmed.includes('..') || !EMAIL_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: `${label} không đúng định dạng (ví dụ: ten@gmail.com)`,
    };
  }

  return { valid: true, message: null };
};

/**
 * Kiểm tra độ mạnh mật khẩu 6 tiêu chí dùng chung cho Đăng ký, Đặt lại & Đổi mật khẩu.
 */
const validatePasswordStrength = (password) => {
  const pw = String(password || '');
  const missing = [];

  if (pw.length < PASSWORD_MIN_LENGTH) {
    missing.push(`tối thiểu ${PASSWORD_MIN_LENGTH} ký tự`);
  }
  if (pw.length > PASSWORD_MAX_LENGTH) {
    missing.push(`tối đa ${PASSWORD_MAX_LENGTH} ký tự`);
  }
  if (PASSWORD_WHITESPACE_REGEX.test(pw)) {
    missing.push('không chứa khoảng trắng');
  }
  if (!PASSWORD_UPPERCASE_REGEX.test(pw)) {
    missing.push('ít nhất 1 chữ cái in hoa (A-Z)');
  }
  if (!PASSWORD_LOWERCASE_REGEX.test(pw)) {
    missing.push('ít nhất 1 chữ cái thường (a-z)');
  }
  if (!PASSWORD_DIGIT_REGEX.test(pw)) {
    missing.push('ít nhất 1 chữ số (0-9)');
  }
  if (!PASSWORD_SPECIAL_REGEX.test(pw)) {
    missing.push('ít nhất 1 ký tự đặc biệt (VD: @, #, $, !, %, &...)');
  }

  if (missing.length > 0) {
    return {
      valid: false,
      errors: missing,
      message: `Mật khẩu chưa đạt yêu cầu: phải có ${missing.join(', ')}.`,
    };
  }

  return { valid: true, errors: [], message: null };
};

module.exports = {
  validateFullName,
  validateEmailAddress,
  validatePasswordStrength,
};

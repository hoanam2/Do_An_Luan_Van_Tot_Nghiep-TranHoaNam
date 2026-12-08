/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Xác thực, Đăng ký, Quên mật khẩu & Hồ sơ (Frontend).
 */
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]{2,}@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const NAME_REGEX = /^\p{L}+(?:[\s'.-]+\p{L}+)*$/u;
export const OTP_REGEX = /^\d{6}$/;
export const TAX_CODE_REGEX = /^\d{10}(-\d{3})?$/;

const REPEATED_CHAR_REGEX = /(.)\1{2,}/iu;

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
export const PASSWORD_UPPERCASE_REGEX = /[A-Z]/;
export const PASSWORD_LOWERCASE_REGEX = /[a-z]/;
export const PASSWORD_DIGIT_REGEX = /\d/;
export const PASSWORD_SPECIAL_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;
export const PASSWORD_WHITESPACE_REGEX = /\s/;

export const validateFullName = (name, label = 'Họ và tên') => {
  const trimmed = String(name || '').trim().normalize('NFC');
  if (!trimmed) return `Thiếu ${label.toLowerCase()}`;

  if (!NAME_REGEX.test(trimmed)) {
    return `${label} chỉ được chứa chữ cái, không chứa số hoặc ký tự đặc biệt`;
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  if (trimmed.length > 100) {
    return `${label} tối đa 100 ký tự`;
  }
  if (words.length < 2 || trimmed.length < 4) {
    return `${label} phải gồm ít nhất 2 từ (Họ và Tên, ví dụ: Nguyễn Văn A)`;
  }

  if (REPEATED_CHAR_REGEX.test(trimmed)) {
    return `${label} không hợp lệ (vui lòng nhập họ và tên thật, ví dụ: Nguyễn Văn A)`;
  }

  return '';
};

export const validateEmailAddress = (email, label = 'Email') => {
  const trimmed = String(email || '').trim();
  if (!trimmed) return `Thiếu ${label.toLowerCase()}`;

  if (/\s/.test(trimmed)) {
    return `${label} không được chứa khoảng trắng`;
  }
  if (!trimmed.includes('@')) {
    return `${label} phải có ký tự '@' (ví dụ: ten@gmail.com)`;
  }
  if (trimmed.length > 150 || trimmed.includes('..') || !EMAIL_REGEX.test(trimmed)) {
    return `${label} không đúng định dạng (ví dụ: ten@gmail.com)`;
  }

  return '';
};

export const getPasswordChecks = (password) => {
  const pw = String(password || '');
  return [
    {
      key: 'length',
      label: `Từ ${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} ký tự`,
      passed: pw.length >= PASSWORD_MIN_LENGTH && pw.length <= PASSWORD_MAX_LENGTH,
    },
    {
      key: 'uppercase',
      label: 'Ít nhất 1 chữ in hoa (A-Z)',
      passed: PASSWORD_UPPERCASE_REGEX.test(pw),
    },
    {
      key: 'lowercase',
      label: 'Ít nhất 1 chữ thường (a-z)',
      passed: PASSWORD_LOWERCASE_REGEX.test(pw),
    },
    {
      key: 'digit',
      label: 'Ít nhất 1 chữ số (0-9)',
      passed: PASSWORD_DIGIT_REGEX.test(pw),
    },
    {
      key: 'special',
      label: 'Ít nhất 1 ký tự đặc biệt (@, #, $, !, %...)',
      passed: PASSWORD_SPECIAL_REGEX.test(pw),
    },
    {
      key: 'noSpace',
      label: 'Không chứa khoảng trắng',
      passed: pw.length > 0 && !PASSWORD_WHITESPACE_REGEX.test(pw),
    },
  ];
};

export const validatePasswordStrength = (password) => {
  const pw = String(password || '');
  if (!pw) return 'Thiếu mật khẩu';
  const failed = getPasswordChecks(pw).filter((item) => !item.passed);
  if (failed.length > 0) {
    return `Mật khẩu phải có: ${failed
      .map((f) => f.label.charAt(0).toLowerCase() + f.label.slice(1))
      .join(', ')}`;
  }
  return '';
};

export const validateOtpCode = (otp) => {
  if (!OTP_REGEX.test(String(otp || '').trim())) {
    return 'Mã OTP phải gồm đúng 6 chữ số';
  }
  return '';
};

export const validateTaxCode = (taxCode) => {
  const trimmed = String(taxCode || '').trim();
  if (!trimmed) return '';
  if (!TAX_CODE_REGEX.test(trimmed)) {
    return 'Mã số thuế không hợp lệ (10 số hoặc 10 số-3 số, VD: 0312345678)';
  }
  return '';
};

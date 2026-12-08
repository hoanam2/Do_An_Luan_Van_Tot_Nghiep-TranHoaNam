/**
 * Các biểu thức chính quy (Regex) kiểm tra đầu vào & tham số cấu hình bảo mật / OTP dùng chung.
 */
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]{2,}@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const VN_PHONE_REGEX = /^0\d{9,10}$/;
const NAME_REGEX = /^\p{L}+(?:[\s'.-]+\p{L}+)*$/u;
const REPEATED_CHAR_REGEX = /(.)\1{2,}/iu;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const OTP_REGEX = /^\d{6}$/;
const TAX_CODE_REGEX = /^\d{10}(-\d{3})?$/;

const HOURLY_MIN_HOURS = 1;
const HOURLY_MAX_HOURS = 12;
const SMALL_HOTEL_MAX_STARS = 3;

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 64;
const PASSWORD_UPPERCASE_REGEX = /[A-Z]/;
const PASSWORD_LOWERCASE_REGEX = /[a-z]/;
const PASSWORD_DIGIT_REGEX = /\d/;
const PASSWORD_SPECIAL_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;
const PASSWORD_WHITESPACE_REGEX = /\s/;

const BCRYPT_SALT_ROUNDS = 10;
const OTP_EXPIRES_MINUTES = Number(process.env.OTP_EXPIRES_MINUTES) || 10;
const OTP_RESEND_COOLDOWN_SECONDS = 60;

module.exports = {
  EMAIL_REGEX,
  VN_PHONE_REGEX,
  NAME_REGEX,
  REPEATED_CHAR_REGEX,
  DATE_REGEX,
  TIME_REGEX,
  OTP_REGEX,
  TAX_CODE_REGEX,
  HOURLY_MIN_HOURS,
  HOURLY_MAX_HOURS,
  SMALL_HOTEL_MAX_STARS,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_UPPERCASE_REGEX,
  PASSWORD_LOWERCASE_REGEX,
  PASSWORD_DIGIT_REGEX,
  PASSWORD_SPECIAL_REGEX,
  PASSWORD_WHITESPACE_REGEX,
  BCRYPT_SALT_ROUNDS,
  OTP_EXPIRES_MINUTES,
  OTP_RESEND_COOLDOWN_SECONDS,
};

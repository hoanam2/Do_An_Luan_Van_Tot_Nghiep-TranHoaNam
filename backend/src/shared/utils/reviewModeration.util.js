/**
 * Bộ lọc tự động phát hiện đánh giá vi phạm (Profanity / Spam / Quảng cáo / SĐT rác).
 * - Chuẩn hóa không dấu + có dấu để tránh lách luật.
 * - Khi phát hiện vi phạm -> tự động đặt trạng thái CHO_DUYET để Quản trị viên kiểm duyệt.
 */

const stripDiacritics = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

// Danh sách từ/cụm từ xúc phạm / thô tục (không dấu, kiểm tra ranh giới từ)
const PROFANITY_TERMS = [
  'dm',
  'dcm',
  'dkm',
  'dit',
  'du ma',
  'du me',
  'deo',
  'vcl',
  'vl',
  'cc',
  'clm',
  'ngu nhu cho',
  'mat day',
  'khon nan',
  'lua dao',
  'bon cho',
  'rac ruoi',
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'scam',
];

// Từ khóa quảng cáo / spam ngoài phạm vi đánh giá lưu trú
const SPAM_AD_PATTERNS = [
  /(https?:\/\/|www\.)\S+/i,
  /\b[a-z0-9-]+\.(com|vn|net|org|xyz|top|vip|bet|club)\b/i,
  /\b(zalo\.me|t\.me|fb\.com|bit\.ly|tinyurl)\b/i,
  /\b(inbox\s*zalo|lien\s*he\s*zalo|ket\s*ban\s*zalo|cho\s*vay|vay\s*tien|ca\s*do|nha\s*cai|tuyen\s*ctv|ban\s*sim|kiem\s*tien\s*online)\b/i,
];

// Số điện thoại Việt Nam chèn trong bình luận quảng cáo
const PHONE_SPAM_REGEX = /(?:\+84|0)(?:3|5|7|8|9)\d[\s.-]?\d{3}[\s.-]?\d{3,4}\b/;

// Ký tự lặp bất thường (>= 7 lần liên tiếp)
const REPEATED_CHAR_REGEX = /(.)\1{6,}/;

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const PROFANITY_REGEXES = PROFANITY_TERMS.map(
  (term) => new RegExp(`(?:^|[^a-z0-9])${escapeRegex(term)}(?:$|[^a-z0-9])`, 'i')
);

/**
 * Phân tích nội dung đánh giá để phát hiện dấu hiệu vi phạm tự động.
 * @param {string|null|undefined} content
 * @returns {{ isViolation: boolean, reasons: string[] }}
 */
const analyzeReviewViolation = (content) => {
  const raw = String(content || '').trim();
  if (!raw) {
    return { isViolation: false, reasons: [] };
  }

  const normalized = stripDiacritics(raw);
  const reasons = [];

  // 1. Kiểm tra ngôn từ thô tục / xúc phạm
  if (PROFANITY_REGEXES.some((rx) => rx.test(normalized))) {
    reasons.push('Chứa ngôn từ thô tục hoặc xúc phạm');
  }

  // 2. Kiểm tra đường dẫn / quảng cáo spam
  if (SPAM_AD_PATTERNS.some((rx) => rx.test(raw) || rx.test(normalized))) {
    reasons.push('Chứa liên kết ngoài hoặc nội dung quảng cáo spam');
  }

  // 3. Kiểm tra chèn số điện thoại quảng cáo
  if (PHONE_SPAM_REGEX.test(raw)) {
    reasons.push('Chứa số điện thoại cá nhân / quảng cáo');
  }

  // 4. Kiểm tra spam ký tự lặp hoặc viết IN HOA toàn bộ quá mức
  const letters = raw.match(/\p{L}/gu) || [];
  const upperLetters = raw.match(/\p{Lu}/gu) || [];
  const excessiveCaps = letters.length >= 25 && upperLetters.length / letters.length >= 0.8;
  if (REPEATED_CHAR_REGEX.test(raw) || excessiveCaps) {
    reasons.push('Nội dung có dấu hiệu spam ký tự lặp hoặc viết hoa quá mức');
  }

  return {
    isViolation: reasons.length > 0,
    reasons,
  };
};

module.exports = {
  analyzeReviewViolation,
};

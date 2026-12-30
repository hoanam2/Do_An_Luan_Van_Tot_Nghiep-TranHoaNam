/**
 * Bộ xử lý ngữ nghĩa tiếng Việt nội bộ (Local Semantic Fallback)
 * dùng khi Google Gemini API chưa cấu hình hoặc hết hạn mức (402/429).
 *
 * Kết hợp:
 * 1. Trích xuất bộ lọc cấu trúc tiếng Việt (địa điểm, khoảng giá VNĐ, hạng sao, số khách, đặt theo giờ, tiện ích).
 * 2. Sinh vector đặc trưng 256 chiều (từ khóa chuẩn hóa + nhóm đồng nghĩa ngữ nghĩa + character 3-gram)
 *    để tính độ tương đồng bằng thư viện compute-cosine-similarity.
 */
const slugify = require('slugify');
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');

dayjs.extend(utc);
dayjs.extend(timezone);

const VN_TZ = 'Asia/Ho_Chi_Minh';

const VECTOR_DIM = 256;

const SYNONYM_GROUPS = [
  ['may chieu', 'netflix', 'cine', 'rap phim', 'xem phim', 'smart tv', 'tivi'],
  ['bon tam', 'bathtub', 'jacuzzi', 'spa', 'ngam minh', 'thu gian'],
  ['ban cong', 'cua so', 'view', 'thoang', 'huong pho', 'huong bien', 'huong vuon'],
  ['theo gio', 'nghi trua', 'vai tieng', 'linh hoat', 'ngan han'],
  ['ho boi', 'be boi', 'boi loi', 'vo cuc', 'pool'],
  ['cap doi', 'vo chong', 'lang man', 'hen ho', 'rieng tu', 'am cung', 'cozy', 'sweet', 'doi gio', 'chill', 'thu gian', 'nghi duong'],
  ['gia re', 'binh dan', 'tiet kiem', 'mini', 'nha nghi', 'sinh vien'],
  ['sang trong', 'cao cap', 'vip', 'luxury', 'resort', 'villa', '5 sao', 'boutique'],
  ['cong tac', 'lam viec', 'wifi', 'trung tam', 'san bay', 'yen tinh', 'cach am'],
  ['gia dinh', 'nhom ban', 'rong rai', 'bep', 'can ho', 'homestay'],
  ['gan bien', 'bai bien', 'bien', 'ocean', 'beach'],
  ['san vuon', 'cay xanh', 'thien nhien', 'doi thong', 'da lat'],
];

const KNOWN_LOCATIONS = [
  { match: ['quan 1', 'q1', 'q.1'], value: 'Quận 1' },
  { match: ['quan 3', 'q3', 'q.3'], value: 'Quận 3' },
  { match: ['quan 4', 'q4', 'q.4'], value: 'Quận 4' },
  { match: ['quan 5', 'q5', 'q.5'], value: 'Quận 5' },
  { match: ['quan 6', 'q6', 'q.6'], value: 'Quận 6' },
  { match: ['quan 7', 'q7', 'q.7'], value: 'Quận 7' },
  { match: ['quan 8', 'q8', 'q.8', 'trung son'], value: 'Quận 8' },
  { match: ['quan 10', 'q10', 'q.10'], value: 'Quận 10' },
  { match: ['quan 11', 'q11', 'q.11'], value: 'Quận 11' },
  { match: ['binh thanh'], value: 'Bình Thạnh' },
  { match: ['phu nhuan'], value: 'Phú Nhuận' },
  { match: ['tan binh'], value: 'Tân Bình' },
  { match: ['go vap'], value: 'Gò Vấp' },
  { match: ['thu duc'], value: 'Thủ Đức' },
  { match: ['ho chi minh', 'sai gon', 'tphcm', 'hcm'], value: 'TP. Hồ Chí Minh' },
  { match: ['da nang'], value: 'Đà Nẵng' },
  { match: ['ha noi'], value: 'Hà Nội' },
  { match: ['da lat'], value: 'Đà Lạt' },
  { match: ['nha trang'], value: 'Nha Trang' },
  { match: ['phu quoc'], value: 'Phú Quốc' },
];

const AMENITY_PATTERNS = [
  { keywords: ['may chieu', 'cine', 'netflix'], label: 'Máy chiếu / Netflix' },
  { keywords: ['bon tam', 'bathtub', 'jacuzzi'], label: 'Bồn tắm nằm' },
  { keywords: ['ban cong'], label: 'Ban công' },
  { keywords: ['cua so'], label: 'Cửa sổ thoáng' },
  { keywords: ['ho boi', 'be boi'], label: 'Hồ bơi' },
  { keywords: ['smart tv', 'tivi'], label: 'Smart TV' },
  { keywords: ['may lanh', 'dieu hoa'], label: 'Máy lạnh' },
  { keywords: ['wifi', 'wi-fi'], label: 'Wi-Fi' },
  { keywords: ['bep'], label: 'Bếp mini' },
  { keywords: ['gui xe', 'bai xe', 'dau xe'], label: 'Bãi đỗ xe' },
];

const normalizeVi = (text) =>
  slugify(String(text || ''), {
    lower: true,
    locale: 'vi',
    replacement: ' ',
    strict: true,
    trim: true,
  });

const normalizeKeepPunct = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

const hashToken = (token) => {
  let h = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % VECTOR_DIM;
};

/**
 * Tạo vector ngữ nghĩa 256 chiều chuẩn hóa L2 từ văn bản tiếng Việt.
 */
const buildLocalSemanticVector = (text) => {
  const norm = normalizeVi(text);
  const vec = new Array(VECTOR_DIM).fill(0);
  if (!norm) return vec;

  const words = norm.split(/\s+/).filter(Boolean);

  // 1. Trọng số từ đơn và cụm 2 từ (bi-gram)
  for (let i = 0; i < words.length; i += 1) {
    vec[hashToken(`w:${words[i]}`)] += 1.5;
    if (i + 1 < words.length) {
      vec[hashToken(`bg:${words[i]}_${words[i + 1]}`)] += 2.2;
    }
  }

  // 2. Mở rộng theo nhóm khái niệm đồng nghĩa ngữ nghĩa
  SYNONYM_GROUPS.forEach((group, gIdx) => {
    if (group.some((kw) => norm.includes(kw))) {
      vec[hashToken(`syn_group_${gIdx}`)] += 3.5;
    }
  });

  // 3. Character 3-gram giúp khớp gần đúng lỗi chính tả nhẹ
  const compact = norm.replace(/\s+/g, '_');
  for (let i = 0; i <= compact.length - 3; i += 1) {
    vec[hashToken(`c3:${compact.slice(i, i + 3)}`)] += 0.35;
  }

  // Chuẩn hóa L2
  const normLen = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (normLen > 0) {
    for (let i = 0; i < vec.length; i += 1) {
      vec[i] = Math.round((vec[i] / normLen) * 100000) / 100000;
    }
  }
  return vec;
};

const parsePriceAmount = (numStr, unit) => {
  const n = Number(String(numStr).replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  if (['trieu', 'tr', 'cu'].includes(unit)) return Math.round(n * 1_000_000);
  if (['xi', 'lit'].includes(unit)) return Math.round(n * 100_000);
  if (['k', 'nghin', 'ngan', 'canh'].includes(unit)) return Math.round(n * 1_000);
  return n >= 10_000 ? Math.round(n) : null;
};

/**
 * Chuẩn hóa các cách nói tiền lóng tiếng Việt về dạng số chuẩn trước khi chạy regex giá.
 * VD: "củ rưỡi" -> "1.5 cu", "2 củ rưỡi" -> "2.5 cu", "nửa củ" -> "500 k", "triệu rưỡi" -> "1.5 trieu".
 */
const normalizeSlangMoney = (rawText) => {
  // Xử lý từ số có dấu dễ nhầm trước khi bỏ dấu (tránh "tầm củ rưỡi" bị nhầm thành "tám củ rưỡi" = 8.5 triệu)
  let s = String(rawText || '')
    .toLowerCase()
    .replace(/\btám\s+(củ|triệu|tr|xị|lít|trăm)\b/g, '8 $1')
    .replace(/\bbốn\s+(củ|triệu|tr|xị|lít|trăm)\b/g, '4 $1')
    .replace(/\bnăm\s+(củ|triệu|tr|xị|lít|trăm)\b/g, '5 $1');

  s = normalizeKeepPunct(s);

  const wordNumMap = {
    mot: '1',
    hai: '2',
    ba: '3',
    sau: '6',
    bay: '7',
    chin: '9',
    muoi: '10',
  };
  s = s.replace(
    /\b(mot|hai|ba|sau|bay|chin|muoi)\s+(cu|trieu|tr|xi|lit|tram)\b/g,
    (_, w, u) => `${wordNumMap[w]} ${u}`
  );
  // "nửa củ" / "nửa triệu" -> 500k
  s = s.replace(/\bnua\s+(?:cu|trieu|tr)\b/g, '500 k');
  // "2 củ rưỡi" / "1 triệu rưỡi" -> 2.5 cu / 1.5 trieu
  s = s.replace(/\b(\d+)\s*(cu|trieu|tr)\s*ruoi\b/g, (_, n, u) => `${Number(n) + 0.5} ${u}`);
  // "củ rưỡi" / "triệu rưỡi" (không có số đứng trước -> mặc định 1.5 triệu)
  s = s.replace(/\b(?:cu|trieu)\s*ruoi\b/g, '1.5 trieu');
  // "5 trăm" -> 500k
  s = s.replace(/\b(\d+)\s*tram(?:\s*(?:ngan|nghin|k))?\b/g, (_, n) => `${Number(n) * 100} k`);
  // "tầm củ" / "khoảng củ" / "dưới củ" -> 1 trieu
  s = s.replace(/\b(tam|khoang|duoi|gia)\s+cu\b/g, '$1 1 trieu');
  return s;
};

const extractDatesLocally = (rawQuery) => {
  const text = String(rawQuery || '').trim();
  const norm = normalizeKeepPunct(text);
  const nowVn = dayjs().tz(VN_TZ).startOf('day');
  const currentYear = nowVn.year();

  // 1. Dạng YYYY-MM-DD (VD: 2026-12-20 đến 2026-12-22)
  const isoMatches = text.match(/\b(\d{4}-\d{2}-\d{2})\b/g);
  if (isoMatches && isoMatches.length >= 2) {
    return { ngay_nhan_phong: isoMatches[0], ngay_tra_phong: isoMatches[1] };
  }

  // 2. Dạng DD/MM/YYYY hoặc DD/MM (VD: 20/12 đến 22/12 hoặc 20/12/2026 - 22/12/2026)
  const dmyMatches = [...text.matchAll(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?\b/g)];
  if (dmyMatches.length >= 2) {
    const toIso = (m) => {
      const dd = String(Number(m[1])).padStart(2, '0');
      const mm = String(Number(m[2])).padStart(2, '0');
      const yyyy = m[3] ? Number(m[3]) : currentYear;
      const candidate = dayjs.tz(`${yyyy}-${mm}-${dd}`, VN_TZ);
      return candidate.isValid() ? candidate.format('YYYY-MM-DD') : null;
    };
    const d1 = toIso(dmyMatches[0]);
    const d2 = toIso(dmyMatches[1]);
    if (d1 && d2 && d2 > d1) {
      return { ngay_nhan_phong: d1, ngay_tra_phong: d2 };
    }
  }

  // 3. Ngày tương đối tự nhiên (VD: "cuối tuần sau", "cuối tuần này", "ngày mai", "hôm nay")
  const nightsMatch = norm.match(/\b(\d+)\s*dem\b/);
  const nights = nightsMatch ? Math.min(14, Math.max(1, Number(nightsMatch[1]))) : 1;
  const dow = nowVn.day(); // 0 = CN, 6 = T7

  if (/cuoi tuan (?:sau|toi)/.test(norm)) {
    const daysUntilThisSat = (6 - dow + 7) % 7;
    const nextSat = nowVn.add(daysUntilThisSat + 7, 'day');
    return {
      ngay_nhan_phong: nextSat.format('YYYY-MM-DD'),
      ngay_tra_phong: nextSat.add(nights, 'day').format('YYYY-MM-DD'),
    };
  }
  if (/cuoi tuan(?: nay)?/.test(norm)) {
    const daysUntilSat = dow === 6 ? 0 : (6 - dow + 7) % 7;
    const sat = nowVn.add(daysUntilSat, 'day');
    return {
      ngay_nhan_phong: sat.format('YYYY-MM-DD'),
      ngay_tra_phong: sat.add(nights, 'day').format('YYYY-MM-DD'),
    };
  }
  if (/\b(?:ngay mai|tu mai)\b/.test(norm)) {
    const tmr = nowVn.add(1, 'day');
    return {
      ngay_nhan_phong: tmr.format('YYYY-MM-DD'),
      ngay_tra_phong: tmr.add(nights, 'day').format('YYYY-MM-DD'),
    };
  }
  if (/\bhom nay\b/.test(norm) && !/theo gio|nghi trua|vai tieng/.test(norm)) {
    return {
      ngay_nhan_phong: nowVn.format('YYYY-MM-DD'),
      ngay_tra_phong: nowVn.add(nights, 'day').format('YYYY-MM-DD'),
    };
  }

  return { ngay_nhan_phong: null, ngay_tra_phong: null };
};

/**
 * Trích xuất bộ lọc cấu trúc từ câu tiếng Việt khi Gemini không khả dụng.
 */
const extractFiltersLocally = (userQuery) => {
  const norm = normalizeVi(userQuery);
  const priceText = normalizeSlangMoney(userQuery);
  const { ngay_nhan_phong, ngay_tra_phong } = extractDatesLocally(userQuery);

  let tinh_thanh = null;
  for (const loc of KNOWN_LOCATIONS) {
    if (loc.match.some((m) => new RegExp(`(^|\\s)${m}(\\s|$)`).test(norm))) {
      tinh_thanh = loc.value;
      break;
    }
  }

  let hang_sao_min = null;
  const starMatch = norm.match(/([1-5])\s*sao/);
  if (starMatch) hang_sao_min = Number(starMatch[1]);

  let max_price = null;
  let min_price = null;

  const UNIT_PATTERN = '(trieu|tr|cu|k|nghin|ngan|canh|xi|lit)';
  // 1. Khoảng giá "từ X đến Y" (VD: "từ 100k đến 200k 1 giờ", "từ 500 ngàn đến 1 củ rưỡi")
  const rangePriceMatch = priceText.match(
    new RegExp(`(?:tu|khoang)\\s*(\\d+(?:[.,]\\d+)?)\\s*${UNIT_PATTERN}\\s*(?:den|toi|-)\\s*(\\d+(?:[.,]\\d+)?)\\s*${UNIT_PATTERN}`)
  );
  if (rangePriceMatch) {
    min_price = parsePriceAmount(rangePriceMatch[1], rangePriceMatch[2]);
    max_price = parsePriceAmount(rangePriceMatch[3], rangePriceMatch[4]);
  } else {
    const maxPriceMatch = priceText.match(
      new RegExp(`(?:duoi|toi da|khong qua|tam|khoang|gia)\\s*(\\d+(?:[.,]\\d+)?)\\s*${UNIT_PATTERN}`)
    );
    if (maxPriceMatch) {
      max_price = parsePriceAmount(maxPriceMatch[1], maxPriceMatch[2]);
    }

    const minPriceMatch = priceText.match(
      new RegExp(`(?:tu|tren|toi thieu)\\s*(\\d+(?:[.,]\\d+)?)\\s*${UNIT_PATTERN}`)
    );
    if (minPriceMatch) {
      min_price = parsePriceAmount(minPriceMatch[1], minPriceMatch[2]);
    }

    // 2. Giá đi thẳng không có từ đệm (VD: "200 ngàn 1 giờ", "500 ngàn 1 đêm", "củ rưỡi", "1.2 triệu")
    if (!max_price && !min_price) {
      const barePriceMatch = priceText.match(new RegExp(`\\b(\\d+(?:[.,]\\d+)?)\\s*${UNIT_PATTERN}\\b`));
      if (barePriceMatch) {
        max_price = parsePriceAmount(barePriceMatch[1], barePriceMatch[2]);
      }
    }
  }

  // Xác định đơn vị giá (THEO_GIO vs THEO_DEM) từ câu truy vấn
  const hasHourlyPriceCue =
    /(?:\d+(?:[.,]\d+)?\s*(?:trieu|tr|k|nghin|ngan)\s*(?:\/|\s+(?:1|mot|moi)\s+)?\s*(?:gio|tieng))|(?:theo gio|nghi trua|vai tieng|\/\s*gio|\/\s*tieng|\b1\s*gio\b|\b1\s*tieng\b|\bmoi\s*gio\b|\bmoi\s*tieng\b)/.test(
      priceText
    );
  const hasNightlyPriceCue =
    /(?:\d+(?:[.,]\d+)?\s*(?:trieu|tr|k|nghin|ngan)\s*(?:\/|\s+(?:1|mot|moi)\s+)?\s*(?:dem|ngay))|(?:qua dem|theo dem|theo ngay|\/\s*dem|\/\s*ngay|\b1\s*dem\b|\bmoi\s*dem\b)/.test(
      priceText
    );

  let price_unit = null;
  if (min_price || max_price) {
    if (hasHourlyPriceCue && !hasNightlyPriceCue) {
      price_unit = 'THEO_GIO';
    } else {
      price_unit = 'THEO_DEM';
    }
  }

  let so_khach = null;
  const guestMatch = norm.match(/(\d+)\s*(?:nguoi|khach|vo chong|dua|ban)/);
  if (guestMatch) {
    const g = Number(guestMatch[1]);
    if (g >= 1 && g <= 20) so_khach = g;
  } else if (['cap doi', 'vo chong', 'nguoi yeu', 'hen ho', 'honeymoon'].some((kw) => norm.includes(kw))) {
    so_khach = 2;
  } else if (['gia dinh', 'nhom ban'].some((kw) => norm.includes(kw))) {
    so_khach = 4;
  }

  const cho_phep_dat_theo_gio = hasHourlyPriceCue ? true : null;

  const tien_ich = AMENITY_PATTERNS.filter((p) =>
    p.keywords.some((kw) => norm.includes(kw))
  ).map((p) => p.label);

  return {
    tinh_thanh,
    hang_sao_min,
    min_price,
    max_price,
    price_unit,
    so_khach,
    cho_phep_dat_theo_gio,
    ngay_nhan_phong,
    ngay_tra_phong,
    tien_ich,
    semantic_query: userQuery,
  };
};

module.exports = {
  buildLocalSemanticVector,
  extractFiltersLocally,
};

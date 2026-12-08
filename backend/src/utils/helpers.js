const crypto = require('crypto');
const dateTimeUtils = require('./dateTime.util');
const validationUtils = require('./validation.util');

const toSlug = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const parseNumberArray = (input) => {
  if (!input) return [];
  const rawList = Array.isArray(input) ? input : String(input).split(',');
  return [
    ...new Set(
      rawList
        .map((v) => Number(String(v).trim()))
        .filter((n) => Number.isInteger(n) && n > 0)
    ),
  ];
};

/**
 * Chính sách đặt theo giờ hoàn toàn do Nhà cung cấp tự cấu hình (cho_phep_dat_theo_gio),
 * không phụ thuộc vào số hạng sao của khách sạn.
 */
const isHourlyAllowedForHotel = (hotel) => Boolean(hotel?.cho_phep_dat_theo_gio);

const getEffectiveHourlyPrice = (roomType) => {
  const explicit = Number(roomType?.gia_theo_gio);
  if (Number.isFinite(explicit) && explicit > 0) return explicit;
  const nightly = Number(roomType?.gia_moi_dem) || 0;
  return Math.max(50000, Math.round((nightly * 0.25) / 10000) * 10000);
};

const buildAvailableRoomFilter = (checkInStr, checkOutStr) => ({
  trang_thai_phong: { notIn: ['BAO_TRI', 'TAM_NGUNG'] },
  chi_tiet_dat_phong: {
    none: {
      don_dat_phong: {
        trang_thai_don: { notIn: ['DA_HUY', 'TU_CHOI'] },
        ngay_nhan_phong: { lt: new Date(`${checkOutStr}T00:00:00.000Z`) },
        ngay_tra_phong: { gt: new Date(`${checkInStr}T00:00:00.000Z`) },
      },
    },
  },
});

const maskPhone = (phone) => {
  const s = String(phone || '').trim();
  if (s.length < 7) return s;
  return `${s.slice(0, 3)}****${s.slice(-3)}`;
};

const maskEmail = (email) => {
  const [local = '', domain = ''] = String(email || '').split('@');
  if (!domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
};

const generateOtpCode = () => String(crypto.randomInt(100000, 1000000));

const generateTransactionCode = (method) => {
  const prefix = String(method || 'PAY').slice(0, 4).toUpperCase();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${Date.now()}-${rand}`;
};

const fillTwelveMonths = (byMonthMap) => {
  const result = [];
  for (let m = 1; m <= 12; m += 1) {
    const row = byMonthMap.get(m);
    const doanhThu = row ? row.doanh_thu : 0;
    const hoaHong = row ? row.phi_hoa_hong : 0;
    result.push({
      thang: m,
      so_don: row ? row.so_don : 0,
      doanh_thu: doanhThu,
      phi_hoa_hong: hoaHong,
      thuc_nhan_ncc: doanhThu - hoaHong,
    });
  }
  return result;
};

module.exports = {
  ...validationUtils,
  ...dateTimeUtils,
  toSlug,
  parseNumberArray,
  isHourlyAllowedForHotel,
  getEffectiveHourlyPrice,
  buildAvailableRoomFilter,
  maskPhone,
  maskEmail,
  generateOtpCode,
  generateTransactionCode,
  fillTwelveMonths,
};

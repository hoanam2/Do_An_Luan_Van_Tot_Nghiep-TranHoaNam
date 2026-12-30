const crypto = require('crypto');
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');

dayjs.extend(utc);
dayjs.extend(timezone);

const VN_TZ = 'Asia/Ho_Chi_Minh';
const DEFAULT_VNP_URL = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const DEFAULT_RETURN_URL = 'http://localhost:5173/payment/vnpay-return';

const VNPAY_RESPONSE_MESSAGES = {
  '00': 'Giao dịch thanh toán VNPAY thành công.',
  '07': 'Trừ tiền thành công nhưng giao dịch bị nghi ngờ (liên quan tới lừa đảo/bất thường).',
  '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng.',
  '10': 'Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.',
  '11': 'Đã hết hạn chờ thanh toán (15 phút). Đơn đặt phòng đã tự động hủy.',
  '12': 'Thẻ/Tài khoản của khách hàng bị khóa.',
  '13': 'Nhập sai mật khẩu xác thực giao dịch (OTP).',
  '24': 'Khách hàng đã hủy giao dịch thanh toán trên cổng VNPAY.',
  '51': 'Tài khoản không đủ số dư để thực hiện giao dịch.',
  '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày.',
  '75': 'Ngân hàng thanh toán đang bảo trì.',
  '79': 'Nhập sai mật khẩu thanh toán quá số lần quy định.',
  '99': 'Giao dịch không thành công do lỗi từ cổng thanh toán.',
};

const getVnpayConfig = () => {
  const tmnCode = String(process.env.VNP_TMN_CODE || '').trim();
  const hashSecret = String(process.env.VNP_HASH_SECRET || '').trim();
  const paymentUrl = String(process.env.VNP_URL || DEFAULT_VNP_URL).trim();
  const clientUrl = String(process.env.CLIENT_URL || 'http://localhost:5173')
    .trim()
    .replace(/\/$/, '');
  const returnUrl = String(process.env.VNP_RETURN_URL || `${clientUrl}/payment/vnpay-return`).trim();

  return { tmnCode, hashSecret, paymentUrl, returnUrl };
};

const isVnpayConfigured = () => {
  const { tmnCode, hashSecret } = getVnpayConfig();
  if (!tmnCode || !hashSecret) return false;
  if (tmnCode.toUpperCase().includes('YOUR_') || hashSecret.toUpperCase().includes('YOUR_')) {
    return false;
  }
  return true;
};

/**
 * Sắp xếp key tăng dần theo chuẩn VNPAY 2.1.0 và encode value (%20 -> '+').
 */
const sortAndEncodeVnpParams = (obj) => {
  const sorted = {};
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined && obj[k] !== null && obj[k] !== '')
    .sort();

  for (const key of keys) {
    sorted[encodeURIComponent(key)] = encodeURIComponent(String(obj[key])).replace(/%20/g, '+');
  }
  return sorted;
};

const buildSignData = (sortedEncodedParams) =>
  Object.keys(sortedEncodedParams)
    .map((k) => `${k}=${sortedEncodedParams[k]}`)
    .join('&');

const computeHmacSha512 = (secret, signData) =>
  crypto.createHmac('sha512', secret).update(Buffer.from(signData, 'utf-8')).digest('hex');

/**
 * Khởi tạo URL chuyển hướng sang cổng thanh toán VNPAY Sandbox (hiệu lực 15 phút).
 */
const buildVnpayPaymentUrl = ({
  txnRef,
  amount,
  orderInfo,
  ipAddr = '127.0.0.1',
  bankCode = '',
  expireMinutes = 15,
}) => {
  const { tmnCode, hashSecret, paymentUrl, returnUrl } = getVnpayConfig();
  const nowVn = dayjs().tz(VN_TZ);
  const createDate = nowVn.format('YYYYMMDDHHmmss');
  const expireDate = nowVn.add(expireMinutes, 'minute').format('YYYYMMDDHHmmss');

  const rawIp = String(ipAddr || '127.0.0.1').split(',')[0].trim();
  const cleanIp = rawIp === '::1' || rawIp.startsWith('::ffff:') ? '127.0.0.1' : rawIp;

  const vnpParams = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: String(txnRef),
    vnp_OrderInfo: String(orderInfo || `Thanh toan don dat phong ${txnRef}`),
    vnp_OrderType: 'other',
    vnp_Amount: Math.round(Number(amount) * 100),
    vnp_ReturnUrl: returnUrl || DEFAULT_RETURN_URL,
    vnp_IpAddr: cleanIp,
    vnp_CreateDate: createDate,
    vnp_ExpireDate: expireDate,
  };

  if (bankCode) {
    vnpParams.vnp_BankCode = String(bankCode).trim();
  }

  const sortedParams = sortAndEncodeVnpParams(vnpParams);
  const signData = buildSignData(sortedParams);
  const secureHash = computeHmacSha512(hashSecret, signData);

  return `${paymentUrl}?${signData}&vnp_SecureHash=${secureHash}`;
};

/**
 * Xác thực chữ ký HMAC-SHA512 trả về từ VNPAY (Return URL & IPN Webhook).
 */
const verifyVnpaySignature = (rawQuery = {}) => {
  const { hashSecret } = getVnpayConfig();
  if (!hashSecret) return false;

  const receivedHash = String(rawQuery.vnp_SecureHash || '').trim().toLowerCase();
  if (!receivedHash) return false;

  const cloned = { ...rawQuery };
  delete cloned.vnp_SecureHash;
  delete cloned.vnp_SecureHashType;

  const sortedParams = sortAndEncodeVnpParams(cloned);
  const signData = buildSignData(sortedParams);
  const expectedHash = computeHmacSha512(hashSecret, signData).toLowerCase();

  const bufA = Buffer.from(receivedHash, 'utf-8');
  const bufB = Buffer.from(expectedHash, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const getVnpayResponseMessage = (code) => {
  const key = String(code || '').trim();
  return VNPAY_RESPONSE_MESSAGES[key] || VNPAY_RESPONSE_MESSAGES['99'];
};

module.exports = {
  getVnpayConfig,
  isVnpayConfigured,
  buildVnpayPaymentUrl,
  verifyVnpaySignature,
  getVnpayResponseMessage,
};

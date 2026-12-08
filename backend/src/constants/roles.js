/**
 * Định nghĩa chuẩn vai trò người dùng (RBAC) và bảng ánh xạ tên vai trò linh hoạt.
 */
const ROLES = Object.freeze({
  USER: 'USER',
  VENDOR: 'VENDOR',
  ADMIN: 'ADMIN',
});

const ROLE_ALIAS_MAP = Object.freeze({
  USER: ROLES.USER,
  CUSTOMER: ROLES.USER,
  KHACH_HANG: ROLES.USER,
  'KHACH HANG': ROLES.USER,
  'KHÁCH HÀNG': ROLES.USER,

  VENDOR: ROLES.VENDOR,
  SUPPLIER: ROLES.VENDOR,
  NHA_CUNG_CAP: ROLES.VENDOR,
  'NHA CUNG CAP': ROLES.VENDOR,
  'NHÀ CUNG CẤP': ROLES.VENDOR,
  CHU_KHACH_SAN: ROLES.VENDOR,

  ADMIN: ROLES.ADMIN,
  QUAN_TRI: ROLES.ADMIN,
  QUAN_TRI_VIEN: ROLES.ADMIN,
  'QUẢN TRỊ VIÊN': ROLES.ADMIN,
});

const normalizeRole = (rawRole) => {
  if (!rawRole) return '';
  const key = String(rawRole).trim().toUpperCase();
  return ROLE_ALIAS_MAP[key] || key;
};

module.exports = {
  ROLES,
  ROLE_ALIAS_MAP,
  normalizeRole,
};

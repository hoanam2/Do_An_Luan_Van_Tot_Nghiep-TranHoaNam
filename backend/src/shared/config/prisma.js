const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

/**
 * Tự động tạo DATABASE_URL từ DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME
 * nếu người dùng chưa khai báo sẵn DATABASE_URL trong backend/.env.
 */
const buildDatabaseUrl = () => {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const user = encodeURIComponent(process.env.DB_USER || 'postgres');
  const pass = encodeURIComponent(process.env.DB_PASSWORD || '');
  const host = process.env.DB_HOST || 'localhost';
  const port = process.env.DB_PORT || '5432';
  const dbName = process.env.DB_NAME || 'hotel_booking_db';
  return `postgresql://${user}:${pass}@${host}:${port}/${dbName}?schema=public`;
};

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = buildDatabaseUrl();
}

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL,
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

/**
 * Tiện ích chuyển đổi BigInt / Prisma Decimal sang Number an toàn cho JSON response.
 */
const toNum = (val) => {
  if (val === null || val === undefined) return null;
  return Number(val);
};

const toBigInt = (val) => {
  if (val === null || val === undefined || val === '') return null;
  return BigInt(val);
};

const toIsoDate = (d) => {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
};

module.exports = {
  prisma,
  toNum,
  toBigInt,
  toIsoDate,
  buildDatabaseUrl,
};

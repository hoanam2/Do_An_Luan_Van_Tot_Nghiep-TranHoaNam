const db = require('../../shared/config/db');

/**
 * Migration idempotent bổ sung cột khach_san.loai_hinh (Loại hình lưu trú do NCC khai báo)
 * để phân loại khách sạn nhỏ / mini / homestay / khách sạn tiêu chuẩn / resort mà không phụ thuộc số sao.
 */
const migrate = async () => {
  await db.query(`
    ALTER TABLE khach_san
      ADD COLUMN IF NOT EXISTS loai_hinh VARCHAR(30) NOT NULL DEFAULT 'KHACH_SAN'
  `);

  // Gán loại hình khởi tạo hợp lý cho dữ liệu mẫu đang có
  await db.query(`
    UPDATE khach_san
    SET loai_hinh = CASE
      WHEN LOWER(ten_khachsan) LIKE '%mini%' OR LOWER(ten_khachsan) LIKE '%motel%' THEN 'KHACH_SAN_MINI'
      WHEN LOWER(ten_khachsan) LIKE '%resort%' THEN 'RESORT'
      WHEN LOWER(ten_khachsan) LIKE '%villa%' THEN 'VILLA'
      WHEN LOWER(ten_khachsan) LIKE '%boutique%' THEN 'BOUTIQUE'
      WHEN LOWER(ten_khachsan) LIKE '%homestay%' THEN 'HOMESTAY'
      WHEN cho_phep_dat_theo_gio = TRUE THEN 'KHACH_SAN_MINI'
      ELSE 'KHACH_SAN'
    END
    WHERE loai_hinh = 'KHACH_SAN'
  `);

  const rows = await db.query(
    `SELECT id_khachsan, ten_khachsan, loai_hinh, cho_phep_dat_theo_gio FROM khach_san ORDER BY id_khachsan ASC`
  );
  console.log('[Migrate PropertyType] Đã cập nhật cột khach_san.loai_hinh:');
  for (const r of rows.rows) {
    console.log(
      `  - #${r.id_khachsan} ${r.ten_khachsan} | Loại hình: ${r.loai_hinh} | Theo giờ: ${r.cho_phep_dat_theo_gio}`
    );
  }
};

migrate()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Migrate PropertyType] Lỗi:', err.message);
    process.exit(1);
  });

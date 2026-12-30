const db = require('../../shared/config/db');

/**
 * Migration idempotent bổ sung tính năng Đặt phòng theo giờ cho khách sạn nhỏ:
 * 1. khach_san.cho_phep_dat_theo_gio (BOOLEAN DEFAULT FALSE) -> tự bật cho KS <= 3 sao
 * 2. loai_phong.gia_theo_gio (NUMERIC(12,2)) -> tự gán giá theo giờ gợi ý cho KS đã bật
 * 3. don_dat_phong: loai_dat_phong, gio_nhan_phong, gio_tra_phong, so_gio + cập nhật CHECK constraint
 */
const migrate = async () => {
  await db.query(`
    ALTER TABLE khach_san
      ADD COLUMN IF NOT EXISTS cho_phep_dat_theo_gio BOOLEAN NOT NULL DEFAULT FALSE
  `);

  await db.query(`
    ALTER TABLE loai_phong
      ADD COLUMN IF NOT EXISTS gia_theo_gio NUMERIC(12, 2)
  `);

  await db.query(`
    ALTER TABLE loai_phong
      DROP CONSTRAINT IF EXISTS loai_phong_gia_theo_gio_check
  `);
  await db.query(`
    ALTER TABLE loai_phong
      ADD CONSTRAINT loai_phong_gia_theo_gio_check
      CHECK (gia_theo_gio IS NULL OR gia_theo_gio >= 0)
  `);

  await db.query(`
    ALTER TABLE don_dat_phong
      ADD COLUMN IF NOT EXISTS loai_dat_phong VARCHAR(20) NOT NULL DEFAULT 'THEO_DEM',
      ADD COLUMN IF NOT EXISTS gio_nhan_phong VARCHAR(5),
      ADD COLUMN IF NOT EXISTS gio_tra_phong VARCHAR(5),
      ADD COLUMN IF NOT EXISTS so_gio INTEGER
  `);

  await db.query(`
    ALTER TABLE don_dat_phong
      DROP CONSTRAINT IF EXISTS don_dat_phong_check
  `);
  await db.query(`
    ALTER TABLE don_dat_phong
      ADD CONSTRAINT don_dat_phong_check CHECK (
        (loai_dat_phong = 'THEO_DEM' AND ngay_tra_phong > ngay_nhan_phong)
        OR
        (loai_dat_phong = 'THEO_GIO' AND ngay_tra_phong >= ngay_nhan_phong AND so_gio >= 1 AND so_gio <= 12)
      )
  `);

  // Tự động bật đặt theo giờ cho các khách sạn nhỏ (1 - 3 sao) đang có sẵn
  const updatedHotels = await db.query(`
    UPDATE khach_san
    SET cho_phep_dat_theo_gio = TRUE
    WHERE hang_sao IS NOT NULL AND hang_sao <= 3 AND cho_phep_dat_theo_gio = FALSE
    RETURNING id_khachsan, ten_khachsan, hang_sao
  `);

  // Gợi ý giá theo giờ mặc định (~25% giá đêm, làm tròn 10.000đ, tối thiểu 50.000đ) cho loại phòng chưa có giá giờ
  await db.query(`
    UPDATE loai_phong lp
    SET gia_theo_gio = GREATEST(50000, ROUND((lp.gia_moi_dem * 0.25) / 10000.0) * 10000)
    FROM khach_san ks
    WHERE lp.id_khachsan = ks.id_khachsan
      AND ks.cho_phep_dat_theo_gio = TRUE
      AND lp.gia_theo_gio IS NULL
  `);

  console.log('[Migrate Hourly] Đã cập nhật schema đặt phòng theo giờ thành công.');
  if (updatedHotels.rows.length > 0) {
    console.log(
      '[Migrate Hourly] Đã tự bật đặt theo giờ cho khách sạn nhỏ (<= 3 sao):',
      updatedHotels.rows.map((h) => `#${h.id_khachsan} ${h.ten_khachsan} (${h.hang_sao}★)`).join(', ')
    );
  }
};

migrate()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Migrate Hourly] Lỗi:', err.message);
    process.exit(1);
  });

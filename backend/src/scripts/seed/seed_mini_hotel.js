const bcrypt = require('bcryptjs');
const { prisma } = require('../../shared/config/prisma');

/**
 * Seed idempotent 1 Nhà cung cấp mẫu + 1 Khách sạn nhỏ (2 sao) hỗ trợ thuê theo giờ (2h, 3h, 4h...) & qua đêm.
 * Tài khoản NCC: vendor.mini@smarthotel.vn / Vendor@123
 */
const seedMiniHotel = async () => {
  const vendorRole = await prisma.vai_tro.findFirst({
    where: { ten_vaitro: { equals: 'VENDOR', mode: 'insensitive' } },
  });
  if (!vendorRole) {
    throw new Error('Chưa tìm thấy vai trò VENDOR trong bảng vai_tro.');
  }

  const email = 'vendor.mini@smarthotel.vn';
  const passwordHash = await bcrypt.hash('Vendor@123', 10);

  let user = await prisma.nguoi_dung.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.nguoi_dung.create({
      data: {
        id_vaitro: vendorRole.id_vaitro,
        ho_ten: 'Phạm Minh Tuấn',
        email,
        mat_khau: passwordHash,
        sdt: null,
        trang_thai_tk: 'HOAT_DONG',
      },
    });
  }

  let vendor = await prisma.ho_so_ncc.findUnique({
    where: { id_nguoidung: user.id_nguoidung },
  });
  if (!vendor) {
    vendor = await prisma.ho_so_ncc.create({
      data: {
        id_nguoidung: user.id_nguoidung,
        ten_doanh_nghiep: 'Saigon Mini Stay & Cozy Rooms',
        ma_so_thue: '0319888777',
        so_tai_khoan: '060299988877 - Sacombank',
        ty_le_chiet_khau: 10.0,
        trang_thai_duyet: 'DA_DUYET',
      },
    });
  }

  // Tìm địa điểm TP. Hồ Chí Minh (Quận 1 hoặc địa điểm đầu tiên)
  let location = await prisma.dia_diem.findFirst({
    where: { tinh_thanh: { contains: 'Hồ Chí Minh', mode: 'insensitive' } },
    orderBy: { id_diadiem: 'asc' },
  });
  if (!location) {
    location = await prisma.dia_diem.findFirst({ orderBy: { id_diadiem: 'asc' } });
  }
  if (!location) {
    throw new Error('Chưa có dữ liệu địa điểm trong bảng dia_diem.');
  }

  const hotelName = 'Cozy Corner Hotel Quận 1';
  let hotel = await prisma.khach_san.findFirst({
    where: { id_ncc: vendor.id_ncc, ten_khachsan: hotelName },
  });

  if (!hotel) {
    hotel = await prisma.khach_san.create({
      data: {
        id_ncc: vendor.id_ncc,
        id_diadiem: location.id_diadiem,
        ten_khachsan: hotelName,
        dia_chi: '45/12 Bùi Thị Xuân, Phường Phạm Ngũ Lão, Quận 1, TP. Hồ Chí Minh',
        mo_ta:
          'Khách sạn mini 2 sao sạch sẽ, riêng tư ngay trung tâm Quận 1. Hỗ trợ thuê linh hoạt theo các mốc giờ (2 giờ, 3 giờ, 4 giờ, 6 giờ) lẫn thuê qua đêm với mức giá tiết kiệm, lễ tân hỗ trợ 24/7.',
        hang_sao: 2,
        cho_phep_dat_theo_gio: true,
        trang_thai_duyet: 'DA_DUYET',
      },
    });
  } else if (!hotel.cho_phep_dat_theo_gio) {
    hotel = await prisma.khach_san.update({
      where: { id_khachsan: hotel.id_khachsan },
      data: { cho_phep_dat_theo_gio: true, hang_sao: 2, trang_thai_duyet: 'DA_DUYET' },
    });
  }

  // Gắn tối đa 5 tiện ích đầu tiên có sẵn
  const amenities = await prisma.tien_ich.findMany({
    orderBy: { id_tienich: 'asc' },
    take: 5,
  });
  if (amenities.length > 0) {
    await prisma.khach_san_tien_ich.createMany({
      data: amenities.map((a) => ({
        id_khachsan: hotel.id_khachsan,
        id_tienich: a.id_tienich,
      })),
      skipDuplicates: true,
    });
  }

  // Tạo 2 loại phòng hỗ trợ cả Theo giờ & Qua đêm
  const roomTypeDefs = [
    {
      ten_loaiphong: 'Standard Mini Room (Theo giờ & Qua đêm)',
      suc_chua: 2,
      gia_moi_dem: 450000,
      gia_theo_gio: 90000,
      dien_tich: 20,
      mo_ta_lp: 'Phòng tiêu chuẩn ấm cúng, giường Queen, Smart TV, nhận phòng nhanh theo mốc 2h/3h hoặc qua đêm.',
      rooms: [
        { so_phong: '101', tang: 1, ghi_chu: 'Phòng mini tiêu chuẩn' },
        { so_phong: '102', tang: 1, ghi_chu: 'Phòng mini tiêu chuẩn' },
        { so_phong: '103', tang: 1, ghi_chu: 'Phòng mini cửa sổ thoáng' },
        { so_phong: '104', tang: 1, ghi_chu: 'Phòng mini yên tĩnh' },
      ],
    },
    {
      ten_loaiphong: 'Deluxe Balcony Mini (Theo giờ & Qua đêm)',
      suc_chua: 2,
      gia_moi_dem: 620000,
      gia_theo_gio: 120000,
      dien_tich: 26,
      mo_ta_lp: 'Phòng mini có ban công thoáng mát, bồn tắm đứng, phù hợp nghỉ trưa 2-3 giờ hoặc lưu trú qua đêm.',
      rooms: [
        { so_phong: '201', tang: 2, ghi_chu: 'Có ban công nhỏ' },
        { so_phong: '202', tang: 2, ghi_chu: 'Có ban công nhỏ' },
        { so_phong: '203', tang: 2, ghi_chu: 'Góc yên tĩnh tầng 2' },
      ],
    },
  ];

  for (const def of roomTypeDefs) {
    let rt = await prisma.loai_phong.findFirst({
      where: { id_khachsan: hotel.id_khachsan, ten_loaiphong: def.ten_loaiphong },
    });
    if (!rt) {
      rt = await prisma.loai_phong.create({
        data: {
          id_khachsan: hotel.id_khachsan,
          ten_loaiphong: def.ten_loaiphong,
          suc_chua: def.suc_chua,
          gia_moi_dem: def.gia_moi_dem,
          gia_theo_gio: def.gia_theo_gio,
          dien_tich: def.dien_tich,
          mo_ta_lp: def.mo_ta_lp,
        },
      });
    }

    for (const rm of def.rooms) {
      const exists = await prisma.phong.findFirst({
        where: { id_loaiphong: rt.id_loaiphong, so_phong: rm.so_phong },
      });
      if (!exists) {
        await prisma.phong.create({
          data: {
            id_loaiphong: rt.id_loaiphong,
            so_phong: rm.so_phong,
            tang: rm.tang,
            trang_thai_phong: 'TRONG',
            ghi_chu: rm.ghi_chu,
          },
        });
      }
    }
  }

  console.log(
    `[Seed Mini Hotel] Sẵn sàng NCC "${vendor.ten_doanh_nghiep}" (${email} / Vendor@123) & KS #${Number(
      hotel.id_khachsan
    )} "${hotel.ten_khachsan}" (${hotel.hang_sao}★, đặt theo giờ & qua đêm).`
  );
};

seedMiniHotel()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed Mini Hotel] Lỗi:', err.message);
    await prisma.$disconnect();
    process.exit(1);
  });

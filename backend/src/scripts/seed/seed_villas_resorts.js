const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { prisma } = require('../../shared/config/prisma');
const { buildHotelSemanticText } = require('../../shared/services/ai.service');
const { buildLocalSemanticVector } = require('../../shared/utils/localSemantic.util');

/**
 * Script bổ sung dữ liệu mẫu Villa nguyên căn & Resort nghỉ dưỡng
 * cho TP. Hồ Chí Minh và các điểm du lịch nổi tiếng (idempotent - không tạo trùng).
 */
const VILLA_RESORT_SAMPLES = [
  // TP. Hồ Chí Minh (Thủ Đức / Thảo Điền, Quận 3, Quận 1)
  {
    tinh_thanh: 'TP. Hồ Chí Minh',
    loai_hinh: 'RESORT',
    ten_khachsan: 'An Lam Saigon River Retreat Resort',
    dia_chi: '21/4 Đường ven sông Sài Gòn, Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh',
    mo_ta:
      'Khu nghỉ dưỡng sinh thái 5 sao ven sông Sài Gòn xanh mát với hồ bơi vô cực tràn bờ, spa trị liệu thảo mộc và nhà hàng fine-dining. Không gian tách biệt ồn ào phố thị chỉ 15 phút từ trung tâm.',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Spa & Massage',
      'Nhà hàng buffet sáng',
      'Bãi đỗ xe miễn phí',
      'Lễ tân 24/7',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Riverfront Resort Suite',
        suc_chua: 2,
        gia_moi_dem: 3200000,
        dien_tich: 58,
        mo_ta_lp: 'Ban công rộng nhìn trực diện sông Sài Gòn, bồn tắm đá tự nhiên.',
        rooms: ['R101', 'R102', 'R103'],
      },
      {
        ten_loaiphong: 'Garden Pool Pavilion',
        suc_chua: 4,
        gia_moi_dem: 5400000,
        dien_tich: 95,
        mo_ta_lp: 'Bungalow có hồ bơi riêng giữa vườn nhiệt đới, miễn phí ăn sáng 4 khách.',
        rooms: ['R201', 'R202'],
      },
    ],
    services: [
      { ten_dichvu: 'Liệu trình Spa thảo mộc 90 phút', gia_dichvu: 850000, don_vi_tinh: 'Suất' },
      { ten_dichvu: 'Tàu cao tốc đón từ Bến Bạch Đằng', gia_dichvu: 450000, don_vi_tinh: 'Lượt' },
    ],
  },
  {
    tinh_thanh: 'TP. Hồ Chí Minh',
    loai_hinh: 'RESORT',
    ten_khachsan: 'Thao Dien Tropical Urban Resort',
    dia_chi: '188 Nguyễn Văn Hưởng, Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh',
    mo_ta:
      'Resort nghỉ dưỡng phong cách nhiệt đới ngay giữa lòng Thảo Điền, có hồ bơi nước mặn ngoài trời, phòng tập Gym hiện đại và quầy bar tầng thượng ngắm hoàng hôn cực chill.',
    hang_sao: 5,
    cho_phep_dat_theo_gio: true,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Phòng tập Gym',
      'Quầy bar tầng thượng',
      'Spa & Massage',
      'Lễ tân 24/7',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Tropical Lagoon Deluxe',
        suc_chua: 2,
        gia_moi_dem: 2450000,
        gia_theo_gio: 550000,
        dien_tich: 44,
        mo_ta_lp: 'Tầm nhìn hồ bơi nhiệt đới, giường King cao cấp, ban công riêng.',
        rooms: ['T101', 'T102', 'T103'],
      },
      {
        ten_loaiphong: 'Sunset Rooftop Suite',
        suc_chua: 3,
        gia_moi_dem: 3650000,
        gia_theo_gio: 750000,
        dien_tich: 65,
        mo_ta_lp: 'Phòng suite tầng cao có bồn tắm ngoài trời và phòng khách riêng.',
        rooms: ['T201', 'T202'],
      },
    ],
    services: [
      { ten_dichvu: 'Trà chiều phong cách nhiệt đới', gia_dichvu: 390000, don_vi_tinh: 'Set' },
    ],
  },
  {
    tinh_thanh: 'TP. Hồ Chí Minh',
    loai_hinh: 'VILLA',
    ten_khachsan: 'Saigon Oasis Private Pool Villa',
    dia_chi: '45 Đường số 12, Khu biệt thự Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh',
    mo_ta:
      'Villa nguyên căn 4 phòng ngủ sang trọng có hồ bơi riêng, sân vườn BBQ rộng rãi, bếp đầy đủ dụng cụ và thân thiện với thú cưng. Hoàn hảo cho nhóm bạn hoặc gia đình staycation cuối tuần tại Sài Gòn.',
    hang_sao: 5,
    cho_phep_dat_theo_gio: true,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Bãi đỗ xe miễn phí',
      'Cho phép thú cưng',
      'Lễ tân 24/7',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Villa 3 Phòng Ngủ Hồ Bơi Riêng',
        suc_chua: 6,
        gia_moi_dem: 4800000,
        gia_theo_gio: 950000,
        dien_tich: 180,
        mo_ta_lp: 'Nguyên căn 3PN, hồ bơi riêng 35m², khu BBQ sân vườn & phòng khách lớn.',
        rooms: ['V101', 'V102'],
      },
      {
        ten_loaiphong: 'Grand Villa 4 Phòng Ngủ Sân Vườn',
        suc_chua: 8,
        gia_moi_dem: 6500000,
        gia_theo_gio: 1200000,
        dien_tich: 260,
        mo_ta_lp: 'Nguyên căn 4PN, hồ bơi riêng, bàn bida & phòng karaoke gia đình.',
        rooms: ['V201'],
      },
    ],
    services: [
      { ten_dichvu: 'Set tiệc BBQ hải sản sân vườn', gia_dichvu: 1200000, don_vi_tinh: 'Set' },
    ],
  },
  {
    tinh_thanh: 'TP. Hồ Chí Minh',
    loai_hinh: 'VILLA',
    ten_khachsan: 'Riverside Garden Villa Phú Mỹ Hưng',
    dia_chi: '12 Đường Mỹ Thái, Quận 7, TP. Hồ Chí Minh',
    mo_ta:
      'Biệt thự nguyên căn phong cách Địa Trung Hải yên tĩnh tại khu đô thị Phú Mỹ Hưng, có sân vườn xanh mát, bãi đỗ xe riêng và không gian sinh hoạt chung rộng cho gia đình.',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Bãi đỗ xe miễn phí',
      'Cho phép thú cưng',
      'Phòng tập Gym',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Mediterranean Villa 3PN',
        suc_chua: 6,
        gia_moi_dem: 3900000,
        dien_tich: 165,
        mo_ta_lp: '3 phòng ngủ thoáng sáng, bếp hiện đại, sân vườn riêng.',
        rooms: ['P101', 'P102'],
      },
    ],
    services: [
      { ten_dichvu: 'Dọn phòng & chuẩn bị bữa sáng tại Villa', gia_dichvu: 450000, don_vi_tinh: 'Lượt' },
    ],
  },

  // Đà Nẵng
  {
    tinh_thanh: 'Đà Nẵng',
    loai_hinh: 'RESORT',
    ten_khachsan: 'Son Tra Cliffside Ocean Resort & Spa',
    dia_chi: 'Lô 09 Hoàng Sa, Bán đảo Sơn Trà, Quận Sơn Trà, Đà Nẵng',
    mo_ta:
      'Resort 5 sao tựa lưng vào bán đảo Sơn Trà hướng thẳng vịnh biển xanh ngọc, nổi bật với hồ bơi vô cực 2 tầng, bãi biển riêng và trung tâm Spa chuẩn quốc tế.',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Hướng biển',
      'Spa & Massage',
      'Nhà hàng buffet sáng',
      'Đưa đón sân bay',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Cliff Ocean Panorama Suite',
        suc_chua: 2,
        gia_moi_dem: 3800000,
        dien_tich: 62,
        mo_ta_lp: 'View toàn cảnh vịnh Đà Nẵng, ban công kính, bồn tắm hướng biển.',
        rooms: ['S101', 'S102', 'S103'],
      },
      {
        ten_loaiphong: 'Beachfront Pool Villa 2PN',
        suc_chua: 4,
        gia_moi_dem: 7200000,
        dien_tich: 140,
        mo_ta_lp: 'Biệt thự sát biển có hồ bơi vô cực riêng và quản gia 24/7.',
        rooms: ['S201', 'S202'],
      },
    ],
    services: [
      { ten_dichvu: 'Đưa đón sân bay Đà Nẵng bằng xe riêng', gia_dichvu: 380000, don_vi_tinh: 'Lượt' },
    ],
  },
  {
    tinh_thanh: 'Đà Nẵng',
    loai_hinh: 'VILLA',
    ten_khachsan: 'Non Nuoc Beachfront Private Villa',
    dia_chi: '68 Trường Sa, Quận Ngũ Hành Sơn, Đà Nẵng',
    mo_ta:
      'Villa nguyên căn hướng biển Non Nước chỉ vài bước chân ra bãi cát trắng, hồ bơi nước ấm riêng tư, bếp mở đầy đủ tiện nghi cho đại gia đình nghỉ dưỡng.',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Hướng biển',
      'Bãi đỗ xe miễn phí',
      'Cho phép thú cưng',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Ocean Pool Villa 4PN',
        suc_chua: 8,
        gia_moi_dem: 6800000,
        dien_tich: 240,
        mo_ta_lp: '4 phòng ngủ khép kín, hồ bơi riêng, sân BBQ hướng biển.',
        rooms: ['N101', 'N102'],
      },
    ],
    services: [
      { ten_dichvu: 'Đầu bếp riêng nấu tiệc hải sản tại Villa', gia_dichvu: 1500000, don_vi_tinh: 'Bữa' },
    ],
  },

  // Đà Lạt (Lâm Đồng)
  {
    tinh_thanh: 'Lâm Đồng',
    loai_hinh: 'VILLA',
    ten_khachsan: 'Cloud Pine Valley Private Villa Đà Lạt',
    dia_chi: '32 Đặng Thái Thân, Phường 3, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Villa nguyên căn gỗ kính giữa thung lũng thông săn mây buổi sớm, có lò sưởi ấm áp, sân BBQ ngoài trời và cho phép mang theo thú cưng.',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Bãi đỗ xe miễn phí',
      'Cho phép thú cưng',
      'Lễ tân 24/7',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Pine View Glass Villa 3PN',
        suc_chua: 6,
        gia_moi_dem: 3400000,
        dien_tich: 150,
        mo_ta_lp: 'Cửa kính chạm sàn ngắm rừng thông, lò sưởi phòng khách, bếp đầy đủ.',
        rooms: ['D101', 'D102'],
      },
    ],
    services: [
      { ten_dichvu: 'Set lẩu gà lá é & BBQ Đà Lạt', gia_dichvu: 790000, don_vi_tinh: 'Set' },
    ],
  },
  {
    tinh_thanh: 'Lâm Đồng',
    loai_hinh: 'RESORT',
    ten_khachsan: 'Tuyen Lam Lakefront Heritage Resort',
    dia_chi: 'Khu du lịch Hồ Tuyền Lâm, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Khu nghỉ dưỡng 5 sao ven hồ Tuyền Lâm thơ mộng với các bungalow giữa đồi thông, spa xông hơi thảo dược và nhà hàng buffet sáng tầm nhìn hồ.',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Spa & Massage',
      'Nhà hàng buffet sáng',
      'Bãi đỗ xe miễn phí',
      'Lễ tân 24/7',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Lakeview Pine Bungalow',
        suc_chua: 2,
        gia_moi_dem: 2950000,
        dien_tich: 52,
        mo_ta_lp: 'Bungalow gỗ cao cấp nhìn thẳng mặt hồ Tuyền Lâm yên bình.',
        rooms: ['L101', 'L102', 'L103'],
      },
    ],
    services: [
      { ten_dichvu: 'Chèo thuyền Kayak ngắm hoàng hôn Hồ Tuyền Lâm', gia_dichvu: 320000, don_vi_tinh: 'Khách' },
    ],
  },

  // Phú Quốc (Kiên Giang)
  {
    tinh_thanh: 'Kiên Giang',
    loai_hinh: 'RESORT',
    ten_khachsan: 'Sunset Coral Bay Beach Resort Phú Quốc',
    dia_chi: 'Bãi Trường, Dương Tơ, TP. Phú Quốc, Kiên Giang',
    mo_ta:
      'Resort biển 5 sao sở hữu bãi biển riêng ngắm hoàng hôn đẹp nhất Phú Quốc, hồ bơi vô cực sát biển, quầy bar tầng thượng và dịch vụ đưa đón sân bay miễn phí.',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Hướng biển',
      'Spa & Massage',
      'Nhà hàng buffet sáng',
      'Quầy bar tầng thượng',
      'Đưa đón sân bay',
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Sunset Beachfront Suite',
        suc_chua: 2,
        gia_moi_dem: 3600000,
        dien_tich: 60,
        mo_ta_lp: 'Ban công ngắm hoàng hôn trên biển, bồn tắm rộng, buffet sáng miễn phí.',
        rooms: ['PQ101', 'PQ102', 'PQ103'],
      },
    ],
    services: [
      { ten_dichvu: 'Tour cano 4 đảo lặn ngắm san hô', gia_dichvu: 750000, don_vi_tinh: 'Khách' },
    ],
  },
];

async function run() {
  const [vendors, locations, amenities] = await Promise.all([
    prisma.ho_so_ncc.findMany({ where: { trang_thai_duyet: 'DA_DUYET' }, orderBy: { id_ncc: 'asc' } }),
    prisma.dia_diem.findMany(),
    prisma.tien_ich.findMany(),
  ]);

  if (vendors.length === 0) {
    throw new Error('Chưa có Nhà cung cấp nào được duyệt trong CSDL.');
  }

  const amenityByName = new Map(
    amenities.map((a) => [String(a.ten_tienich).trim().toLowerCase(), a.id_tienich])
  );

  let createdCount = 0;

  for (let i = 0; i < VILLA_RESORT_SAMPLES.length; i += 1) {
    const item = VILLA_RESORT_SAMPLES[i];
    const existing = await prisma.khach_san.findFirst({
      where: { ten_khachsan: item.ten_khachsan },
      select: { id_khachsan: true },
    });
    if (existing) {
      console.log(`[Skip] Đã tồn tại: ${item.ten_khachsan}`);
      continue;
    }

    const loc =
      locations.find((l) => l.tinh_thanh === item.tinh_thanh) || locations[0];
    const vendor = vendors[i % vendors.length];

    const amenityIds = item.amenities
      .map((name) => amenityByName.get(name.trim().toLowerCase()))
      .filter(Boolean);

    const created = await prisma.khach_san.create({
      data: {
        id_ncc: vendor.id_ncc,
        id_diadiem: loc.id_diadiem,
        ten_khachsan: item.ten_khachsan,
        dia_chi: item.dia_chi,
        mo_ta: item.mo_ta,
        hang_sao: item.hang_sao,
        loai_hinh: item.loai_hinh,
        cho_phep_dat_theo_gio: Boolean(item.cho_phep_dat_theo_gio),
        trang_thai_duyet: 'DA_DUYET',
        khach_san_tien_ich:
          amenityIds.length > 0
            ? { createMany: { data: amenityIds.map((id) => ({ id_tienich: id })), skipDuplicates: true } }
            : undefined,
        loai_phong: {
          create: item.roomTypes.map((rt) => ({
            ten_loaiphong: rt.ten_loaiphong,
            suc_chua: rt.suc_chua,
            gia_moi_dem: rt.gia_moi_dem,
            gia_theo_gio: rt.gia_theo_gio || null,
            dien_tich: rt.dien_tich || null,
            mo_ta_lp: rt.mo_ta_lp || null,
            phong: {
              create: rt.rooms.map((so_phong, idx) => ({
                so_phong,
                tang: idx + 1,
                trang_thai_phong: 'TRONG',
              })),
            },
          })),
        },
        dich_vu: {
          create: (item.services || []).map((svc) => ({
            ten_dichvu: svc.ten_dichvu,
            gia_dichvu: svc.gia_dichvu,
            don_vi_tinh: svc.don_vi_tinh,
          })),
        },
      },
    });

    const fullHotel = await prisma.khach_san.findUnique({
      where: { id_khachsan: created.id_khachsan },
      include: {
        dia_diem: true,
        khach_san_tien_ich: { include: { tien_ich: true } },
        loai_phong: true,
      },
    });
    const semanticText = buildHotelSemanticText(fullHotel);
    const localVec = buildLocalSemanticVector(semanticText);
    await prisma.khach_san.update({
      where: { id_khachsan: created.id_khachsan },
      data: { embedding: localVec },
    });

    createdCount += 1;
    console.log(`[Created] #${Number(created.id_khachsan)} (${item.loai_hinh}) ${item.ten_khachsan} — ${loc.tinh_thanh}`);
  }

  console.log(`\nHoàn tất! Đã thêm mới ${createdCount} khách sạn Villa & Resort.`);
  await prisma.$disconnect();
}

run().catch((err) => {
  console.error('[Seed Villa/Resort Error]', err);
  process.exit(1);
});

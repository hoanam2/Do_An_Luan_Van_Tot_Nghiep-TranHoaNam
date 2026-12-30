const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { prisma } = require('../../shared/config/prisma');
const { toSlug } = require('../../shared/utils/helpers');

const HCM_DISTRICTS = [
  'Quận 1',
  'Quận 3',
  'TP. Thủ Đức',
  'Quận 7',
  'Quận Bình Thạnh',
  'Quận Phú Nhuận',
  'Quận 10',
  'Quận Tân Bình',
];

const HCM_HOTELS = [
  {
    vendorEmail: 'vendor.mini@smarthotel.vn',
    district: 'Quận 10',
    ten_khachsan: 'Lumi Nest Hotel Quận 10',
    dia_chi: '218/14 Tô Hiến Thành, Phường 15, Quận 10, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn mini phong cách rạp chiếu phim tại phòng với máy chiếu 4K Netflix, không gian ấm cúng riêng tư ngay trung tâm Quận 10. Hỗ trợ thuê linh hoạt theo giờ (2h, 3h, 4h, 6h) và qua đêm giá tiết kiệm.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    services: [
      { ten_dichvu: 'Combo Bắp nước xem phim tại phòng', don_gia: 85000, don_vi_tinh: 'Combo' },
      { ten_dichvu: 'Trang trí nến & hoa cặp đôi', don_gia: 180000, don_vi_tinh: 'Lần' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Cine Mini Room (Máy chiếu Netflix)',
        suc_chua: 2,
        gia_moi_dem: 290000,
        gia_theo_gio: 70000,
        dien_tich: 20,
        mo_ta_lp: 'Phòng mini sạch đẹp có máy chiếu 4K, tài khoản Netflix sẵn, giường Queen êm ái.',
        rooms: ['101', '102', '103', '104'],
      },
      {
        ten_loaiphong: 'VIP Cine Window (Có cửa sổ & Ghế lười)',
        suc_chua: 2,
        gia_moi_dem: 420000,
        gia_theo_gio: 95000,
        dien_tich: 26,
        mo_ta_lp: 'Phòng rộng có cửa sổ thoáng, ghế lười xem phim và bồn tắm đứng nước nóng.',
        rooms: ['201', '202', '203'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.mini@smarthotel.vn',
    district: 'Quận Tân Bình',
    ten_khachsan: 'AeroRest Transit Hotel Tân Sơn Nhất',
    dia_chi: '56 Trường Sơn, Phường 2, Quận Tân Bình, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn mini cách sân bay Tân Sơn Nhất chỉ 3 phút di chuyển, lý tưởng cho khách nghỉ ngắn theo giờ chờ nối chuyến, công tác nhanh hoặc bay sáng sớm. Check-in nhanh 24/7.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Đưa đón sân bay', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    services: [
      { ten_dichvu: 'Xe đưa tiễn sân bay Tân Sơn Nhất', don_gia: 120000, don_vi_tinh: 'Lượt' },
      { ten_dichvu: 'Giặt ủi lấy nhanh 3 giờ', don_gia: 90000, don_vi_tinh: 'Kg' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Transit Standard Room',
        suc_chua: 2,
        gia_moi_dem: 340000,
        gia_theo_gio: 80000,
        dien_tich: 19,
        mo_ta_lp: 'Phòng cách âm tốt gần sân bay, bàn làm việc gọn gàng, phù hợp nghỉ trưa hoặc nối chuyến.',
        rooms: ['101', '102', '103', '104'],
      },
      {
        ten_loaiphong: 'Transit Twin (2 Giường đơn)',
        suc_chua: 2,
        gia_moi_dem: 460000,
        gia_theo_gio: 105000,
        dien_tich: 25,
        mo_ta_lp: 'Phòng 2 giường đơn tiện cho đồng nghiệp đi công tác hoặc gia đình nhỏ.',
        rooms: ['201', '202', '203'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.mini@smarthotel.vn',
    district: 'Quận Bình Thạnh',
    ten_khachsan: 'Lumina Studio & Loft Bình Thạnh',
    dia_chi: '92 Nguyễn Hữu Cảnh, Phường 22, Quận Bình Thạnh, TP. Hồ Chí Minh',
    mo_ta:
      'Homestay & Studio phong cách tối giản gần Landmark 81, ban công đón gió sông Sài Gòn, có bếp nhỏ tiện nghi và góc làm việc sáng tạo. Hỗ trợ thuê theo giờ lẫn lưu trú dài ngày.',
    loai_hinh: 'HOMESTAY',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Lễ tân 24/7', 'Cho phép thú cưng'],
    services: [
      { ten_dichvu: 'Bộ gia vị & dụng cụ nấu ăn cao cấp', don_gia: 60000, don_vi_tinh: 'Bộ' },
      { ten_dichvu: 'Phụ thu thú cưng nhỏ', don_gia: 150000, don_vi_tinh: 'Đêm' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Cozy Studio Ban Công',
        suc_chua: 2,
        gia_moi_dem: 580000,
        gia_theo_gio: 120000,
        dien_tich: 32,
        mo_ta_lp: 'Căn studio ngập tràn ánh sáng tự nhiên, có bếp từ, tủ lạnh và ban công thoáng.',
        rooms: ['S01', 'S02', 'S03'],
      },
      {
        ten_loaiphong: 'Duplex Loft View Landmark',
        suc_chua: 4,
        gia_moi_dem: 920000,
        gia_theo_gio: 185000,
        dien_tich: 48,
        mo_ta_lp: 'Căn hộ gác lửng trần cao ngắm Landmark 81 về đêm, phù hợp nhóm bạn hoặc cặp đôi.',
        rooms: ['L01', 'L02', 'L03'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.dalat@smarthotel.vn',
    district: 'TP. Thủ Đức',
    ten_khachsan: 'Thảo Điền River Garden Villa',
    dia_chi: '28 Xuân Thủy, Phường Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh',
    mo_ta:
      'Villa nguyên căn sân vườn nhiệt đới giữa lòng Thảo Điền yên tĩnh, có hồ bơi riêng, khu tiệc nướng BBQ ngoài trời và chấp nhận thú cưng. Lý tưởng cho gia đình hoặc nhóm bạn staycation cuối tuần.',
    loai_hinh: 'VILLA',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Bãi đỗ xe miễn phí',
      'Spa & Massage',
      'Cho phép thú cưng',
    ],
    services: [
      { ten_dichvu: 'Set tiệc nướng BBQ sân vườn (6 người)', don_gia: 1450000, don_vi_tinh: 'Set' },
      { ten_dichvu: 'Bữa sáng nổi tại hồ bơi (Floating Breakfast)', don_gia: 480000, don_vi_tinh: 'Set' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Garden Pool Villa 2 Phòng Ngủ',
        suc_chua: 4,
        gia_moi_dem: 2450000,
        gia_theo_gio: null,
        dien_tich: 140,
        mo_ta_lp: 'Biệt thự 2 phòng ngủ sân vườn xanh mát, hồ bơi riêng tư và phòng bếp đầy đủ.',
        rooms: ['V01', 'V02'],
      },
      {
        ten_loaiphong: 'Grand Riverfront Villa 4 Phòng Ngủ',
        suc_chua: 8,
        gia_moi_dem: 4200000,
        gia_theo_gio: null,
        dien_tich: 260,
        mo_ta_lp: 'Biệt thự lớn ven sông Sài Gòn cho đại gia đình, có khu BBQ và bàn ăn ngoài trời.',
        rooms: ['V03', 'V04'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.dalat@smarthotel.vn',
    district: 'Quận 3',
    ten_khachsan: 'Maison Indochine Boutique Quận 3',
    dia_chi: '142 Võ Văn Tần, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh',
    mo_ta:
      'Boutique Hotel mang phong cách Đông Dương tinh tế nằm trên con đường rợp bóng cây cổ thụ Quận 3. Không gian yên tĩnh, lãng mạn với bồn tắm nằm cổ điển, rất được các cặp đôi yêu thích.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Spa & Massage',
      'Nhà hàng buffet sáng',
      'Quầy bar tầng thượng',
      'Lễ tân 24/7',
    ],
    services: [
      { ten_dichvu: 'Trà chiều kiểu Pháp cho 2 người', don_gia: 320000, don_vi_tinh: 'Set' },
      { ten_dichvu: 'Massage tinh dầu thư giãn 60 phút', don_gia: 450000, don_vi_tinh: 'Người' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Indochine Deluxe King',
        suc_chua: 2,
        gia_moi_dem: 980000,
        gia_theo_gio: 210000,
        dien_tich: 34,
        mo_ta_lp: 'Nội thất gỗ trầm ấm, gạch bông nghệ thuật, ban công nhìn ra hàng cây xanh Quận 3.',
        rooms: ['301', '302', '303'],
      },
      {
        ten_loaiphong: 'Heritage Bathtub Suite',
        suc_chua: 2,
        gia_moi_dem: 1450000,
        gia_theo_gio: 290000,
        dien_tich: 46,
        mo_ta_lp: 'Suite lãng mạn có bồn tắm nằm sứ cổ điển, phòng khách nhỏ và máy pha cà phê espresso.',
        rooms: ['401', '402'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.dalat@smarthotel.vn',
    district: 'Quận 7',
    ten_khachsan: 'Crescent Lake Serviced Residence Quận 7',
    dia_chi: '105 Tôn Dật Tiên, Phú Mỹ Hưng, Quận 7, TP. Hồ Chí Minh',
    mo_ta:
      'Căn hộ dịch vụ cao cấp ngay khu đô thị Phú Mỹ Hưng, cách Hồ Bán Nguyệt và Crescent Mall 2 phút đi bộ. Không gian rộng rãi, yên tĩnh, đầy đủ máy giặt, bếp nấu, phù hợp gia đình và chuyên gia.',
    loai_hinh: 'HOMESTAY',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Phòng tập Gym',
      'Bãi đỗ xe miễn phí',
      'Lễ tân 24/7',
      'Cho phép thú cưng',
    ],
    services: [
      { ten_dichvu: 'Dọn phòng tăng cường theo yêu cầu', don_gia: 150000, don_vi_tinh: 'Lần' },
      { ten_dichvu: 'Thuê xe đạp dạo Phú Mỹ Hưng', don_gia: 80000, don_vi_tinh: 'Ngày' },
    ],
    roomTypes: [
      {
        ten_loaiphong: '1BR Executive Apartment',
        suc_chua: 2,
        gia_moi_dem: 950000,
        gia_theo_gio: 190000,
        dien_tich: 52,
        mo_ta_lp: 'Căn hộ 1 phòng ngủ riêng biệt, phòng khách sofa lớn, bếp nấu và máy giặt sấy.',
        rooms: ['A101', 'A102', 'A103'],
      },
      {
        ten_loaiphong: '2BR Family Lake View',
        suc_chua: 4,
        gia_moi_dem: 1520000,
        gia_theo_gio: 280000,
        dien_tich: 78,
        mo_ta_lp: 'Căn hộ 2 phòng ngủ hướng hồ Bán Nguyệt, lý tưởng cho gia đình 4 người nghỉ dưỡng.',
        rooms: ['A201', 'A202'],
      },
    ],
  },
  {
    vendorEmail: 'royal@mailinator.com',
    district: 'Quận 1',
    ten_khachsan: 'Saigon Royal Landmark Hotel Quận 1',
    dia_chi: '88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn 5 sao sang trọng ngay trục đường Đồng Khởi trung tâm Quận 1, sở hữu hồ bơi vô cực tầng thượng ngắm toàn cảnh sông Sài Gòn, nhà hàng buffet quốc tế và hệ thống phòng hội nghị đẳng cấp.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Phòng tập Gym',
      'Spa & Massage',
      'Nhà hàng buffet sáng',
      'Quầy bar tầng thượng',
      'Phòng họp / Hội nghị',
    ],
    services: [
      { ten_dichvu: 'Buffet tối Hải sản Tầng thượng', don_gia: 890000, don_vi_tinh: 'Người' },
      { ten_dichvu: 'Đưa đón sân bay xe Mercedes E-Class', don_gia: 650000, don_vi_tinh: 'Lượt' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Royal Premier City View',
        suc_chua: 2,
        gia_moi_dem: 2150000,
        gia_theo_gio: null,
        dien_tich: 42,
        mo_ta_lp: 'Phòng cao cấp kính chạm sàn ngắm trung tâm Quận 1, bao gồm buffet sáng 5 sao.',
        rooms: ['1201', '1202', '1203'],
      },
      {
        ten_loaiphong: 'Presidential River Suite',
        suc_chua: 3,
        gia_moi_dem: 3400000,
        gia_theo_gio: null,
        dien_tich: 75,
        mo_ta_lp: 'Suite sang trọng hướng sông Sài Gòn, phòng khách tiếp khách riêng và đặc quyền Executive Lounge.',
        rooms: ['1801', '1802'],
      },
    ],
  },
  {
    vendorEmail: 'royal@mailinator.com',
    district: 'Quận Phú Nhuận',
    ten_khachsan: 'Royal Airport Business Hotel Phú Nhuận',
    dia_chi: '185 Nguyễn Văn Trỗi, Phường 10, Quận Phú Nhuận, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn 4 sao chuyên phục vụ khách công tác nằm trên trục Nguyễn Văn Trỗi kết nối trực tiếp sân bay Tân Sơn Nhất và Quận 1. Có phòng họp chuyên nghiệp và hỗ trợ gói nghỉ trưa theo giờ linh hoạt.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Phòng tập Gym',
      'Nhà hàng buffet sáng',
      'Đưa đón sân bay',
      'Phòng họp / Hội nghị',
      'Lễ tân 24/7',
    ],
    services: [
      { ten_dichvu: 'Thuê phòng họp nhỏ (tối đa 10 người)', don_gia: 500000, don_vi_tinh: 'Giờ' },
      { ten_dichvu: 'Đưa đón sân bay Tân Sơn Nhất (4 chỗ)', don_gia: 180000, don_vi_tinh: 'Lượt' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Business Deluxe King',
        suc_chua: 2,
        gia_moi_dem: 890000,
        gia_theo_gio: 180000,
        dien_tich: 30,
        mo_ta_lp: 'Bàn làm việc rộng chuẩn công thái học, Wi-Fi tốc độ cao, cách âm tốt.',
        rooms: ['501', '502', '503', '504'],
      },
      {
        ten_loaiphong: 'Executive Corner Suite',
        suc_chua: 2,
        gia_moi_dem: 1320000,
        gia_theo_gio: 260000,
        dien_tich: 44,
        mo_ta_lp: 'Phòng góc 2 mặt kính thoáng rộng, có khu vực tiếp khách và máy pha cà phê.',
        rooms: ['601', '602'],
      },
    ],
  },
  {
    vendorEmail: 'royal@mailinator.com',
    district: 'Quận 3',
    ten_khachsan: 'Velvet Corner Love & Chill Hotel Quận 3',
    dia_chi: '312 Lê Văn Sỹ, Phường 14, Quận 3, TP. Hồ Chí Minh',
    mo_ta:
      'Boutique Hotel thiết kế lãng mạn dành riêng cho các cặp đôi tại Quận 3, nổi bật với bồn tắm đôi sục Jacuzzi, đèn LED đổi màu ấm áp và thủ tục nhận phòng riêng tư cực nhanh theo giờ hoặc qua đêm.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    services: [
      { ten_dichvu: 'Rượu vang đỏ & Trái cây lãng mạn', don_gia: 350000, don_vi_tinh: 'Set' },
      { ten_dichvu: 'Trang trí bong bóng & hoa hồng sinh nhật', don_gia: 290000, don_vi_tinh: 'Gói' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Romantic Velvet Room',
        suc_chua: 2,
        gia_moi_dem: 550000,
        gia_theo_gio: 125000,
        dien_tich: 26,
        mo_ta_lp: 'Phòng thiết kế ánh sáng ấm cúng, Smart TV 55 inch, giường tròn hoặc giường King êm ái.',
        rooms: ['201', '202', '203'],
      },
      {
        ten_loaiphong: 'Jacuzzi Couple Suite',
        suc_chua: 2,
        gia_moi_dem: 790000,
        gia_theo_gio: 165000,
        dien_tich: 36,
        mo_ta_lp: 'Trang bị bồn tắm sục Jacuzzi đôi, loa Bluetooth và không gian riêng tư tuyệt đối.',
        rooms: ['301', '302'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.danang@smarthotel.vn',
    district: 'TP. Thủ Đức',
    ten_khachsan: 'Saigon Riverside Oasis Resort & Spa',
    dia_chi: '15 Nguyễn Văn Hưởng, Phường Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh',
    mo_ta:
      'Khu nghỉ dưỡng 5 sao ven sông Sài Gòn xanh mát như ốc đảo tách biệt khỏi ồn ào phố thị. Sở hữu hồ bơi tràn bờ sát sông, Spa trị liệu cao cấp và nhà hàng ẩm thực Á - Âu.',
    loai_hinh: 'RESORT',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Hồ bơi vô cực',
      'Bãi đỗ xe miễn phí',
      'Phòng tập Gym',
      'Spa & Massage',
      'Nhà hàng buffet sáng',
      'Quầy bar tầng thượng',
    ],
    services: [
      { ten_dichvu: 'Liệu trình Spa thảo mộc 90 phút', don_gia: 750000, don_vi_tinh: 'Người' },
      { ten_dichvu: 'Du thuyền cano ngắm hoàng hôn sông Sài Gòn', don_gia: 1200000, don_vi_tinh: 'Chuyến' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Tropical Garden Bungalow',
        suc_chua: 2,
        gia_moi_dem: 2200000,
        gia_theo_gio: null,
        dien_tich: 48,
        mo_ta_lp: 'Bungalow mái lá hiện đại giữa khu vườn nhiệt đới yên bình, hiên gỗ thư giãn riêng.',
        rooms: ['B01', 'B02', 'B03'],
      },
      {
        ten_loaiphong: 'Riverfront Pool Suite',
        suc_chua: 3,
        gia_moi_dem: 3500000,
        gia_theo_gio: null,
        dien_tich: 68,
        mo_ta_lp: 'Suite hướng thẳng sông Sài Gòn, bồn tắm ngoài trời và đặc quyền Spa giảm 20%.',
        rooms: ['R01', 'R02'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.danang@smarthotel.vn',
    district: 'Quận 7',
    ten_khachsan: 'Southside Executive Hotel Phú Mỹ Hưng',
    dia_chi: '799 Nguyễn Văn Linh, Phường Tân Phú, Quận 7, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn 4 sao hiện đại nằm ngay sát Trung tâm Hội chợ & Triển lãm SECC Quận 7. Tiện lợi cho khách tham dự hội nghị, triển lãm thương mại và gia đình du lịch khu Nam Sài Gòn.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Phòng tập Gym',
      'Nhà hàng buffet sáng',
      'Phòng họp / Hội nghị',
      'Bãi đỗ xe miễn phí',
      'Lễ tân 24/7',
    ],
    services: [
      { ten_dichvu: 'Buffet sáng tiêu chuẩn quốc tế', don_gia: 220000, don_vi_tinh: 'Người' },
      { ten_dichvu: 'In ấn & hỗ trợ tài liệu hội nghị', don_gia: 100000, don_vi_tinh: 'Gói' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Superior Business Room',
        suc_chua: 2,
        gia_moi_dem: 850000,
        gia_theo_gio: null,
        dien_tich: 28,
        mo_ta_lp: 'Phòng tiêu chuẩn 4 sao hiện đại, gần SECC, Wi-Fi tốc độ cao và bàn làm việc lớn.',
        rooms: ['401', '402', '403', '404'],
      },
      {
        ten_loaiphong: 'Family Connecting Room',
        suc_chua: 4,
        gia_moi_dem: 1480000,
        gia_theo_gio: null,
        dien_tich: 54,
        mo_ta_lp: 'Phòng gia đình 2 giường lớn thông nhau, phù hợp gia đình 4 người.',
        rooms: ['501', '502'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.danang@smarthotel.vn',
    district: 'Quận Bình Thạnh',
    ten_khachsan: 'Skyline View Boutique Bình Thạnh',
    dia_chi: '158 Điện Biên Phủ, Phường 17, Quận Bình Thạnh, TP. Hồ Chí Minh',
    mo_ta:
      'Boutique Hotel 4 sao với tầm nhìn triệu đô hướng Landmark 81 và cầu Thủ Thiêm, sở hữu quầy bar sân thượng cực chill về đêm. Hỗ trợ cả đặt phòng theo giờ nghỉ trưa lẫn lưu trú qua đêm.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenityNames: [
      'Wi-Fi tốc độ cao miễn phí',
      'Quầy bar tầng thượng',
      'Nhà hàng buffet sáng',
      'Phòng tập Gym',
      'Lễ tân 24/7',
    ],
    services: [
      { ten_dichvu: 'Cocktail Rooftop Bar cho 2 người', don_gia: 280000, don_vi_tinh: 'Set' },
      { ten_dichvu: 'Bữa sáng phục vụ tại phòng', don_gia: 190000, don_vi_tinh: 'Người' },
    ],
    roomTypes: [
      {
        ten_loaiphong: 'Skyline Deluxe Room',
        suc_chua: 2,
        gia_moi_dem: 960000,
        gia_theo_gio: 195000,
        dien_tich: 32,
        mo_ta_lp: 'Cửa kính lớn ngắm thành phố lung linh về đêm, thiết kế trẻ trung hiện đại.',
        rooms: ['701', '702', '703'],
      },
      {
        ten_loaiphong: 'Landmark Panorama Suite',
        suc_chua: 2,
        gia_moi_dem: 1550000,
        gia_theo_gio: 295000,
        dien_tich: 48,
        mo_ta_lp: 'Suite tầng cao nhìn trực diện Landmark 81, có bồn tắm kính ngắm view cực đẹp.',
        rooms: ['801', '802'],
      },
    ],
  },
];

const seedHcmHotels = async () => {
  // 0. Dọn bản ghi test E2E nếu còn sót
  const strayTest = await prisma.nguoi_dung.findFirst({
    where: { email: { startsWith: 'partner.test.', mode: 'insensitive' } },
    include: { ho_so_ncc: true },
  });
  if (strayTest) {
    if (strayTest.ho_so_ncc) {
      await prisma.ho_so_ncc.deleteMany({ where: { id_ncc: strayTest.ho_so_ncc.id_ncc } });
    }
    await prisma.nguoi_dung.deleteMany({ where: { id_nguoidung: strayTest.id_nguoidung } });
    console.log(`[Cleanup] Đã dọn bản ghi test cũ: ${strayTest.email}`);
  }

  // 1. Đảm bảo đủ các quận TP. Hồ Chí Minh trong dia_diem
  const districtMap = new Map();
  for (const quan of HCM_DISTRICTS) {
    let loc = await prisma.dia_diem.findFirst({
      where: {
        tinh_thanh: { equals: 'TP. Hồ Chí Minh', mode: 'insensitive' },
        quan_huyen: { equals: quan, mode: 'insensitive' },
      },
    });
    if (!loc) {
      loc = await prisma.dia_diem.create({
        data: {
          tinh_thanh: 'TP. Hồ Chí Minh',
          quan_huyen: quan,
          slug: toSlug(`tp-ho-chi-minh-${quan}`),
        },
      });
      console.log(`[DiaDiem] Đã thêm địa điểm mới: TP. Hồ Chí Minh - ${quan}`);
    }
    districtMap.set(quan, loc.id_diadiem);
  }

  // 2. Nạp danh sách NCC hiện có (DA_DUYET) & Tiện ích
  const vendors = await prisma.ho_so_ncc.findMany({
    where: { trang_thai_duyet: 'DA_DUYET' },
    include: { nguoi_dung: { select: { email: true } } },
  });
  if (!vendors.length) {
    throw new Error('Không tìm thấy nhà cung cấp nào ở trạng thái DA_DUYET.');
  }
  const vendorByEmail = new Map(
    vendors.map((v) => [String(v.nguoi_dung?.email || '').toLowerCase(), v])
  );
  const fallbackVendor = vendors[0];

  const amenities = await prisma.tien_ich.findMany();
  const amenityByName = new Map(
    amenities.map((a) => [String(a.ten_tienich || '').trim().toLowerCase(), a.id_tienich])
  );

  // 3. Seed từng khách sạn TP.HCM (idempotent theo ten_khachsan)
  let createdCount = 0;
  let updatedCount = 0;

  for (const item of HCM_HOTELS) {
    const vendor = vendorByEmail.get(item.vendorEmail.toLowerCase()) || fallbackVendor;
    const locationId = districtMap.get(item.district);

    let hotel = await prisma.khach_san.findFirst({
      where: { ten_khachsan: item.ten_khachsan },
    });

    if (!hotel) {
      hotel = await prisma.khach_san.create({
        data: {
          id_ncc: vendor.id_ncc,
          id_diadiem: locationId,
          ten_khachsan: item.ten_khachsan,
          dia_chi: item.dia_chi,
          mo_ta: item.mo_ta,
          loai_hinh: item.loai_hinh,
          hang_sao: item.hang_sao,
          cho_phep_dat_theo_gio: item.cho_phep_dat_theo_gio,
          trang_thai_duyet: 'DA_DUYET',
        },
      });
      createdCount += 1;
    } else {
      hotel = await prisma.khach_san.update({
        where: { id_khachsan: hotel.id_khachsan },
        data: {
          id_diadiem: locationId,
          loai_hinh: item.loai_hinh,
          hang_sao: item.hang_sao,
          cho_phep_dat_theo_gio: item.cho_phep_dat_theo_gio,
          trang_thai_duyet: 'DA_DUYET',
        },
      });
      updatedCount += 1;
    }

    // Gắn tiện ích
    const amenityIds = item.amenityNames
      .map((name) => amenityByName.get(name.toLowerCase()))
      .filter(Boolean);
    if (amenityIds.length > 0) {
      await prisma.khach_san_tien_ich.createMany({
        data: amenityIds.map((id_tienich) => ({
          id_khachsan: hotel.id_khachsan,
          id_tienich,
        })),
        skipDuplicates: true,
      });
    }

    // Tạo dịch vụ đi kèm
    for (const svc of item.services || []) {
      const existingSvc = await prisma.dich_vu.findFirst({
        where: { id_khachsan: hotel.id_khachsan, ten_dichvu: svc.ten_dichvu },
      });
      if (!existingSvc) {
        await prisma.dich_vu.create({
          data: {
            id_khachsan: hotel.id_khachsan,
            ten_dichvu: svc.ten_dichvu,
            gia_dichvu: svc.don_gia,
            don_vi_tinh: svc.don_vi_tinh,
          },
        });
      }
    }

    // Tạo loại phòng + phòng vật lý
    for (const rtDef of item.roomTypes) {
      let rt = await prisma.loai_phong.findFirst({
        where: { id_khachsan: hotel.id_khachsan, ten_loaiphong: rtDef.ten_loaiphong },
      });
      if (!rt) {
        rt = await prisma.loai_phong.create({
          data: {
            id_khachsan: hotel.id_khachsan,
            ten_loaiphong: rtDef.ten_loaiphong,
            suc_chua: rtDef.suc_chua,
            gia_moi_dem: rtDef.gia_moi_dem,
            gia_theo_gio: rtDef.gia_theo_gio,
            dien_tich: rtDef.dien_tich,
            mo_ta_lp: rtDef.mo_ta_lp,
          },
        });
      } else {
        rt = await prisma.loai_phong.update({
          where: { id_loaiphong: rt.id_loaiphong },
          data: {
            gia_moi_dem: rtDef.gia_moi_dem,
            gia_theo_gio: rtDef.gia_theo_gio,
          },
        });
      }

      for (let i = 0; i < rtDef.rooms.length; i += 1) {
        const roomNo = rtDef.rooms[i];
        const exists = await prisma.phong.findFirst({
          where: { id_loaiphong: rt.id_loaiphong, so_phong: roomNo },
        });
        if (!exists) {
          await prisma.phong.create({
            data: {
              id_loaiphong: rt.id_loaiphong,
              so_phong: roomNo,
              tang: Math.max(1, parseInt(roomNo.replace(/\D/g, '').slice(0, 1), 10) || 1),
              trang_thai_phong: 'TRONG',
              ghi_chu: `${rtDef.ten_loaiphong} - ${item.district}`,
            },
          });
        }
      }
    }
  }

  const totalHcm = await prisma.khach_san.count({
    where: { dia_diem: { tinh_thanh: { equals: 'TP. Hồ Chí Minh', mode: 'insensitive' } } },
  });
  const totalAll = await prisma.khach_san.count();

  console.log(
    `\n[Seed HCM] Hoàn tất! Thêm mới ${createdCount} KS, cập nhật ${updatedCount} KS tại TP. Hồ Chí Minh.`
  );
  console.log(`[Seed HCM] Tổng số khách sạn tại TP.HCM hiện có: ${totalHcm} (Toàn hệ thống: ${totalAll}).`);
};

seedHcmHotels()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed HCM] Lỗi:', err);
    await prisma.$disconnect();
    process.exit(1);
  });

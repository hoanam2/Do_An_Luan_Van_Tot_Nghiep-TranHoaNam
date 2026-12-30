const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { prisma } = require('../../shared/config/prisma');
const { toSlug } = require('../../shared/utils/helpers');
const { buildHotelSemanticText } = require('../../shared/services/ai.service.js');
const { buildLocalSemanticVector } = require('../../shared/utils/localSemantic.util.js');

/**
 * 15 Nhà cung cấp mẫu cho 5 điểm đến du lịch nổi tiếng (mỗi nơi 3 NCC).
 * Mật khẩu chung: Vendor@123
 */
const TOURIST_VENDORS = [
  // Đà Nẵng (3 NCC)
  {
    email: 'vendor.dn.mykhe@smarthotel.vn',
    ho_ten: 'Nguyễn Quốc Bảo',
    ten_doanh_nghiep: 'My Khe Coastal Hospitality',
    ma_so_thue: '0402100001',
    so_tai_khoan: 'VCB - 0041000112233',
    ty_le_chiet_khau: 10,
  },
  {
    email: 'vendor.dn.hanriver@smarthotel.vn',
    ho_ten: 'Lê Thanh Hằng',
    ten_doanh_nghiep: 'Han River Boutique Group',
    ma_so_thue: '0402100002',
    so_tai_khoan: 'TCB - 1903456789012',
    ty_le_chiet_khau: 11,
  },
  {
    email: 'vendor.dn.sontra@smarthotel.vn',
    ho_ten: 'Trần Minh Khôi',
    ten_doanh_nghiep: 'Sơn Trà Retreat Stays',
    ma_so_thue: '0402100003',
    so_tai_khoan: 'MB - 090123456789',
    ty_le_chiet_khau: 10,
  },
  // Hà Nội (3 NCC)
  {
    email: 'vendor.hn.hoankiem@smarthotel.vn',
    ho_ten: 'Phạm Hoàng Long',
    ten_doanh_nghiep: 'Thăng Long Heritage Hotels',
    ma_so_thue: '0108200001',
    so_tai_khoan: 'BIDV - 2151000123456',
    ty_le_chiet_khau: 10,
  },
  {
    email: 'vendor.hn.tayho@smarthotel.vn',
    ho_ten: 'Đỗ Mai Phương',
    ten_doanh_nghiep: 'Westlake Luxury Living',
    ma_so_thue: '0108200002',
    so_tai_khoan: 'VCB - 0011000998877',
    ty_le_chiet_khau: 12,
  },
  {
    email: 'vendor.hn.caugiay@smarthotel.vn',
    ho_ten: 'Vũ Đức Anh',
    ten_doanh_nghiep: 'Capital Urban Stays',
    ma_so_thue: '0108200003',
    so_tai_khoan: 'ACB - 8899776655',
    ty_le_chiet_khau: 10,
  },
  // Lâm Đồng - Đà Lạt (3 NCC)
  {
    email: 'vendor.dl.thong@smarthotel.vn',
    ho_ten: 'Hoàng Gia Huy',
    ten_doanh_nghiep: 'Dalat Pine & Mist Hospitality',
    ma_so_thue: '5802300001',
    so_tai_khoan: 'VCB - 0561000223344',
    ty_le_chiet_khau: 11,
  },
  {
    email: 'vendor.dl.tuyenlam@smarthotel.vn',
    ho_ten: 'Bùi Ngọc Linh',
    ten_doanh_nghiep: 'Hồ Tuyền Lâm Resort Group',
    ma_so_thue: '5802300002',
    so_tai_khoan: 'TCB - 1908889990011',
    ty_le_chiet_khau: 12,
  },
  {
    email: 'vendor.dl.center@smarthotel.vn',
    ho_ten: 'Đặng Tuấn Kiệt',
    ten_doanh_nghiep: 'Xứ Sương Mù Homestay Co.',
    ma_so_thue: '5802300003',
    so_tai_khoan: 'VPB - 202611223344',
    ty_le_chiet_khau: 10,
  },
  // Khánh Hòa - Nha Trang (3 NCC)
  {
    email: 'vendor.nt.tranphu@smarthotel.vn',
    ho_ten: 'Ngô Hải Đăng',
    ten_doanh_nghiep: 'Nha Trang Bay Hospitality',
    ma_so_thue: '4202400001',
    so_tai_khoan: 'VCB - 0061000334455',
    ty_le_chiet_khau: 11,
  },
  {
    email: 'vendor.nt.honchong@smarthotel.vn',
    ho_ten: 'Phan Thị Kim Ngân',
    ten_doanh_nghiep: 'Hòn Chồng Ocean Stays',
    ma_so_thue: '4202400002',
    so_tai_khoan: 'MB - 091234567890',
    ty_le_chiet_khau: 10,
  },
  {
    email: 'vendor.nt.camranh@smarthotel.vn',
    ho_ten: 'Tạ Quang Vinh',
    ten_doanh_nghiep: 'Bãi Dài Resort Holdings',
    ma_so_thue: '4202400003',
    so_tai_khoan: 'BIDV - 6011000556677',
    ty_le_chiet_khau: 12,
  },
  // Kiên Giang - Phú Quốc (3 NCC)
  {
    email: 'vendor.pq.duongdong@smarthotel.vn',
    ho_ten: 'Huỳnh Tấn Phát',
    ten_doanh_nghiep: 'Pearl Island Resorts',
    ma_so_thue: '1702500001',
    so_tai_khoan: 'VCB - 0091000778899',
    ty_le_chiet_khau: 12,
  },
  {
    email: 'vendor.pq.anthoi@smarthotel.vn',
    ho_ten: 'Lý Bảo Trâm',
    ten_doanh_nghiep: 'Sunset Town Hospitality',
    ma_so_thue: '1702500002',
    so_tai_khoan: 'TCB - 1907776665544',
    ty_le_chiet_khau: 11,
  },
  {
    email: 'vendor.pq.onglang@smarthotel.vn',
    ho_ten: 'Cao Minh Nhật',
    ten_doanh_nghiep: 'Ông Lang Eco Villas',
    ma_so_thue: '1702500003',
    so_tai_khoan: 'ACB - 6677889900',
    ty_le_chiet_khau: 10,
  },
];

/**
 * 30 Khách sạn mẫu trải đều 5 điểm đến du lịch nổi tiếng (6 KS / điểm đến).
 */
const TOURIST_HOTELS = [
  // ======================== ĐÀ NẴNG (6 KS) ========================
  {
    vendorEmail: 'vendor.dn.mykhe@smarthotel.vn',
    tinh_thanh: 'Đà Nẵng',
    quan_huyen: 'Quận Sơn Trà',
    ten_khachsan: 'Azure My Khe Beachfront Resort',
    dia_chi: '126 Võ Nguyên Giáp, Phường Phước Mỹ, Quận Sơn Trà, Đà Nẵng',
    mo_ta:
      'Khu nghỉ dưỡng 5 sao trực diện bãi biển Mỹ Khê với hồ bơi vô cực hướng biển, spa thảo mộc, nhà hàng hải sản buffet sáng và quầy bar tầng thượng ngắm hoàng hôn.',
    loai_hinh: 'RESORT',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Spa & Massage', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng', 'Hướng biển'],
    roomTypes: [
      { ten: 'Oceanfront Deluxe Balcony', suc_chua: 2, gia_dem: 2150000, gia_gio: null, dt: 42, mo_ta: 'Ban công rộng hướng biển Mỹ Khê, bồn tắm nằm cao cấp, Smart TV.' },
      { ten: 'Family Ocean Suite 2 Phòng Ngủ', suc_chua: 4, gia_dem: 3650000, gia_gio: null, dt: 78, mo_ta: 'Phù hợp gia đình 4 người, phòng khách riêng, view biển toàn cảnh.' },
    ],
    services: [{ ten: 'Đưa đón sân bay Đà Nẵng 2 chiều', gia: 350000 }, { ten: 'Liệu trình Spa đá nóng 60 phút', gia: 520000 }],
  },
  {
    vendorEmail: 'vendor.dn.mykhe@smarthotel.vn',
    tinh_thanh: 'Đà Nẵng',
    quan_huyen: 'Quận Ngũ Hành Sơn',
    ten_khachsan: 'Non Nước Ocean Pool Villa Đà Nẵng',
    dia_chi: '45 Trường Sa, Phường Hòa Hải, Quận Ngũ Hành Sơn, Đà Nẵng',
    mo_ta:
      'Biệt thự nguyên căn 5 sao có hồ bơi riêng sát bãi biển Non Nước, sân vườn xanh mát, cho phép mang theo thú cưng, lý tưởng cho gia đình và nhóm bạn nghỉ dưỡng.',
    loai_hinh: 'VILLA',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Bãi đỗ xe miễn phí', 'Hướng biển', 'Cho phép thú cưng', 'Đưa đón sân bay'],
    roomTypes: [
      { ten: 'Villa 2 Phòng Ngủ Hồ Bơi Riêng', suc_chua: 4, gia_dem: 4200000, gia_gio: null, dt: 120, mo_ta: 'Hồ bơi riêng, bếp đầy đủ dụng cụ, sân BBQ ngoài trời.' },
      { ten: 'Villa 3 Phòng Ngủ Sát Biển', suc_chua: 6, gia_dem: 5800000, gia_gio: null, dt: 165, mo_ta: 'Lối đi thẳng ra bãi cát trắng, không gian riêng tư tuyệt đối.' },
    ],
    services: [{ ten: 'Set tiệc BBQ hải sản tại Villa', gia: 1200000 }],
  },
  {
    vendorEmail: 'vendor.dn.hanriver@smarthotel.vn',
    tinh_thanh: 'Đà Nẵng',
    quan_huyen: 'Quận Hải Châu',
    ten_khachsan: 'Han River Bridge Boutique Hotel',
    dia_chi: '82 Bạch Đằng, Phường Hải Châu 1, Quận Hải Châu, Đà Nẵng',
    mo_ta:
      'Khách sạn boutique 4 sao ven sông Hàn ngay trung tâm Hải Châu, đi bộ ra Cầu Rồng, có phòng họp công tác hiện đại, quầy bar tầng thượng và buffet sáng phong phú.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng', 'Phòng họp / Hội nghị', 'Lễ tân 24/7'],
    roomTypes: [
      { ten: 'River View Executive', suc_chua: 2, gia_dem: 1250000, gia_gio: null, dt: 32, mo_ta: 'Cửa kính lớn nhìn thẳng ra sông Hàn và Cầu Rồng, bàn làm việc rộng.' },
      { ten: 'Boutique Corner Suite', suc_chua: 2, gia_dem: 1750000, gia_gio: null, dt: 46, mo_ta: 'Bồn tắm nằm ngắm phố đêm, máy pha cà phê espresso.' },
    ],
    services: [{ ten: 'Buffet tối ẩm thực miền Trung', gia: 380000 }],
  },
  {
    vendorEmail: 'vendor.dn.hanriver@smarthotel.vn',
    tinh_thanh: 'Đà Nẵng',
    quan_huyen: 'Quận Hải Châu',
    ten_khachsan: 'Dragon Central Business Hotel',
    dia_chi: '215 Nguyễn Văn Linh, Quận Hải Châu, Đà Nẵng',
    mo_ta:
      'Khách sạn 4 sao tiêu chuẩn gần sân bay quốc tế Đà Nẵng, trang bị phòng tập gym, phòng họp hội nghị và dịch vụ đưa đón sân bay tiện lợi cho khách công tác.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Phòng tập Gym', 'Phòng họp / Hội nghị', 'Đưa đón sân bay', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      { ten: 'Superior Business Queen', suc_chua: 2, gia_dem: 890000, gia_gio: 180000, dt: 28, mo_ta: 'Cách âm tốt, bàn làm việc chuẩn công tác, hỗ trợ nghỉ theo giờ.' },
      { ten: 'Deluxe Twin City View', suc_chua: 3, gia_dem: 1180000, gia_gio: 240000, dt: 34, mo_ta: 'Hai giường lớn êm ái, view trung tâm thành phố.' },
    ],
    services: [{ ten: 'Giặt ủi nhanh trong ngày', gia: 120000 }],
  },
  {
    vendorEmail: 'vendor.dn.sontra@smarthotel.vn',
    tinh_thanh: 'Đà Nẵng',
    quan_huyen: 'Quận Sơn Trà',
    ten_khachsan: 'Làng Biển Cozy Homestay Sơn Trà',
    dia_chi: '19 An Thượng 4, Quận Sơn Trà, Đà Nẵng',
    mo_ta:
      'Homestay căn hộ ấm cúng phong cách Địa Trung Hải cách biển Mỹ Khê 3 phút đi bộ, có bếp mini, ban công thoáng và máy chiếu Netflix cực chill cho cặp đôi.',
    loai_hinh: 'HOMESTAY',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Hướng biển', 'Cho phép thú cưng'],
    roomTypes: [
      { ten: 'Studio Cine & Ban Công', suc_chua: 2, gia_dem: 560000, gia_gio: 130000, dt: 26, mo_ta: 'Trang bị máy chiếu Netflix, ban công nắng sáng, bếp nhỏ tiện nghi.' },
      { ten: 'Loft Căn Hộ 4 Khách', suc_chua: 4, gia_dem: 850000, gia_gio: 190000, dt: 40, mo_ta: 'Thiết kế gác lửng trẻ trung cho nhóm bạn hoặc gia đình nhỏ.' },
    ],
    services: [{ ten: 'Thuê xe máy khám phá Sơn Trà (1 ngày)', gia: 150000 }],
  },
  {
    vendorEmail: 'vendor.dn.sontra@smarthotel.vn',
    tinh_thanh: 'Đà Nẵng',
    quan_huyen: 'Quận Hải Châu',
    ten_khachsan: 'Sân Bay Express Mini Hotel Đà Nẵng',
    dia_chi: '64 Duy Tân, Quận Hải Châu, Đà Nẵng',
    mo_ta:
      'Khách sạn mini giá tốt chỉ cách sân bay Đà Nẵng 5 phút, phòng sạch sẽ hiện đại, check-in 24/7, hỗ trợ đặt theo giờ nghỉ trưa linh hoạt cho khách chờ chuyến bay.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí', 'Đưa đón sân bay'],
    roomTypes: [
      { ten: 'Standard Transit Room', suc_chua: 2, gia_dem: 390000, gia_gio: 95000, dt: 20, mo_ta: 'Gọn gàng, máy lạnh mát sâu, phù hợp nghỉ ngắn 2-4 giờ.' },
      { ten: 'Deluxe Window Couple', suc_chua: 2, gia_dem: 520000, gia_gio: 120000, dt: 25, mo_ta: 'Cửa sổ lớn thoáng sáng, Smart TV, nước nóng ổn định.' },
    ],
    services: [{ ten: 'Xe đưa ra sân bay 4 chỗ', gia: 100000 }],
  },

  // ======================== HÀ NỘI (6 KS) ========================
  {
    vendorEmail: 'vendor.hn.tayho@smarthotel.vn',
    tinh_thanh: 'Hà Nội',
    quan_huyen: 'Quận Tây Hồ',
    ten_khachsan: 'Westlake Imperial Palace Hotel',
    dia_chi: '18 Quảng An, Quận Tây Hồ, Hà Nội',
    mo_ta:
      'Khách sạn 5 sao sang trọng bên bờ Hồ Tây lộng gió với hồ bơi vô cực, spa đẳng cấp, phòng tập gym, nhà hàng Á-Âu và quầy bar tầng thượng ngắm hoàng hôn Hà Nội.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Phòng tập Gym', 'Spa & Massage', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng'],
    roomTypes: [
      { ten: 'Grand Lake View Deluxe', suc_chua: 2, gia_dem: 2450000, gia_gio: null, dt: 40, mo_ta: 'View Hồ Tây thoáng đãng, bồn tắm đá cẩm thạch, nội thất tân cổ điển.' },
      { ten: 'Executive Presidential Suite', suc_chua: 4, gia_dem: 4200000, gia_gio: null, dt: 75, mo_ta: 'Phòng khách riêng sang trọng, quyền lợi Lounge VIP.' },
    ],
    services: [{ ten: 'Trà chiều bên Hồ Tây cho 2 người', gia: 480000 }, { ten: 'Xe Limousine đón sân bay Nội Bài', gia: 550000 }],
  },
  {
    vendorEmail: 'vendor.hn.hoankiem@smarthotel.vn',
    tinh_thanh: 'Hà Nội',
    quan_huyen: 'Quận Hoàn Kiếm',
    ten_khachsan: 'La Siesta Hàng Bè Boutique Hotel',
    dia_chi: '54 Hàng Bè, Quận Hoàn Kiếm, Hà Nội',
    mo_ta:
      'Khách sạn boutique 4 sao phong cách Đông Dương ngay trung tâm Phố Cổ, chỉ 3 phút đi bộ ra Hồ Gươm, nổi tiếng với dịch vụ spa trị liệu và quầy bar rooftop lãng mạn.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Spa & Massage', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng', 'Lễ tân 24/7'],
    roomTypes: [
      { ten: 'Indochine Deluxe Room', suc_chua: 2, gia_dem: 1480000, gia_gio: null, dt: 28, mo_ta: 'Thiết kế gỗ trầm ấm áp, ban công kiểu Pháp nhìn ra Phố Cổ.' },
      { ten: 'Hồ Gươm Honeymoon Suite', suc_chua: 2, gia_dem: 2100000, gia_gio: null, dt: 42, mo_ta: 'Lãng mạn cho cặp đôi, bồn tắm nằm cổ điển và góc trà đạo.' },
    ],
    services: [{ ten: 'Tour ẩm thực Phố Cổ có hướng dẫn viên', gia: 450000 }],
  },
  {
    vendorEmail: 'vendor.hn.hoankiem@smarthotel.vn',
    tinh_thanh: 'Hà Nội',
    quan_huyen: 'Quận Ba Đình',
    ten_khachsan: 'Ba Đình Executive Center Hotel',
    dia_chi: '102 Kim Mã, Quận Ba Đình, Hà Nội',
    mo_ta:
      'Khách sạn 4 sao chuyên phục vụ khách công tác và hội nghị tại khu vực Ba Đình – ngoại giao đoàn, đầy đủ phòng họp chuẩn quốc tế, phòng gym và buffet sáng.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Phòng họp / Hội nghị', 'Phòng tập Gym', 'Nhà hàng buffet sáng', 'Bãi đỗ xe miễn phí', 'Lễ tân 24/7'],
    roomTypes: [
      { ten: 'Executive Business King', suc_chua: 2, gia_dem: 1320000, gia_gio: 260000, dt: 32, mo_ta: 'Wi-Fi tốc độ cao, bàn làm việc lớn, cách âm chuẩn văn phòng.' },
      { ten: 'Family Connecting Suite', suc_chua: 4, gia_dem: 2150000, gia_gio: null, dt: 56, mo_ta: 'Phòng thông nhau rộng rãi cho gia đình 4 người.' },
    ],
    services: [{ ten: 'Đưa đón sân bay Nội Bài 1 chiều', gia: 380000 }],
  },
  {
    vendorEmail: 'vendor.hn.tayho@smarthotel.vn',
    tinh_thanh: 'Hà Nội',
    quan_huyen: 'Quận Tây Hồ',
    ten_khachsan: 'Sen Tây Hồ Garden Villa',
    dia_chi: '29 Tô Ngọc Vân, Quận Tây Hồ, Hà Nội',
    mo_ta:
      'Villa sân vườn yên tĩnh ẩn mình trong khu phố Tây Tô Ngọc Vân, có bếp riêng, không gian xanh mát, thân thiện với thú cưng, phù hợp nghỉ dưỡng cuối tuần.',
    loai_hinh: 'VILLA',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Cho phép thú cưng', 'Spa & Massage'],
    roomTypes: [
      { ten: 'Garden Suite Ban Công', suc_chua: 2, gia_dem: 1450000, gia_gio: null, dt: 45, mo_ta: 'Ban công phủ hoa giấy, bồn tắm ngâm thảo mộc, cực kỳ yên tĩnh.' },
      { ten: 'Nguyên Căn Villa 3 Phòng Ngủ', suc_chua: 6, gia_dem: 3900000, gia_gio: null, dt: 140, mo_ta: 'Sân vườn BBQ riêng, phòng khách rộng cho đại gia đình.' },
    ],
    services: [{ ten: 'Bữa sáng phục vụ tận sân vườn', gia: 220000 }],
  },
  {
    vendorEmail: 'vendor.hn.caugiay@smarthotel.vn',
    tinh_thanh: 'Hà Nội',
    quan_huyen: 'Quận Cầu Giấy',
    ten_khachsan: 'The Muse Cine Homestay Cầu Giấy',
    dia_chi: '68 Trần Thái Tông, Quận Cầu Giấy, Hà Nội',
    mo_ta:
      'Homestay căn hộ phong cách Hàn Quốc trẻ trung, trang bị máy chiếu phim Netflix màn hình lớn, bồn tắm chill, hỗ trợ thuê theo giờ linh hoạt cho cặp đôi.',
    loai_hinh: 'HOMESTAY',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Lễ tân 24/7', 'Cho phép thú cưng'],
    roomTypes: [
      { ten: 'Cine Studio Máy Chiếu 4K', suc_chua: 2, gia_dem: 590000, gia_gio: 140000, dt: 26, mo_ta: 'Máy chiếu 4K có sẵn Netflix, ánh đèn ấm áp lãng mạn.' },
      { ten: 'Bathtub Loft Couple', suc_chua: 2, gia_dem: 750000, gia_gio: 175000, dt: 32, mo_ta: 'Bồn tắm nằm cạnh cửa sổ lớn, tinh dầu thư giãn miễn phí.' },
    ],
    services: [{ ten: 'Gói trang trí phòng lãng mạn (nến & bóng)', gia: 250000 }],
  },
  {
    vendorEmail: 'vendor.hn.caugiay@smarthotel.vn',
    tinh_thanh: 'Hà Nội',
    quan_huyen: 'Quận Cầu Giấy',
    ten_khachsan: 'Láng Hạ Cozy Mini Hotel',
    dia_chi: '142 Trung Kính, Quận Cầu Giấy, Hà Nội',
    mo_ta:
      'Khách sạn mini sạch sẽ giá tiết kiệm ngay trung tâm văn phòng Cầu Giấy, hỗ trợ đặt theo giờ nghỉ trưa (2h–6h) và qua đêm, có chỗ gửi xe miễn phí.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Lễ tân 24/7'],
    roomTypes: [
      { ten: 'Standard Mini Room', suc_chua: 2, gia_dem: 360000, gia_gio: 85000, dt: 19, mo_ta: 'Sạch thơm, check-in nhanh, phù hợp nghỉ trưa văn phòng.' },
      { ten: 'Superior Balcony Queen', suc_chua: 2, gia_dem: 480000, gia_gio: 110000, dt: 24, mo_ta: 'Có ban công thoáng mát, Smart TV, minibar.' },
    ],
    services: [{ ten: 'Combo cà phê & điểm tâm sáng', gia: 90000 }],
  },

  // ======================== LÂM ĐỒNG - ĐÀ LẠT (6 KS) ========================
  {
    vendorEmail: 'vendor.dl.tuyenlam@smarthotel.vn',
    tinh_thanh: 'Lâm Đồng',
    quan_huyen: 'TP. Đà Lạt',
    ten_khachsan: 'Tuyền Lâm Swiss-Pine Resort & Spa',
    dia_chi: 'Phân khu 7, Khu du lịch Hồ Tuyền Lâm, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Resort 5 sao phong cách châu Âu giữa rừng thông nguyên sinh bên Hồ Tuyền Lâm, có hồ bơi nước ấm vô cực, spa thảo dược, nhà hàng view hồ siêu lãng mạn cho cặp đôi.',
    loai_hinh: 'RESORT',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Spa & Massage', 'Nhà hàng buffet sáng', 'Bãi đỗ xe miễn phí', 'Đưa đón sân bay'],
    roomTypes: [
      { ten: 'Pine Forest Deluxe Balcony', suc_chua: 2, gia_dem: 2350000, gia_gio: null, dt: 40, mo_ta: 'Ban công ngắm rừng thông và sương sớm, bồn tắm nước nóng.' },
      { ten: 'Lakefront Honeymoon Villa', suc_chua: 2, gia_dem: 3800000, gia_gio: null, dt: 68, mo_ta: 'Biệt thự riêng hướng Hồ Tuyền Lâm, lò sưởi ấm cúng.' },
    ],
    services: [{ ten: 'Chèo SUP ngắm bình minh Hồ Tuyền Lâm', gia: 320000 }, { ten: 'Set lẩu gà lá é & rượu vang Đà Lạt', gia: 650000 }],
  },
  {
    vendorEmail: 'vendor.dl.thong@smarthotel.vn',
    tinh_thanh: 'Lâm Đồng',
    quan_huyen: 'TP. Đà Lạt',
    ten_khachsan: 'Đồi Thông Sương Sớm Villa Đà Lạt',
    dia_chi: '16 Đặng Thái Thân, Phường 3, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Biệt thự gỗ kính 4 sao trên đồi cao săn mây, không khí se lạnh yên tĩnh, có sân BBQ lửa trại, cho phép mang theo thú cưng, tuyệt vời cho gia đình và cặp đôi.',
    loai_hinh: 'VILLA',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Cho phép thú cưng', 'Nhà hàng buffet sáng'],
    roomTypes: [
      { ten: 'Cloud View Couple Room', suc_chua: 2, gia_dem: 1150000, gia_gio: null, dt: 32, mo_ta: 'Cửa kính tràn viền săn mây mỗi sáng, máy sưởi và bồn tắm gỗ.' },
      { ten: 'Pine Hill Family Villa 4 Khách', suc_chua: 4, gia_dem: 2250000, gia_gio: null, dt: 75, mo_ta: '2 phòng ngủ riêng, phòng khách có lò sưởi và sân BBQ.' },
    ],
    services: [{ ten: 'Tiệc nướng BBQ sân vườn cho 4 người', gia: 850000 }],
  },
  {
    vendorEmail: 'vendor.dl.thong@smarthotel.vn',
    tinh_thanh: 'Lâm Đồng',
    quan_huyen: 'TP. Đà Lạt',
    ten_khachsan: 'Le Petit Pháp Cổ Boutique Đà Lạt',
    dia_chi: '28 Trần Hưng Đạo, Phường 10, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Khách sạn boutique 4 sao mang nét kiến trúc biệt thự Pháp cổ lãng mạn, vườn hoa cẩm tú cầu rực rỡ, giá dưới 2 triệu cực lý tưởng cho các cặp đôi trăng mật.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Nhà hàng buffet sáng', 'Spa & Massage', 'Bãi đỗ xe miễn phí', 'Lễ tân 24/7'],
    roomTypes: [
      { ten: 'Classic French Garden Room', suc_chua: 2, gia_dem: 1290000, gia_gio: null, dt: 30, mo_ta: 'View vườn hoa cẩm tú cầu, nội thất cổ điển tinh tế.' },
      { ten: 'Romantic Attic Suite', suc_chua: 2, gia_dem: 1680000, gia_gio: null, dt: 42, mo_ta: 'Phòng áp mái ấm cúng, bồn tắm nằm ngắm bầu trời sao.' },
    ],
    services: [{ ten: 'Set trà bánh phong cách Pháp', gia: 280000 }],
  },
  {
    vendorEmail: 'vendor.dl.tuyenlam@smarthotel.vn',
    tinh_thanh: 'Lâm Đồng',
    quan_huyen: 'TP. Đà Lạt',
    ten_khachsan: 'Xuân Hương Grand Central Hotel',
    dia_chi: '05 Lê Đại Hành, Phường 1, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Khách sạn 4 sao ngay trung tâm Chợ Đêm Đà Lạt và Hồ Xuân Hương, thuận tiện di chuyển ăn uống, có phòng họp công tác, buffet sáng và lễ tân 24/7.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Nhà hàng buffet sáng', 'Phòng họp / Hội nghị', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      { ten: 'Deluxe City & Lake View', suc_chua: 2, gia_dem: 1090000, gia_gio: 220000, dt: 30, mo_ta: 'Nhìn thẳng ra Hồ Xuân Hương, đi bộ 2 phút tới Chợ Đêm.' },
      { ten: 'Family Quadruple Room', suc_chua: 4, gia_dem: 1690000, gia_gio: null, dt: 46, mo_ta: 'Hai giường King rộng rãi cho gia đình 4 người.' },
    ],
    services: [{ ten: 'Đưa đón sân bay Liên Khương', gia: 300000 }],
  },
  {
    vendorEmail: 'vendor.dl.center@smarthotel.vn',
    tinh_thanh: 'Lâm Đồng',
    quan_huyen: 'TP. Đà Lạt',
    ten_khachsan: 'Nhà Của Mây Homestay Đà Lạt',
    dia_chi: '72 Triệu Việt Vương, Phường 4, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Homestay gỗ mộc siêu dễ thương có sân vườn cafe săn mây, phòng có máy chiếu xem phim, bồn tắm view đồi và cho phép mang thú cưng, giá mềm cho cặp đôi.',
    loai_hinh: 'HOMESTAY',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Cho phép thú cưng'],
    roomTypes: [
      { ten: 'Bungalow Gỗ View Thung Lũng', suc_chua: 2, gia_dem: 680000, gia_gio: 150000, dt: 26, mo_ta: 'Bungalow riêng tư, ban công gỗ, có máy chiếu Netflix.' },
      { ten: 'Phòng Đôi Bồn Tắm Kính', suc_chua: 2, gia_dem: 890000, gia_gio: 190000, dt: 32, mo_ta: 'Bồn tắm nước nóng ngắm rừng thông, cực kỳ lãng mạn.' },
    ],
    services: [{ ten: 'Thuê xe máy tay ga (1 ngày)', gia: 140000 }],
  },
  {
    vendorEmail: 'vendor.dl.center@smarthotel.vn',
    tinh_thanh: 'Lâm Đồng',
    quan_huyen: 'TP. Đà Lạt',
    ten_khachsan: 'Sương Mai Cozy Mini Hotel Đà Lạt',
    dia_chi: '45 Phan Bội Châu, Phường 1, TP. Đà Lạt, Lâm Đồng',
    mo_ta:
      'Khách sạn mini ấm áp giá bình dân ngay trung tâm Đà Lạt, phòng mới sạch đẹp, hỗ trợ đặt phòng theo giờ linh hoạt cho khách tới sớm trước giờ nhận phòng.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      { ten: 'Standard Warm Queen', suc_chua: 2, gia_dem: 380000, gia_gio: 90000, dt: 20, mo_ta: 'Chăn ga dày ấm, nước nóng nhanh, ngay gần chợ Đà Lạt.' },
      { ten: 'Twin View Phố Núi', suc_chua: 4, gia_dem: 620000, gia_gio: 140000, dt: 30, mo_ta: '2 giường đôi phù hợp nhóm bạn 4 người tiết kiệm.' },
    ],
    services: [{ ten: 'Gửi hành lý & tắm nóng sớm', gia: 60000 }],
  },

  // ======================== KHÁNH HÒA - NHA TRANG (6 KS) ========================
  {
    vendorEmail: 'vendor.nt.camranh@smarthotel.vn',
    tinh_thanh: 'Khánh Hòa',
    quan_huyen: 'TP. Cam Ranh',
    ten_khachsan: 'Alma Crystal Bãi Dài Resort & Spa',
    dia_chi: 'Lô D7A2, Bãi Dài, TP. Cam Ranh, Khánh Hòa',
    mo_ta:
      'Resort 5 sao chuẩn quốc tế bên bờ biển Bãi Dài Cam Ranh với bãi biển riêng cát trắng mịn, hồ bơi vô cực sát biển, công viên nước mini cho gia đình và spa cao cấp.',
    loai_hinh: 'RESORT',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Spa & Massage', 'Nhà hàng buffet sáng', 'Hướng biển', 'Đưa đón sân bay'],
    roomTypes: [
      { ten: 'Oceanfront Suite Balcony', suc_chua: 2, gia_dem: 2490000, gia_gio: null, dt: 48, mo_ta: 'Hướng biển Bãi Dài trực diện, ban công ngắm bình minh.' },
      { ten: 'Family Pavilion 4 Người', suc_chua: 4, gia_dem: 3950000, gia_gio: null, dt: 88, mo_ta: 'Phòng rộng rãi cho gia đình 4 người, gần khu hồ bơi trẻ em.' },
    ],
    services: [{ ten: 'Đưa đón sân bay Cam Ranh miễn phí 1 chiều nâng cấp 2 chiều', gia: 280000 }, { ten: 'Buffet hải sản tối bên biển', gia: 690000 }],
  },
  {
    vendorEmail: 'vendor.nt.tranphu@smarthotel.vn',
    tinh_thanh: 'Khánh Hòa',
    quan_huyen: 'TP. Nha Trang',
    ten_khachsan: 'Trần Phú Ocean Sky Tower Hotel',
    dia_chi: '78 Trần Phú, Phường Lộc Thọ, TP. Nha Trang, Khánh Hòa',
    mo_ta:
      'Khách sạn 5 sao mặt tiền đường biển Trần Phú, hồ bơi vô cực tầng 28 nhìn trọn vịnh Nha Trang, sky bar sôi động, phòng gym và buffet sáng đa dạng.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Phòng tập Gym', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng', 'Hướng biển'],
    roomTypes: [
      { ten: 'Premier Ocean View King', suc_chua: 2, gia_dem: 1750000, gia_gio: null, dt: 36, mo_ta: 'Tầng cao nhìn toàn cảnh vịnh Nha Trang, bồn tắm nằm kính.' },
      { ten: 'Family Ocean Corner 4 Khách', suc_chua: 4, gia_dem: 2790000, gia_gio: null, dt: 58, mo_ta: '2 giường lớn, góc kính 180 độ ngắm biển cực đẹp.' },
    ],
    services: [{ ten: 'Vé cáp treo & vui chơi VinWonders (combo hỗ trợ)', gia: 950000 }],
  },
  {
    vendorEmail: 'vendor.nt.honchong@smarthotel.vn',
    tinh_thanh: 'Khánh Hòa',
    quan_huyen: 'TP. Nha Trang',
    ten_khachsan: 'Hòn Chồng Sunset Boutique Hotel',
    dia_chi: '15 Phạm Văn Đồng, Phường Vĩnh Phước, TP. Nha Trang, Khánh Hòa',
    mo_ta:
      'Khách sạn boutique 4 sao sát biển Hòn Chồng yên bình, hồ bơi sân thượng view biển, không gian tinh tế giá tốt cho cặp đôi và gia đình nhỏ.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Hướng biển', 'Nhà hàng buffet sáng', 'Lễ tân 24/7'],
    roomTypes: [
      { ten: 'Sea Breeze Deluxe', suc_chua: 2, gia_dem: 980000, gia_gio: 210000, dt: 30, mo_ta: 'Ban công đón gió biển Hòn Chồng, nội thất trẻ trung.' },
      { ten: 'Sunset Family Suite', suc_chua: 4, gia_dem: 1580000, gia_gio: null, dt: 48, mo_ta: 'Phù hợp gia đình 4 người, giá tốt gần biển.' },
    ],
    services: [{ ten: 'Tour 3 đảo Nha Trang kèm ăn trưa', gia: 650000 }],
  },
  {
    vendorEmail: 'vendor.nt.camranh@smarthotel.vn',
    tinh_thanh: 'Khánh Hòa',
    quan_huyen: 'TP. Nha Trang',
    ten_khachsan: 'An Viên Bay Pool Villa Nha Trang',
    dia_chi: 'Khu đô thị biển An Viên, Phường Vĩnh Trường, TP. Nha Trang, Khánh Hòa',
    mo_ta:
      'Biệt thự biển nguyên căn 5 sao tại khu nghỉ dưỡng An Viên, có hồ bơi riêng, bếp hiện đại, cho phép thú cưng, chỉ vài bước ra bãi tắm riêng yên tĩnh.',
    loai_hinh: 'VILLA',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Bãi đỗ xe miễn phí', 'Hướng biển', 'Cho phép thú cưng'],
    roomTypes: [
      { ten: 'Villa Biển 3 Phòng Ngủ', suc_chua: 6, gia_dem: 4500000, gia_gio: null, dt: 160, mo_ta: 'Hồ bơi riêng, sân BBQ, bếp đầy đủ cho gia đình lớn.' },
      { ten: 'Villa Biển 2 Phòng Ngủ', suc_chua: 4, gia_dem: 3200000, gia_gio: null, dt: 115, mo_ta: 'Không gian sang trọng, riêng tư sát biển An Viên.' },
    ],
    services: [{ ten: 'Đầu bếp nấu tiệc hải sản tại Villa', gia: 1100000 }],
  },
  {
    vendorEmail: 'vendor.nt.honchong@smarthotel.vn',
    tinh_thanh: 'Khánh Hòa',
    quan_huyen: 'TP. Nha Trang',
    ten_khachsan: 'Biển Xanh Apartment & Homestay',
    dia_chi: '22 Nguyễn Thiện Thuật, TP. Nha Trang, Khánh Hòa',
    mo_ta:
      'Căn hộ homestay gần biển khu phố Tây Nha Trang, chỉ 4 phút ra bãi tắm Trần Phú, có ban công, bếp mini và máy chiếu phim, hỗ trợ thuê theo giờ và qua đêm giá rẻ.',
    loai_hinh: 'HOMESTAY',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hướng biển', 'Bãi đỗ xe miễn phí', 'Cho phép thú cưng'],
    roomTypes: [
      { ten: 'Studio Gần Biển Ban Công', suc_chua: 2, gia_dem: 540000, gia_gio: 120000, dt: 28, mo_ta: 'Có bếp mini, máy giặt, máy chiếu Netflix, cách biển 300m.' },
      { ten: 'Căn Hộ Gia Đình 2PN', suc_chua: 4, gia_dem: 920000, gia_gio: 200000, dt: 52, mo_ta: 'Rộng rãi cho gia đình 4 người đi du lịch biển tiết kiệm.' },
    ],
    services: [{ ten: 'Thuê xe máy tay ga Nha Trang', gia: 130000 }],
  },
  {
    vendorEmail: 'vendor.nt.tranphu@smarthotel.vn',
    tinh_thanh: 'Khánh Hòa',
    quan_huyen: 'TP. Nha Trang',
    ten_khachsan: 'Nha Trang Central Mini Stay',
    dia_chi: '94 Hùng Vương, Phường Lộc Thọ, TP. Nha Trang, Khánh Hòa',
    mo_ta:
      'Khách sạn mini hiện đại ngay trung tâm du lịch Nha Trang, gần chợ đêm và bãi biển, lễ tân 24/7, hỗ trợ đặt theo giờ nghỉ ngơi sau khi đi tour đảo.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      { ten: 'Standard Queen Gần Biển', suc_chua: 2, gia_dem: 370000, gia_gio: 85000, dt: 20, mo_ta: 'Phòng mới sạch sẽ, máy lạnh êm, hỗ trợ nghỉ 2-4 giờ.' },
      { ten: 'Deluxe Twin 4 Khách', suc_chua: 4, gia_dem: 590000, gia_gio: 135000, dt: 28, mo_ta: 'Hai giường đôi rộng, gần các quán hải sản nổi tiếng.' },
    ],
    services: [{ ten: 'Xe tiễn sân bay Cam Ranh 4 chỗ', gia: 290000 }],
  },

  // ======================== KIÊN GIANG - PHÚ QUỐC (6 KS) ========================
  {
    vendorEmail: 'vendor.pq.duongdong@smarthotel.vn',
    tinh_thanh: 'Kiên Giang',
    quan_huyen: 'TP. Phú Quốc',
    ten_khachsan: 'Long Beach Horizon Resort & Spa Phú Quốc',
    dia_chi: 'Đường Trần Hưng Đạo, Bãi Trường, TP. Phú Quốc, Kiên Giang',
    mo_ta:
      'Resort 5 sao sang trọng trực diện Bãi Trường — nơi ngắm hoàng hôn đẹp nhất Phú Quốc, sở hữu hồ bơi vô cực tràn bờ, spa bãi biển, sky bar và đưa đón sân bay.',
    loai_hinh: 'RESORT',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Spa & Massage', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng', 'Hướng biển', 'Đưa đón sân bay'],
    roomTypes: [
      { ten: 'Sunset Ocean Deluxe', suc_chua: 2, gia_dem: 2550000, gia_gio: null, dt: 45, mo_ta: 'Ban công ngắm hoàng hôn Phú Quốc, bồn tắm nằm hướng biển.' },
      { ten: 'Beachfront Pool Bungalow', suc_chua: 4, gia_dem: 4600000, gia_gio: null, dt: 85, mo_ta: 'Bungalow riêng có hồ bơi sát biển cho cặp đôi hoặc gia đình.' },
    ],
    services: [{ ten: 'Tiệc tối lãng mạn trên bãi biển cho 2 người', gia: 1450000 }, { ten: 'Tour cano 4 đảo Nam Phú Quốc', gia: 750000 }],
  },
  {
    vendorEmail: 'vendor.pq.onglang@smarthotel.vn',
    tinh_thanh: 'Kiên Giang',
    quan_huyen: 'TP. Phú Quốc',
    ten_khachsan: 'Ông Lang Tropical Eco Villa Phú Quốc',
    dia_chi: 'Tổ 3, Ấp Ông Lang, Xã Cửa Dương, TP. Phú Quốc, Kiên Giang',
    mo_ta:
      'Khu biệt thự sinh thái 5 sao ẩn mình giữa vườn dừa nhiệt đới sát bãi biển Ông Lang hoang sơ, có hồ bơi riêng, thân thiện thú cưng, cực kỳ yên tĩnh thư giãn.',
    loai_hinh: 'VILLA',
    hang_sao: 5,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Spa & Massage', 'Hướng biển', 'Cho phép thú cưng', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      { ten: 'Garden Pool Villa 1PN', suc_chua: 2, gia_dem: 2850000, gia_gio: null, dt: 72, mo_ta: 'Hồ bơi riêng giữa vườn xanh, bồn tắm ngoài trời siêu chill.' },
      { ten: 'Tropical Family Villa 3PN', suc_chua: 6, gia_dem: 5400000, gia_gio: null, dt: 160, mo_ta: 'Biệt thự lớn cho nhóm bạn/gia đình, bếp riêng và sân BBQ.' },
    ],
    services: [{ ten: 'Massage tinh dầu dừa nhiệt đới', gia: 490000 }],
  },
  {
    vendorEmail: 'vendor.pq.anthoi@smarthotel.vn',
    tinh_thanh: 'Kiên Giang',
    quan_huyen: 'TP. Phú Quốc',
    ten_khachsan: 'Sunset Town Mediterranean Boutique',
    dia_chi: 'Khu Thị Trấn Hoàng Hôn, Phường An Thới, TP. Phú Quốc, Kiên Giang',
    mo_ta:
      'Khách sạn boutique 4 sao phong cách Địa Trung Hải rực rỡ ngay Thị Trấn Hoàng Hôn, đi bộ ra Cầu Hôn và ga cáp treo Hòn Thơm, view biển và pháo hoa đêm cực đẹp.',
    loai_hinh: 'BOUTIQUE',
    hang_sao: 4,
    cho_phep_dat_theo_gio: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hướng biển', 'Quầy bar tầng thượng', 'Nhà hàng buffet sáng', 'Lễ tân 24/7'],
    roomTypes: [
      { ten: 'Kiss Bridge Ocean View', suc_chua: 2, gia_dem: 1620000, gia_gio: null, dt: 34, mo_ta: 'Ban công ngắm Cầu Hôn và show pháo hoa mỗi tối.' },
      { ten: 'Mediterranean Family Suite', suc_chua: 4, gia_dem: 2350000, gia_gio: null, dt: 54, mo_ta: 'Nội thất Ý sang trọng, 2 giường lớn cho gia đình.' },
    ],
    services: [{ ten: 'Hỗ trợ vé cáp treo Hòn Thơm khứ hồi', gia: 650000 }],
  },
  {
    vendorEmail: 'vendor.pq.duongdong@smarthotel.vn',
    tinh_thanh: 'Kiên Giang',
    quan_huyen: 'TP. Phú Quốc',
    ten_khachsan: 'Dương Đông Seaside Plaza Hotel',
    dia_chi: '118 Trần Hưng Đạo, Phường Dương Đông, TP. Phú Quốc, Kiên Giang',
    mo_ta:
      'Khách sạn 4 sao ngay trung tâm Dương Đông gần Chợ Đêm Phú Quốc, có hồ bơi ngoài trời, phòng tập gym, phòng họp công tác và buffet sáng hải sản tươi ngon.',
    loai_hinh: 'KHACH_SAN',
    hang_sao: 4,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Phòng tập Gym', 'Nhà hàng buffet sáng', 'Phòng họp / Hội nghị', 'Đưa đón sân bay'],
    roomTypes: [
      { ten: 'Deluxe Pool & Sea View', suc_chua: 2, gia_dem: 1190000, gia_gio: 250000, dt: 32, mo_ta: 'Gần chợ đêm và biển, ban công thoáng, hỗ trợ nghỉ theo giờ.' },
      { ten: 'Senior Family Ocean Room', suc_chua: 4, gia_dem: 1790000, gia_gio: null, dt: 48, mo_ta: 'Rộng rãi cho gia đình 4 người, tiện đi lại khắp đảo.' },
    ],
    services: [{ ten: 'Đưa đón sân bay Phú Quốc', gia: 200000 }],
  },
  {
    vendorEmail: 'vendor.pq.onglang@smarthotel.vn',
    tinh_thanh: 'Kiên Giang',
    quan_huyen: 'TP. Phú Quốc',
    ten_khachsan: 'Coconut Palm Homestay Phú Quốc',
    dia_chi: 'Hẻm 91 Trần Hưng Đạo, TP. Phú Quốc, Kiên Giang',
    mo_ta:
      'Homestay bungalow vườn dừa yên tĩnh cách biển 5 phút đi bộ, giá siêu tốt cho cặp đôi và khách du lịch bụi, có bếp chung, cho phép thú cưng và thuê xe máy tại chỗ.',
    loai_hinh: 'HOMESTAY',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Hướng biển', 'Cho phép thú cưng'],
    roomTypes: [
      { ten: 'Bungalow Vườn Dừa Couple', suc_chua: 2, gia_dem: 620000, gia_gio: 140000, dt: 26, mo_ta: 'Hiên gỗ có võng thư giãn, không gian xanh mát yên tĩnh.' },
      { ten: 'Family Bungalow 4 Khách', suc_chua: 4, gia_dem: 980000, gia_gio: 210000, dt: 42, mo_ta: '2 giường lớn, sân hiên rộng cho gia đình nhỏ.' },
    ],
    services: [{ ten: 'Thuê xe máy khám phá đảo Ngọc (1 ngày)', gia: 150000 }],
  },
  {
    vendorEmail: 'vendor.pq.anthoi@smarthotel.vn',
    tinh_thanh: 'Kiên Giang',
    quan_huyen: 'TP. Phú Quốc',
    ten_khachsan: 'Phú Quốc Airport Transit Mini Hotel',
    dia_chi: 'Đường Nguyễn Văn Cừ, Xã Dương Tơ, TP. Phú Quốc, Kiên Giang',
    mo_ta:
      'Khách sạn mini sạch đẹp chỉ cách sân bay Phú Quốc 7 phút, hỗ trợ đặt theo giờ nghỉ trưa linh hoạt (2h–6h) cho khách chờ bay tối hoặc vừa đáp chuyến sớm.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí', 'Đưa đón sân bay'],
    roomTypes: [
      { ten: 'Standard Transit Queen', suc_chua: 2, gia_dem: 420000, gia_gio: 100000, dt: 22, mo_ta: 'Phòng mới thoáng sạch, máy lạnh mát, hỗ trợ nhận phòng nhanh.' },
      { ten: 'Superior Balcony Room', suc_chua: 2, gia_dem: 550000, gia_gio: 130000, dt: 26, mo_ta: 'Có ban công, Smart TV Netflix, gần bãi biển Bãi Trường.' },
    ],
    services: [{ ten: 'Xe tiễn sân bay Phú Quốc 4 chỗ', gia: 120000 }],
  },
];

const SAMPLE_REVIEWS = [
  { so_sao: 5, binh_luan: 'Phòng rất sạch sẽ, đúng như hình ảnh, nhân viên lễ tân nhiệt tình và hỗ trợ nhận phòng cực nhanh. Sẽ quay lại lần sau!' },
  { so_sao: 4, binh_luan: 'Vị trí thuận tiện đi tham quan ăn uống, không gian thoáng và yên tĩnh, mức giá rất hợp lý so với chất lượng dịch vụ.' },
  { so_sao: 5, binh_luan: 'Trải nghiệm tuyệt vời cho chuyến nghỉ dưỡng cuối tuần! Tiện nghi đầy đủ, view đẹp và bữa sáng rất ngon.' },
  { so_sao: 5, binh_luan: 'Cực kỳ hài lòng, phòng thơm tho ấm cúng, check-in nhanh gọn, rất phù hợp cho cặp đôi và gia đình.' },
];

async function ensureLocation(tinh_thanh, quan_huyen) {
  const existing = await prisma.dia_diem.findFirst({
    where: { tinh_thanh, quan_huyen },
  });
  if (existing) return existing;

  const baseSlug = toSlug(`${tinh_thanh} ${quan_huyen}`);
  let slug = baseSlug;
  let counter = 1;
  while (await prisma.dia_diem.findUnique({ where: { slug } })) {
    counter += 1;
    slug = `${baseSlug}-${counter}`;
  }
  return prisma.dia_diem.create({
    data: { tinh_thanh, quan_huyen, slug },
  });
}

async function seedTouristDestinations() {
  console.log('=== BẮT ĐẦU SEED 15 NCC & 30 KHÁCH SẠN DU LỊCH NỔI TIẾNG ===');

  const vendorRole = await prisma.vai_tro.findUnique({ where: { ten_vaitro: 'VENDOR' } });
  if (!vendorRole) throw new Error('Không tìm thấy vai trò VENDOR trong bảng vai_tro.');

  const passwordHash = await bcrypt.hash('Vendor@123', 10);

  // 1. Tạo / đảm bảo 15 nhà cung cấp mẫu
  const vendorProfileByEmail = new Map();
  let createdVendors = 0;

  for (const v of TOURIST_VENDORS) {
    let user = await prisma.nguoi_dung.findUnique({
      where: { email: v.email },
      include: { ho_so_ncc: true },
    });

    if (!user) {
      user = await prisma.nguoi_dung.create({
        data: {
          ho_ten: v.ho_ten,
          email: v.email,
          mat_khau: passwordHash,
          id_vaitro: vendorRole.id_vaitro,
          trang_thai_tk: 'HOAT_DONG',
          ho_so_ncc: {
            create: {
              ten_doanh_nghiep: v.ten_doanh_nghiep,
              ma_so_thue: v.ma_so_thue,
              so_tai_khoan: v.so_tai_khoan,
              ty_le_chiet_khau: v.ty_le_chiet_khau,
              trang_thai_duyet: 'DA_DUYET',
            },
          },
        },
        include: { ho_so_ncc: true },
      });
      createdVendors += 1;
    } else if (!user.ho_so_ncc) {
      const profile = await prisma.ho_so_ncc.create({
        data: {
          id_nguoidung: user.id_nguoidung,
          ten_doanh_nghiep: v.ten_doanh_nghiep,
          ma_so_thue: v.ma_so_thue,
          so_tai_khoan: v.so_tai_khoan,
          ty_le_chiet_khau: v.ty_le_chiet_khau,
          trang_thai_duyet: 'DA_DUYET',
        },
      });
      user.ho_so_ncc = profile;
      createdVendors += 1;
    }
    vendorProfileByEmail.set(v.email, user.ho_so_ncc);
  }
  console.log(`[Vendors] Đã tạo mới ${createdVendors} NCC (tổng cấu hình: ${TOURIST_VENDORS.length}).`);

  // 2. Lấy bảng tiện ích & danh sách user khách hàng mẫu để gắn đánh giá
  const allAmenities = await prisma.tien_ich.findMany();
  const amenityByName = new Map(allAmenities.map((a) => [a.ten_tienich, a.id_tienich]));

  const customerRole = await prisma.vai_tro.findUnique({ where: { ten_vaitro: 'USER' } });
  const customers = customerRole
    ? await prisma.nguoi_dung.findMany({
        where: { id_vaitro: customerRole.id_vaitro, trang_thai_tk: 'HOAT_DONG' },
        take: 10,
        orderBy: { id_nguoidung: 'asc' },
      })
    : [];

  // 3. Tạo 30 khách sạn + loại phòng + phòng vật lý + tiện ích + dịch vụ + đánh giá + embedding
  let createdHotels = 0;
  let createdRoomTypes = 0;
  let createdRooms = 0;
  let createdReviews = 0;

  for (let idx = 0; idx < TOURIST_HOTELS.length; idx += 1) {
    const item = TOURIST_HOTELS[idx];
    let hotel = await prisma.khach_san.findFirst({
      where: { ten_khachsan: item.ten_khachsan },
    });

    if (!hotel) {
      const vendorProfile = vendorProfileByEmail.get(item.vendorEmail);
      if (!vendorProfile) throw new Error(`Thiếu hồ sơ NCC cho email ${item.vendorEmail}`);

      const loc = await ensureLocation(item.tinh_thanh, item.quan_huyen);

      const amenityIds = item.amenities
        .map((name) => amenityByName.get(name))
        .filter(Boolean);

      hotel = await prisma.khach_san.create({
        data: {
          id_ncc: vendorProfile.id_ncc,
          id_diadiem: loc.id_diadiem,
          ten_khachsan: item.ten_khachsan,
          dia_chi: item.dia_chi,
          mo_ta: item.mo_ta,
          hang_sao: item.hang_sao,
          loai_hinh: item.loai_hinh,
          cho_phep_dat_theo_gio: Boolean(item.cho_phep_dat_theo_gio),
          trang_thai_duyet: 'DA_DUYET',
          khach_san_tien_ich: {
            create: amenityIds.map((id_tienich) => ({ id_tienich })),
          },
          dich_vu: {
            create: (item.services || []).map((s) => ({
              ten_dichvu: s.ten,
              gia_dichvu: s.gia,
              don_vi_tinh: s.don_vi || 'Lượt',
            })),
          },
        },
      });
      createdHotels += 1;

      // Tạo 2 loại phòng + 3 phòng vật lý mỗi loại (6 phòng / khách sạn)
      for (let rtIdx = 0; rtIdx < item.roomTypes.length; rtIdx += 1) {
        const rt = item.roomTypes[rtIdx];
        const floor = rtIdx + 1;
        const roomNumbers = [`${floor}01`, `${floor}02`, `${floor}03`];

        const createdRt = await prisma.loai_phong.create({
          data: {
            id_khachsan: hotel.id_khachsan,
            ten_loaiphong: rt.ten,
            suc_chua: rt.suc_chua,
            gia_moi_dem: rt.gia_dem,
            gia_theo_gio: rt.gia_gio,
            dien_tich: rt.dt,
            mo_ta_lp: rt.mo_ta,
            phong: {
              create: roomNumbers.map((so_phong) => ({
                so_phong,
                tang: floor,
                trang_thai_phong: 'TRONG',
              })),
            },
          },
        });
        if (createdRt) {
          createdRoomTypes += 1;
          createdRooms += roomNumbers.length;
        }
      }
    }

    // Tạo 2 đánh giá mẫu cho mỗi khách sạn (nếu chưa có)
    const existingReviews = await prisma.danh_gia.count({
      where: { id_khachsan: hotel.id_khachsan },
    });
    if (existingReviews === 0 && customers.length > 0) {
      const reviewCount = Math.min(2, customers.length);
      for (let rIdx = 0; rIdx < reviewCount; rIdx += 1) {
        const cust = customers[(idx + rIdx) % customers.length];
        const tpl = SAMPLE_REVIEWS[(idx + rIdx) % SAMPLE_REVIEWS.length];
        await prisma.danh_gia.create({
          data: {
            id_khachsan: hotel.id_khachsan,
            id_nguoidung: cust.id_nguoidung,
            so_sao: tpl.so_sao,
            noi_dung: tpl.binh_luan,
            trang_thai_duyet: 'HIEN_THI',
          },
        });
        createdReviews += 1;
      }
    }

    // Tạo & lưu Local Semantic Vector 256 chiều ngay cho khách sạn mới
    const fullHotel = await prisma.khach_san.findUnique({
      where: { id_khachsan: hotel.id_khachsan },
      include: {
        dia_diem: true,
        loai_phong: true,
        khach_san_tien_ich: { include: { tien_ich: true } },
      },
    });
    const semanticText = buildHotelSemanticText(fullHotel);
    const localVector = buildLocalSemanticVector(semanticText);
    await prisma.khach_san.update({
      where: { id_khachsan: hotel.id_khachsan },
      data: { embedding: localVector },
    });
  }

  const totalHotels = await prisma.khach_san.count();
  const totalVendors = await prisma.ho_so_ncc.count();
  const totalRoomTypes = await prisma.loai_phong.count();
  const totalRooms = await prisma.phong.count();

  console.log(`[Hotels] Tạo mới: ${createdHotels} KS, ${createdRoomTypes} loại phòng, ${createdRooms} phòng vật lý, ${createdReviews} đánh giá.`);
  console.log(`[Tổng DB hiện tại] ${totalHotels} khách sạn | ${totalVendors} NCC | ${totalRoomTypes} loại phòng | ${totalRooms} phòng vật lý.`);
}

seedTouristDestinations()
  .catch((err) => {
    console.error('[Seed Tourist Error]', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

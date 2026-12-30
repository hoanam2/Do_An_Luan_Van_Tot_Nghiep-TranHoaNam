const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { prisma } = require('../../shared/config/prisma');
const { toSlug } = require('../../shared/utils/helpers');
const { buildHotelSemanticText } = require('../../shared/services/ai.service.js');
const { buildLocalSemanticVector } = require('../../shared/utils/localSemantic.util.js');

const TARGET_PER_CITY = 30;

/**
 * Cấu hình từng địa điểm du lịch: quận/khu vực, tuyến đường thực tế,
 * phong cách đặt tên thương hiệu, nhà cung cấp riêng và mô tả đặc trưng vùng miền.
 */
const CITY_SPECS = [
  {
    code: 'hcm',
    tinh_thanh: 'TP. Hồ Chí Minh',
    taxPrefix: '0318',
    vendorCount: 3,
    districts: [
      { name: 'Quận 1', streets: ['Lê Thánh Tôn', 'Nguyễn Huệ', 'Hai Bà Trưng', 'Bùi Thị Xuân'] },
      { name: 'Quận 3', streets: ['Nam Kỳ Khởi Nghĩa', 'Võ Văn Tần', 'Nguyễn Đình Chiểu'] },
      { name: 'Quận 7', streets: ['Nguyễn Đức Cảnh', 'Nguyễn Văn Linh', 'Tôn Dật Tiên'] },
      { name: 'Quận Bình Thạnh', streets: ['Điện Biên Phủ', 'Nguyễn Hữu Cảnh', 'Phan Xích Long'] },
      { name: 'TP. Thủ Đức', streets: ['Xuân Thủy Thảo Điền', 'Song Hành Xa Lộ Hà Nội', 'Mai Chí Thọ'] },
      { name: 'Quận Tân Bình', streets: ['Cộng Hòa', 'Hoàng Văn Thụ', 'Trường Sơn'] },
    ],
    brandPrefixes: [
      'Saigon Emerald', 'Ben Thanh Urban', 'Thao Dien Silk', 'Pearl District', 'Indochina Metro',
      'Landmark Horizon', 'Sài Gòn Lumina', 'Phú Mỹ Central', 'Rivergate Boutique', 'Starlight Metro',
    ],
    vibeText: 'ngay trung tâm năng động TP. Hồ Chí Minh, thuận tiện di chuyển công tác, mua sắm và ẩm thực đêm Sài Gòn',
    serviceTpl: { ten: 'Đưa đón sân bay Tân Sơn Nhất', gia: 220000 },
  },
  {
    code: 'dn',
    tinh_thanh: 'Đà Nẵng',
    taxPrefix: '0403',
    vendorCount: 11,
    districts: [
      { name: 'Quận Sơn Trà', streets: ['Võ Nguyên Giáp', 'Hồ Nghinh', 'Dương Đình Nghệ', 'Phạm Văn Đồng', 'An Thượng 2'] },
      { name: 'Quận Ngũ Hành Sơn', streets: ['Trường Sa', 'Lê Văn Hiến', 'Mỹ Đa Đông', 'Châu Thị Vĩnh Tế'] },
      { name: 'Quận Hải Châu', streets: ['Bạch Đằng', 'Trần Phú', 'Nguyễn Văn Linh', 'Lê Duẩn', 'Đống Đa'] },
      { name: 'Quận Thanh Khê', streets: ['Nguyễn Tất Thành', 'Điện Biên Phủ', 'Hàm Nghi'] },
    ],
    brandPrefixes: [
      'Mỹ Khê Coral', 'Sơn Trà Bay', 'Cầu Rồng Vista', 'Bạch Đằng Pearl', 'Non Nước Breeze',
      'Hàn River Crown', 'Đà Nẵng Marina', 'Biển Đông Azure', 'Golden Sand', 'Linh Ứng Retreat',
      'Phước Mỹ Ocean', 'An Thượng Chill', 'Thanh Khê Sunset', 'Cẩm Lệ Modern', 'Ngũ Hành Zen',
      'Hải Châu Grand', 'Pacific Wave', 'Blue Horizon', 'Seaside Lotus', 'Bà Nà Gateway',
      'Sông Hàn Melody', 'Mỹ An Tropical', 'Ocean Crest', 'Sunrise Peninsula', 'Emerald Coast',
    ],
    vibeText: 'gần bãi biển Mỹ Khê cát trắng và trung tâm sông Hàn Đà Nẵng, dễ dàng tham quan Cầu Rồng, Bà Nà Hills và bán đảo Sơn Trà',
    serviceTpl: { ten: 'Đưa đón sân bay Đà Nẵng / Hội An', gia: 300000 },
  },
  {
    code: 'hn',
    tinh_thanh: 'Hà Nội',
    taxPrefix: '0109',
    vendorCount: 11,
    districts: [
      { name: 'Quận Hoàn Kiếm', streets: ['Hàng Gai', 'Hàng Bông', 'Lý Thường Kiệt', 'Tràng Tiền', 'Cầu Gỗ'] },
      { name: 'Quận Tây Hồ', streets: ['Xuân Diệu', 'Quảng An', 'Trích Sài', 'Âu Cơ', 'Tô Ngọc Vân'] },
      { name: 'Quận Ba Đình', streets: ['Kim Mã', 'Phan Đình Phùng', 'Đội Cấn', 'Liễu Giai'] },
      { name: 'Quận Cầu Giấy', streets: ['Duy Tân', 'Trần Duy Hưng', 'Trung Hòa', 'Xuân Thủy'] },
      { name: 'Quận Đống Đa', streets: ['Nguyễn Chí Thanh', 'Thái Hà', 'Chùa Bộc'] },
    ],
    brandPrefixes: [
      'Hồ Gươm Silk', 'Thăng Long Crown', 'Phố Cổ Lotus', 'Tây Hồ Breeze', 'Tràng An Heritage',
      'Hoàn Kiếm Pearl', 'Ba Đình Imperial', 'Kinh Kỳ Boutique', 'Hàng Đào Classic', 'Xuân Diệu Lake',
      'Lý Thường Kiệt Grand', 'Cầu Giấy Executive', 'Đống Đa Urban', 'Trúc Bạch View', 'Long Biên Vista',
      'Hanoi Old Charm', 'Capital Suites', 'Sen Vàng Westlake', 'Ngọc Hà Cozy', 'Hàng Trống Nest',
      'Láng Hạ Modern', 'Trần Duy Hưng Hub', 'Sông Hồng Luxury', 'Bách Thảo Retreat', 'Chùa Một Cột Inn',
    ],
    vibeText: 'tại thủ đô Hà Nội cổ kính, thuận tiện dạo Phố Cổ, Hồ Gươm, Hồ Tây và các khu văn phòng – ẩm thực nổi tiếng',
    serviceTpl: { ten: 'Xe đưa đón sân bay Nội Bài', gia: 380000 },
  },
  {
    code: 'dl',
    tinh_thanh: 'Lâm Đồng',
    taxPrefix: '5803',
    vendorCount: 11,
    districts: [
      { name: 'TP. Đà Lạt', streets: ['Trần Hưng Đạo', 'Nguyễn Chí Thanh', 'Phan Đình Phùng', 'Triệu Việt Vương', 'Đặng Thái Thân', 'Bùi Thị Xuân', 'Hùng Vương', 'Hoàng Hoa Thám', 'Mai Anh Đào'] },
    ],
    brandPrefixes: [
      'Rừng Thông Mist', 'Hồ Xuân Hương View', 'Tuyền Lâm Cedar', 'Đồi Cỏ Hồng', 'Thung Lũng Hoa',
      'Sương Mù Valley', 'Cẩm Tú Cầu', 'Mimosa Hillside', 'Langbiang Cloud', 'Dã Quỳ Garden',
      'Biệt Thự Pháp Cổ', 'Thông Reo Retreat', 'Mây Trắng Peak', 'Đà Lạt Pine Nest', 'Hồ Than Thở',
      'Lá Phong Cozy', 'Trại Mát Sky', 'Cầu Đất Panorama', 'Nắng Sớm Highland', 'Gió Núi Chalet',
      'Hoa Anh Đào', 'Chợ Đêm Central', 'Đồi Chè Green', 'Thác Prenn Eco', 'Vườn Hồng Boutique',
    ],
    vibeText: 'giữa không khí se lạnh trong lành của Đà Lạt, bao quanh bởi đồi thông, vườn hoa và tầm nhìn săn mây cực kỳ lãng mạn',
    serviceTpl: { ten: 'Set tiệc BBQ & lẩu gà lá é sân vườn', gia: 550000 },
  },
  {
    code: 'nt',
    tinh_thanh: 'Khánh Hòa',
    taxPrefix: '4203',
    vendorCount: 11,
    districts: [
      { name: 'TP. Nha Trang', streets: ['Trần Phú', 'Phạm Văn Đồng', 'Hùng Vương', 'Nguyễn Thiện Thuật', 'Biệt Thự', 'Lê Thánh Tôn'] },
      { name: 'TP. Cam Ranh', streets: ['Nguyễn Tất Thành Bãi Dài', 'Khu du lịch Bắc Bán Đảo Cam Ranh'] },
    ],
    brandPrefixes: [
      'Vịnh Ngọc Ocean', 'Trần Phú Marina', 'Hòn Chồng Pearl', 'Bãi Dài Crystal', 'Cam Ranh Azure',
      'Hòn Tre Horizon', 'Nha Trang Coral', 'Biển Nhớ Boutique', 'Tháp Bà Sunset', 'An Viên Bay',
      'Đảo Yến Retreat', 'Phạm Văn Đồng Sea', 'Lộc Thọ Central', 'Vĩnh Hải Breeze', 'Golden Bay View',
      'Sóng Biển Luxury', 'Nắng Vàng Coastal', 'Đầm Bấy Tropical', 'Bình Ba Gateway', 'Biệt Thự Phố Tây',
      'Cát Trắng Resort', 'Hải Âu Beachfront', 'Vịnh Xanh Suites', 'Nha Trang Sky', 'Cam Lâm Lagoon',
    ],
    vibeText: 'sát vịnh biển Nha Trang – Bãi Dài Cam Ranh trong xanh, thuận tiện tắm biển, đi tour đảo và thưởng thức hải sản tươi sống',
    serviceTpl: { ten: 'Tour cano 3 đảo Nha Trang kèm ăn trưa', gia: 620000 },
  },
  {
    code: 'pq',
    tinh_thanh: 'Kiên Giang',
    taxPrefix: '1703',
    vendorCount: 11,
    districts: [
      { name: 'TP. Phú Quốc', streets: ['Trần Hưng Đạo Bãi Trường', 'Đường Bào Dương Tơ', 'Ấp Ông Lang', 'Thị Trấn Hoàng Hôn An Thới', 'Bãi Sao', 'Bãi Khem', 'Bãi Dài Gành Dầu', 'Đường 30/4 Dương Đông'] },
    ],
    brandPrefixes: [
      'Đảo Ngọc Pearl', 'Bãi Trường Sunset', 'Bãi Sao Crystal', 'Bãi Khem Emerald', 'Ông Lang Coconut',
      'Hoàng Hôn An Thới', 'Dương Đông Marina', 'Gành Dầu Wild', 'Hòn Thơm Vista', 'Cửa Cạn Lagoon',
      'Rạch Vẹm Starfish', 'Bãi Dài Lagoon', 'Phú Quốc Oceanica', 'Sim Tím Garden', 'Hàm Ninh Breeze',
      'Cầu Hôn Boutique', 'Ngọc Trai Resort', 'San Hô Pool', 'Cây Dừa Eco', 'Biển Đảo Horizon',
      'Nam Đảo Luxury', 'Bắc Đảo Retreat', 'Vịnh Thái Lan View', 'Đồi Sao Mai', 'Trần Hưng Đạo Stay',
    ],
    vibeText: 'tại Đảo Ngọc Phú Quốc với bãi cát trắng mịn, nước biển trong vắt, ngắm hoàng hôn tuyệt đẹp và gần các điểm vui chơi nổi tiếng',
    serviceTpl: { ten: 'Đưa đón sân bay Phú Quốc & tour 4 đảo', gia: 450000 },
  },
];

/**
 * 6 hồ sơ loại hình lưu trú luân phiên để mỗi điểm đến có đủ:
 * RESORT, VILLA, BOUTIQUE, KHACH_SAN, HOMESTAY, KHACH_SAN_MINI.
 */
const PROPERTY_ARCHETYPES = [
  {
    loai_hinh: 'RESORT',
    suffix: 'Resort & Spa',
    hang_sao: 5,
    hourly: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Spa & Massage', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng', 'Hướng biển', 'Đưa đón sân bay'],
    basePrice: 2300000,
    roomTypes: [
      { ten: 'Deluxe Balcony View Đẹp', suc_chua: 2, mult: 1.0, dt: 42, mo_ta: 'Ban công rộng ngắm cảnh, bồn tắm nằm cao cấp, nội thất 5 sao.' },
      { ten: 'Family Grand Suite 4 Khách', suc_chua: 4, mult: 1.65, dt: 78, mo_ta: 'Phòng khách riêng sang trọng cho gia đình 4 người nghỉ dưỡng.' },
    ],
  },
  {
    loai_hinh: 'VILLA',
    suffix: 'Pool Villa',
    hang_sao: 5,
    hourly: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Hồ bơi vô cực', 'Bãi đỗ xe miễn phí', 'Cho phép thú cưng', 'Spa & Massage'],
    basePrice: 3100000,
    roomTypes: [
      { ten: 'Private Pool Villa 2 Phòng Ngủ', suc_chua: 4, mult: 1.0, dt: 115, mo_ta: 'Hồ bơi riêng, sân BBQ, bếp đầy đủ tiện nghi cho gia đình.' },
      { ten: 'Luxury Villa 3 Phòng Ngủ', suc_chua: 6, mult: 1.45, dt: 160, mo_ta: 'Biệt thự nguyên căn riêng tư, cho phép mang theo thú cưng.' },
    ],
  },
  {
    loai_hinh: 'BOUTIQUE',
    suffix: 'Boutique Hotel',
    hang_sao: 4,
    hourly: false,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Nhà hàng buffet sáng', 'Quầy bar tầng thượng', 'Spa & Massage', 'Lễ tân 24/7'],
    basePrice: 1280000,
    roomTypes: [
      { ten: 'Signature Boutique Queen', suc_chua: 2, mult: 1.0, dt: 30, mo_ta: 'Thiết kế tinh tế ấm cúng cho cặp đôi, ban công thoáng sáng.' },
      { ten: 'Romantic Bathtub Suite', suc_chua: 2, mult: 1.4, dt: 44, mo_ta: 'Bồn tắm nằm thư giãn, Smart TV Netflix, không gian lãng mạn.' },
    ],
  },
  {
    loai_hinh: 'KHACH_SAN',
    suffix: 'Grand Hotel',
    hang_sao: 4,
    hourly: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Phòng tập Gym', 'Phòng họp / Hội nghị', 'Nhà hàng buffet sáng', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    basePrice: 1050000,
    roomTypes: [
      { ten: 'Superior Business King', suc_chua: 2, mult: 1.0, dt: 28, mo_ta: 'Cách âm tốt, bàn làm việc chuẩn công tác, hỗ trợ nghỉ theo giờ.' },
      { ten: 'Family Deluxe 2 Giường Đôi', suc_chua: 4, mult: 1.5, dt: 46, mo_ta: 'Rộng rãi cho gia đình 4 người, tiện ích đầy đủ.' },
    ],
  },
  {
    loai_hinh: 'HOMESTAY',
    suffix: 'Cozy Homestay',
    hang_sao: 3,
    hourly: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Bãi đỗ xe miễn phí', 'Cho phép thú cưng', 'Lễ tân 24/7'],
    basePrice: 560000,
    roomTypes: [
      { ten: 'Cine Studio Máy Chiếu & Ban Công', suc_chua: 2, mult: 1.0, dt: 26, mo_ta: 'Trang bị máy chiếu Netflix, bếp mini, ban công cực chill.' },
      { ten: 'Loft Căn Hộ Nhóm Bạn 4 Khách', suc_chua: 4, mult: 1.55, dt: 42, mo_ta: 'Thiết kế gác lửng ấm cúng cho nhóm bạn hoặc gia đình nhỏ.' },
    ],
  },
  {
    loai_hinh: 'KHACH_SAN_MINI',
    suffix: 'Mini Stay',
    hang_sao: 2,
    hourly: true,
    amenities: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    basePrice: 360000,
    roomTypes: [
      { ten: 'Standard Cozy Queen', suc_chua: 2, mult: 1.0, dt: 20, mo_ta: 'Sạch sẽ, máy lạnh Inverter, hỗ trợ đặt theo giờ linh hoạt 2h–6h.' },
      { ten: 'Deluxe Cửa Sổ Thoáng', suc_chua: 2, mult: 1.35, dt: 25, mo_ta: 'Phòng rộng có cửa sổ lớn, Smart TV, nước nóng ổn định.' },
    ],
  },
];

const VENDOR_FIRST_NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const VENDOR_LAST_NAMES = ['Minh Anh', 'Quốc Huy', 'Thảo Linh', 'Đức Thịnh', 'Ngọc Châu', 'Hoàng Phúc', 'Phương Vy', 'Tuấn Anh', 'Bảo Ngọc', 'Gia Khánh', 'Thanh Trúc', 'Trung Kiên'];
const BIZ_SUFFIXES = ['Hospitality Group', 'Stays & Resorts', 'Boutique Holdings', 'Travel Living', 'Hotel Management', 'Retreat Co.'];
const BANKS = ['VCB', 'TCB', 'MB', 'BIDV', 'ACB', 'VPB'];

const REVIEWS_POOL = [
  { so_sao: 5, noi_dung: 'Phòng rất sạch sẽ, đúng mô tả, nhân viên lễ tân thân thiện và hỗ trợ nhận phòng nhanh chóng.' },
  { so_sao: 4, noi_dung: 'Vị trí thuận tiện đi tham quan ăn uống, không gian yên tĩnh thoáng mát, giá cả rất hợp lý.' },
  { so_sao: 5, noi_dung: 'Trải nghiệm nghỉ dưỡng tuyệt vời! Tiện nghi đầy đủ, view đẹp và bữa sáng rất phong phú.' },
  { so_sao: 5, noi_dung: 'Phòng ấm cúng, cách âm tốt, đặt phòng và check-in cực kỳ nhanh gọn. Rất đáng quay lại!' },
  { so_sao: 4, noi_dung: 'Dịch vụ chu đáo, bãi đỗ xe rộng, phù hợp cho cả chuyến công tác lẫn du lịch cùng gia đình.' },
];

async function ensureLocation(tinh_thanh, quan_huyen) {
  const existing = await prisma.dia_diem.findFirst({ where: { tinh_thanh, quan_huyen } });
  if (existing) return existing;
  const baseSlug = toSlug(`${tinh_thanh} ${quan_huyen}`);
  let slug = baseSlug;
  let c = 1;
  while (await prisma.dia_diem.findUnique({ where: { slug } })) {
    c += 1;
    slug = `${baseSlug}-${c}`;
  }
  return prisma.dia_diem.create({ data: { tinh_thanh, quan_huyen, slug } });
}

async function seed30PerCity() {
  console.log('=== BẮT ĐẦU MỞ RỘNG TỐI THIỂU 30 KHÁCH SẠN / ĐỊA ĐIỂM ===');

  const vendorRole = await prisma.vai_tro.findUnique({ where: { ten_vaitro: 'VENDOR' } });
  const customerRole = await prisma.vai_tro.findUnique({ where: { ten_vaitro: 'USER' } });
  if (!vendorRole) throw new Error('Không tìm thấy vai trò VENDOR.');

  const passwordHash = await bcrypt.hash('Vendor@123', 10);
  const allAmenities = await prisma.tien_ich.findMany();
  const amenityByName = new Map(allAmenities.map((a) => [a.ten_tienich, a.id_tienich]));

  const customers = customerRole
    ? await prisma.nguoi_dung.findMany({
        where: { id_vaitro: customerRole.id_vaitro, trang_thai_tk: 'HOAT_DONG' },
        take: 15,
        orderBy: { id_nguoidung: 'asc' },
      })
    : [];

  let totalCreatedVendors = 0;
  let totalCreatedHotels = 0;
  let totalCreatedRoomTypes = 0;
  let totalCreatedRooms = 0;
  let totalCreatedReviews = 0;

  for (let cityIdx = 0; cityIdx < CITY_SPECS.length; cityIdx += 1) {
    const spec = CITY_SPECS[cityIdx];

    // Đếm số KS hiện có của tỉnh/thành này
    const currentCount = await prisma.khach_san.count({
      where: { dia_diem: { tinh_thanh: spec.tinh_thanh } },
    });

    const needed = Math.max(0, TARGET_PER_CITY - currentCount);
    if (needed === 0) {
      console.log(`[${spec.tinh_thanh}] Đã đủ ${currentCount}/${TARGET_PER_CITY} khách sạn — bỏ qua.`);
      continue;
    }

    // 1. Tạo / lấy nhóm NCC riêng cho tỉnh này
    const cityVendorProfiles = [];
    for (let vIdx = 1; vIdx <= spec.vendorCount; vIdx += 1) {
      const email = `vendor.${spec.code}.p${vIdx}@smarthotel.vn`;
      let user = await prisma.nguoi_dung.findUnique({
        where: { email },
        include: { ho_so_ncc: true },
      });

      if (!user) {
        const firstName = VENDOR_FIRST_NAMES[(cityIdx * 5 + vIdx) % VENDOR_FIRST_NAMES.length];
        const lastName = VENDOR_LAST_NAMES[(cityIdx * 3 + vIdx) % VENDOR_LAST_NAMES.length];
        const bizSuffix = BIZ_SUFFIXES[(cityIdx + vIdx) % BIZ_SUFFIXES.length];
        const bank = BANKS[(cityIdx + vIdx) % BANKS.length];
        const taxCode = `${spec.taxPrefix}${String(200000 + cityIdx * 100 + vIdx)}`;
        const bizName = `${spec.brandPrefixes[vIdx % spec.brandPrefixes.length]} ${bizSuffix}`;

        user = await prisma.nguoi_dung.create({
          data: {
            ho_ten: `${firstName} ${lastName}`,
            email,
            mat_khau: passwordHash,
            id_vaitro: vendorRole.id_vaitro,
            trang_thai_tk: 'HOAT_DONG',
            ho_so_ncc: {
              create: {
                ten_doanh_nghiep: bizName,
                ma_so_thue: taxCode,
                so_tai_khoan: `${bank} - 1900${String(cityIdx + 1).padStart(2, '0')}${String(vIdx).padStart(6, '0')}`,
                ty_le_chiet_khau: 10 + (vIdx % 3),
                trang_thai_duyet: 'DA_DUYET',
              },
            },
          },
          include: { ho_so_ncc: true },
        });
        totalCreatedVendors += 1;
      }
      if (user?.ho_so_ncc) cityVendorProfiles.push(user.ho_so_ncc);
    }

    // 2. Tạo thêm đúng `needed` khách sạn phân bổ đều cho các NCC của tỉnh này
    let addedForCity = 0;
    for (let i = 0; i < needed; i += 1) {
      const arch = PROPERTY_ARCHETYPES[i % PROPERTY_ARCHETYPES.length];
      const distObj = spec.districts[i % spec.districts.length];
      const street = distObj.streets[i % distObj.streets.length];
      const prefix = spec.brandPrefixes[i % spec.brandPrefixes.length];
      const vendorProfile = cityVendorProfiles[i % cityVendorProfiles.length];

      let hotelName = `${prefix} ${arch.suffix}`;
      const dup = await prisma.khach_san.findFirst({ where: { ten_khachsan: hotelName } });
      if (dup) {
        hotelName = `${prefix} ${distObj.name.replace(/^(Quận|TP\.)\s*/i, '')} ${arch.suffix}`;
      }
      const dup2 = await prisma.khach_san.findFirst({ where: { ten_khachsan: hotelName } });
      if (dup2) {
        hotelName = `${hotelName} #${currentCount + i + 1}`;
      }

      const loc = await ensureLocation(spec.tinh_thanh, distObj.name);
      const streetNum = 12 + ((i * 17 + cityIdx * 11) % 280);
      const address = `${streetNum} ${street}, ${distObj.name}, ${spec.tinh_thanh}`;

      const description = `${hotelName} (${arch.hang_sao} sao) tọa lạc trên tuyến đường ${street}, ${spec.vibeText}. Không gian được thiết kế hiện đại, phòng sạch đẹp${
        arch.hourly ? ', hỗ trợ linh hoạt đặt theo giờ (2h–6h) và qua đêm' : ', lý tưởng cho kỳ nghỉ dưỡng trọn vẹn nhiều ngày'
      }.`;

      const amenityIds = arch.amenities
        .map((n) => amenityByName.get(n))
        .filter(Boolean);

      // Tạo giá dao động tự nhiên ±15% theo từng khách sạn
      const priceFactor = 0.9 + ((i % 5) * 0.06);
      const baseNight = Math.round((arch.basePrice * priceFactor) / 10000) * 10000;

      const hotel = await prisma.khach_san.create({
        data: {
          id_ncc: vendorProfile.id_ncc,
          id_diadiem: loc.id_diadiem,
          ten_khachsan: hotelName,
          dia_chi: address,
          mo_ta: description,
          hang_sao: arch.hang_sao,
          loai_hinh: arch.loai_hinh,
          cho_phep_dat_theo_gio: arch.hourly,
          trang_thai_duyet: 'DA_DUYET',
          khach_san_tien_ich: {
            create: amenityIds.map((id_tienich) => ({ id_tienich })),
          },
          dich_vu: {
            create: [
              {
                ten_dichvu: spec.serviceTpl.ten,
                gia_dichvu: spec.serviceTpl.gia,
                don_vi_tinh: 'Lượt',
              },
            ],
          },
        },
      });
      totalCreatedHotels += 1;
      addedForCity += 1;

      // 2 loại phòng + 2 phòng vật lý mỗi loại (4 phòng / KS)
      for (let rtIdx = 0; rtIdx < arch.roomTypes.length; rtIdx += 1) {
        const rt = arch.roomTypes[rtIdx];
        const floor = rtIdx + 1;
        const nightPrice = Math.round((baseNight * rt.mult) / 10000) * 10000;
        const hourPrice = arch.hourly
          ? Math.max(60000, Math.round((nightPrice * 0.23) / 5000) * 5000)
          : null;
        const roomNums = [`${floor}01`, `${floor}02`];

        await prisma.loai_phong.create({
          data: {
            id_khachsan: hotel.id_khachsan,
            ten_loaiphong: rt.ten,
            suc_chua: rt.suc_chua,
            gia_moi_dem: nightPrice,
            gia_theo_gio: hourPrice,
            dien_tich: rt.dt,
            mo_ta_lp: rt.mo_ta,
            phong: {
              create: roomNums.map((so_phong) => ({
                so_phong,
                tang: floor,
                trang_thai_phong: 'TRONG',
              })),
            },
          },
        });
        totalCreatedRoomTypes += 1;
        totalCreatedRooms += roomNums.length;
      }

      // 2 đánh giá mẫu mỗi KS
      if (customers.length > 0) {
        const revCount = Math.min(2, customers.length);
        for (let rIdx = 0; rIdx < revCount; rIdx += 1) {
          const cust = customers[(cityIdx * 7 + i + rIdx) % customers.length];
          const rev = REVIEWS_POOL[(i + rIdx) % REVIEWS_POOL.length];
          await prisma.danh_gia.create({
            data: {
              id_khachsan: hotel.id_khachsan,
              id_nguoidung: cust.id_nguoidung,
              so_sao: rev.so_sao,
              noi_dung: rev.noi_dung,
              trang_thai_duyet: 'HIEN_THI',
            },
          });
          totalCreatedReviews += 1;
        }
      }

      // Sinh & lưu Local Semantic Vector 256 chiều
      const fullHotel = await prisma.khach_san.findUnique({
        where: { id_khachsan: hotel.id_khachsan },
        include: {
          dia_diem: true,
          loai_phong: true,
          khach_san_tien_ich: { include: { tien_ich: true } },
        },
      });
      const vec = buildLocalSemanticVector(buildHotelSemanticText(fullHotel));
      await prisma.khach_san.update({
        where: { id_khachsan: hotel.id_khachsan },
        data: { embedding: vec },
      });
    }

    console.log(`[${spec.tinh_thanh}] Đã thêm +${addedForCity} KS (tổng: ${currentCount + addedForCity} KS, +${spec.vendorCount} NCC cấu hình).`);
  }

  // Thống kê cuối theo từng tỉnh/thành
  const grouped = await prisma.khach_san.findMany({
    select: { dia_diem: { select: { tinh_thanh: true } } },
  });
  const countByCity = grouped.reduce((acc, row) => {
    const c = row.dia_diem.tinh_thanh;
    acc[c] = (acc[c] || 0) + 1;
    return acc;
  }, {});

  const totalVendors = await prisma.ho_so_ncc.count();
  const totalHotels = await prisma.khach_san.count();
  const totalRoomTypes = await prisma.loai_phong.count();
  const totalRooms = await prisma.phong.count();

  console.log('=== HOÀN TẤT SEED 30+ KS / ĐỊA ĐIỂM ===');
  console.log(`Tạo mới: +${totalCreatedVendors} NCC | +${totalCreatedHotels} KS | +${totalCreatedRoomTypes} loại phòng | +${totalCreatedRooms} phòng | +${totalCreatedReviews} đánh giá`);
  console.log(`Tổng DB: ${totalHotels} KS | ${totalVendors} NCC | ${totalRoomTypes} loại phòng | ${totalRooms} phòng`);
  console.log('Phân bổ theo tỉnh/thành:', countByCity);
}

seed30PerCity()
  .catch((err) => {
    console.error('[Seed 30/City Error]', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

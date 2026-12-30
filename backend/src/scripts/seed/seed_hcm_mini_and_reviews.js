const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { prisma } = require('../../shared/config/prisma');
const { toSlug } = require('../../shared/utils/helpers');

const EXTRA_HCM_DISTRICTS = [
  'Quận Gò Vấp',
  'Quận 5',
  'Quận 8',
  'Quận 4',
  'Quận Tân Phú',
  'Quận 6',
  'Quận 11',
  'Quận Bình Tân',
  'Quận 1',
  'Quận Bình Thạnh',
];

const MINI_HOTELS_HCM = [
  {
    vendorEmail: 'vendor.mini@smarthotel.vn',
    district: 'Quận Gò Vấp',
    ten_khachsan: 'Tân Hoàng Yến Hotel Gò Vấp',
    dia_chi: '342 Phan Văn Trị, Phường 11, Quận Gò Vấp, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn nhỏ sạch sẽ, yên tĩnh ngay trục Phan Văn Trị Gò Vấp. Phòng mới nâng cấp có Smart TV, máy lạnh Inverter, hỗ trợ đặt nhanh theo giờ (2h/3h/4h) và qua đêm giá siêu mềm.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Phòng Tiêu Chuẩn Không Cửa Sổ',
        suc_chua: 2,
        gia_moi_dem: 260000,
        gia_theo_gio: 60000,
        dien_tich: 18,
        mo_ta_lp: 'Phòng gọn gàng, sạch thơm, máy lạnh mát sâu, phù hợp nghỉ ngắn 2-3 giờ.',
        rooms: ['101', '102', '103', '104'],
      },
      {
        ten_loaiphong: 'Phòng VIP Có Cửa Sổ & Ghế Tình Yêu',
        suc_chua: 2,
        gia_moi_dem: 360000,
        gia_theo_gio: 85000,
        dien_tich: 24,
        mo_ta_lp: 'Phòng rộng có cửa sổ thoáng, ánh sáng ấm áp, riêng tư cho cặp đôi.',
        rooms: ['201', '202', '203'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.mini@smarthotel.vn',
    district: 'Quận 5',
    ten_khachsan: 'An Đông Cozy Hotel Quận 5',
    dia_chi: '88 An Dương Vương, Phường 9, Quận 5, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn mini gần chợ An Đông và khu phố ẩm thực Quận 5, thuận tiện đi lại trung tâm. Phòng thoáng sạch, bãi xe rộng, hỗ trợ thuê theo giờ linh hoạt 24/24.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Standard Mini Queen',
        suc_chua: 2,
        gia_moi_dem: 290000,
        gia_theo_gio: 70000,
        dien_tich: 20,
        mo_ta_lp: 'Giường Queen êm ái, nước nóng lạnh ổn định, check-in nhanh.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'Deluxe Balcony Quận 5',
        suc_chua: 2,
        gia_moi_dem: 410000,
        gia_theo_gio: 95000,
        dien_tich: 26,
        mo_ta_lp: 'Có ban công thoáng mát nhìn ra phố, Smart TV Netflix.',
        rooms: ['201', '202', '203'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.mini@smarthotel.vn',
    district: 'Quận 8',
    ten_khachsan: 'Sweet Home Hotel Trung Sơn',
    dia_chi: '124 Đường số 7, Khu dân cư Trung Sơn, Quận 8, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn nhỏ phong cách trẻ trung tại khu Trung Sơn yên tĩnh, cách Quận 1 chỉ 10 phút qua cầu Nguyễn Văn Cừ. Giá cực tốt cho nghỉ trưa theo giờ và qua đêm.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Sweet Standard Room',
        suc_chua: 2,
        gia_moi_dem: 250000,
        gia_theo_gio: 60000,
        dien_tich: 19,
        mo_ta_lp: 'Phòng sạch sẽ, thơm tho, đầy đủ tiện nghi cơ bản cho kỳ nghỉ ngắn.',
        rooms: ['101', '102', '103', '104'],
      },
      {
        ten_loaiphong: 'Sweet VIP Bathtub',
        suc_chua: 2,
        gia_moi_dem: 390000,
        gia_theo_gio: 90000,
        dien_tich: 28,
        mo_ta_lp: 'Trang bị bồn tắm nằm thư giãn, đèn LED dịu nhẹ, cực kỳ riêng tư.',
        rooms: ['301', '302'],
      },
    ],
  },
  {
    vendorEmail: 'royal@mailinator.com',
    district: 'Quận 4',
    ten_khachsan: 'River Breeze Hotel Bến Vân Đồn',
    dia_chi: '156 Bến Vân Đồn, Phường 6, Quận 4, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn mini view rạch Bến Nghé nhìn thẳng sang trung tâm Quận 1, đi bộ 5 phút tới phố ẩm thực Vĩnh Khánh. Hỗ trợ nhận phòng theo giờ và qua đêm.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Cozy River Mini',
        suc_chua: 2,
        gia_moi_dem: 350000,
        gia_theo_gio: 80000,
        dien_tich: 22,
        mo_ta_lp: 'Phòng decor hiện đại, gần trung tâm Quận 1, cực tiện đi chơi tối.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'City View Balcony Mini',
        suc_chua: 2,
        gia_moi_dem: 470000,
        gia_theo_gio: 110000,
        dien_tich: 28,
        mo_ta_lp: 'Ban công ngắm Bitexco về đêm, phòng cách âm tốt.',
        rooms: ['201', '202'],
      },
    ],
  },
  {
    vendorEmail: 'royal@mailinator.com',
    district: 'Quận Tân Phú',
    ten_khachsan: 'Sunny Nest Hotel Tân Phú',
    dia_chi: '412 Lũy Bán Bích, Phường Hòa Thạnh, Quận Tân Phú, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn nhỏ hiện đại gần Aeon Mall Tân Phú, phòng ốc sáng sủa, nhân viên thân thiện, bãi xe máy và ô tô an toàn. Nhận đặt phòng theo giờ từ 60k/giờ.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Sunny Standard',
        suc_chua: 2,
        gia_moi_dem: 240000,
        gia_theo_gio: 60000,
        dien_tich: 18,
        mo_ta_lp: 'Phòng tiêu chuẩn sạch đẹp, giá bình dân nhất khu Tân Phú.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'Sunny Cine Projector',
        suc_chua: 2,
        gia_moi_dem: 350000,
        gia_theo_gio: 85000,
        dien_tich: 24,
        mo_ta_lp: 'Trang bị máy chiếu màn hình lớn xem phim cực đã.',
        rooms: ['201', '202'],
      },
    ],
  },
  {
    vendorEmail: 'royal@mailinator.com',
    district: 'Quận 11',
    ten_khachsan: 'Lạc Long Quân Stay Hotel',
    dia_chi: '215 Lạc Long Quân, Phường 3, Quận 11, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn mini gần công viên Đầm Sen, phòng mới tinh, ga nệm thay mới mỗi lượt khách, giá cả minh bạch cả theo giờ lẫn qua đêm.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Standard Mini Room',
        suc_chua: 2,
        gia_moi_dem: 270000,
        gia_theo_gio: 65000,
        dien_tich: 20,
        mo_ta_lp: 'Phòng thoáng, điều hòa mát, Wi-Fi mạnh ổn định.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'Family Mini (2 Giường Đôi)',
        suc_chua: 4,
        gia_moi_dem: 450000,
        gia_theo_gio: 105000,
        dien_tich: 32,
        mo_ta_lp: 'Rộng rãi cho nhóm bạn hoặc gia đình đi chơi Đầm Sen.',
        rooms: ['201', '202'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.dalat@smarthotel.vn',
    district: 'Quận 6',
    ten_khachsan: 'Hậu Giang Moonlight Hotel',
    dia_chi: '520 Hậu Giang, Phường 12, Quận 6, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn nhỏ tông màu gỗ ấm cúng tại Quận 6, thích hợp nghỉ trưa văn phòng hoặc cặp đôi tìm không gian riêng tư giá hợp lý.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Moonlight Cozy',
        suc_chua: 2,
        gia_moi_dem: 260000,
        gia_theo_gio: 65000,
        dien_tich: 19,
        mo_ta_lp: 'Nội thất gỗ tối giản, ánh đèn dịu mắt, yên tĩnh.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'Moonlight Deluxe Window',
        suc_chua: 2,
        gia_moi_dem: 370000,
        gia_theo_gio: 90000,
        dien_tich: 25,
        mo_ta_lp: 'Phòng có cửa sổ lớn đón sáng, Smart TV Youtube & Netflix.',
        rooms: ['201', '202'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.dalat@smarthotel.vn',
    district: 'Quận Bình Tân',
    ten_khachsan: 'Tên Lửa Peace Hotel Bình Tân',
    dia_chi: '96 Đường số 7, Khu Tên Lửa, Quận Bình Tân, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn mini khang trang ngay khu Tên Lửa gần Aeon Mall Bình Tân. Đường rộng dễ đậu xe hơi, phòng mới xây cực sạch, đặt theo giờ siêu nhanh.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Peace Standard Room',
        suc_chua: 2,
        gia_moi_dem: 280000,
        gia_theo_gio: 70000,
        dien_tich: 21,
        mo_ta_lp: 'Phòng mới 100%, thang máy êm, lễ tân niềm nở 24/7.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'Peace VIP Jacuzzi',
        suc_chua: 2,
        gia_moi_dem: 430000,
        gia_theo_gio: 100000,
        dien_tich: 30,
        mo_ta_lp: 'Phòng rộng có bồn tắm lớn và bàn trà nhỏ.',
        rooms: ['301', '302'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.danang@smarthotel.vn',
    district: 'Quận 1',
    ten_khachsan: 'Bến Thành Hideaway Hotel',
    dia_chi: '28/6 Thủ Khoa Huân, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn nhỏ nằm trong hẻm yên tĩnh cách chợ Bến Thành 2 phút đi bộ. Decor phong cách Nhật Bản tối giản, cực kỳ tiện cho khách đi công tác hoặc nghỉ trưa Quận 1.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 3,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Đưa đón sân bay'],
    roomTypes: [
      {
        ten_loaiphong: 'Minimalist Mini Q1',
        suc_chua: 2,
        gia_moi_dem: 390000,
        gia_theo_gio: 90000,
        dien_tich: 20,
        mo_ta_lp: 'Tông trắng gỗ tinh tế, nệm êm, ngay sát trung tâm Quận 1.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'Hideaway Window Suite',
        suc_chua: 2,
        gia_moi_dem: 510000,
        gia_theo_gio: 115000,
        dien_tich: 27,
        mo_ta_lp: 'Cửa sổ lớn, máy pha trà/cà phê, Smart TV 50 inch.',
        rooms: ['201', '202'],
      },
    ],
  },
  {
    vendorEmail: 'vendor.danang@smarthotel.vn',
    district: 'Quận Bình Thạnh',
    ten_khachsan: 'Phan Xích Long Chill Hotel',
    dia_chi: '118 Phan Xích Long, Phường 2, Quận Bình Thạnh, TP. Hồ Chí Minh',
    mo_ta:
      'Khách sạn nhỏ cực chill gần khu ăn uống Phan Xích Long, phong cách hiện đại có gương toàn thân và loa Bluetooth. Hỗ trợ thuê theo giờ 2h/3h/4h và qua đêm.',
    loai_hinh: 'KHACH_SAN_MINI',
    hang_sao: 2,
    cho_phep_dat_theo_gio: true,
    amenityNames: ['Wi-Fi tốc độ cao miễn phí', 'Lễ tân 24/7', 'Bãi đỗ xe miễn phí'],
    roomTypes: [
      {
        ten_loaiphong: 'Chill Standard Mini',
        suc_chua: 2,
        gia_moi_dem: 310000,
        gia_theo_gio: 75000,
        dien_tich: 20,
        mo_ta_lp: 'Phòng gọn đẹp, nhiều góc chụp ảnh đẹp, sạch sẽ tuyệt đối.',
        rooms: ['101', '102', '103'],
      },
      {
        ten_loaiphong: 'Chill Projector VIP',
        suc_chua: 2,
        gia_moi_dem: 440000,
        gia_theo_gio: 100000,
        dien_tich: 27,
        mo_ta_lp: 'Có máy chiếu HD, ghế sofa lười và ban công nhỏ.',
        rooms: ['201', '202'],
      },
    ],
  },
];

const SAMPLE_REVIEWERS = [
  { ho_ten: 'Nguyễn Thiên Đức', email: 'thienduc.review@staywithus.vn' },
  { ho_ten: 'Trần Minh Nhi', email: 'minhnhi.review@staywithus.vn' },
  { ho_ten: 'Lê Hoàng Phúc', email: 'hoangphuc.review@staywithus.vn' },
  { ho_ten: 'Phạm Bảo Trân', email: 'baotran.review@staywithus.vn' },
  { ho_ten: 'Võ Quốc Huy', email: 'quochuy.review@staywithus.vn' },
  { ho_ten: 'Đặng Thanh Thảo', email: 'thanhthao.review@staywithus.vn' },
  { ho_ten: 'Huỳnh Đức Anh', email: 'ducanh.review@staywithus.vn' },
  { ho_ten: 'Bùi Kim Ngân', email: 'kimngan.review@staywithus.vn' },
];

const SAMPLE_REVIEW_TEXTS = [
  { so_sao: 5, noi_dung: 'Phòng sạch sẽ, thơm tho, ga giường trắng tinh. Lễ tân hỗ trợ check-in theo giờ siêu nhanh.', phan_hoi_ncc: 'Cảm ơn bạn đã tin tưởng và đánh giá 5 sao! Rất mong sớm được đón tiếp bạn quay lại.' },
  { so_sao: 5, noi_dung: 'Giá cả rất phù hợp, máy lạnh mát sâu, Wi-Fi mạnh. Sẽ quay lại đặt tiếp vào cuối tuần.' },
  { so_sao: 5, noi_dung: 'Không gian riêng tư, yên tĩnh đúng như mô tả. Đặt phòng qua StayWithUs xác nhận tức thì rất tiện.' },
  { so_sao: 4, noi_dung: 'Phòng đẹp và sạch, vị trí ngay trung tâm dễ tìm. Tuy nhiên giờ cao điểm bãi xe hơi đông một chút.', phan_hoi_ncc: 'Cảm ơn góp ý chân thành của bạn! Khách sạn đã bố trí thêm nhân viên hỗ trợ sắp xếp xe giờ cao điểm.' },
  { so_sao: 5, noi_dung: 'Nhân viên cực kỳ thân thiện, phòng giống ảnh 100%, nước nóng mạnh và có sẵn Smart TV Netflix.' },
  { so_sao: 5, noi_dung: 'Mình đặt nghỉ trưa 2 tiếng rất ưng ý, phòng thơm mùi tinh dầu sả chanh dễ chịu lắm.' },
  { so_sao: 4, noi_dung: 'Chất lượng vượt mong đợi so với tầm giá mini hotel. Cách âm ổn, ngủ rất ngon giấc.' },
  { so_sao: 5, noi_dung: 'Vị trí thuận tiện ăn uống xung quanh, check-in kín đáo không phải chờ đợi lâu.' },
  { so_sao: 5, noi_dung: 'Máy chiếu nét, loa nghe ấm, cặp đôi đi hẹn hò cuối tuần quá hợp lý luôn!' },
  { so_sao: 4, noi_dung: 'Phòng thoáng, sạch sẽ, nhân viên nhiệt tình. Điểm trừ nhỏ là thang máy hơi nhỏ lúc đông khách.' },
  { so_sao: 5, noi_dung: 'Đã ở đây 3 lần rồi, lần nào phòng cũng chỉn chu, khăn tắm mềm và sạch.' },
  { so_sao: 3, noi_dung: 'Phòng ổn trong tầm giá tiết kiệm, vị trí đẹp nhưng đường vào buổi tối hơi đông xe.' },
];

const seedMoreHcmAndReviews = async () => {
  // 1. Đảm bảo đủ các quận TP.HCM
  const districtMap = new Map();
  for (const quan of EXTRA_HCM_DISTRICTS) {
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
      console.log(`[DiaDiem] Đã thêm quận mới: TP. Hồ Chí Minh - ${quan}`);
    }
    districtMap.set(quan, loc.id_diadiem);
  }

  // 2. Lấy NCC & tiện ích
  const vendors = await prisma.ho_so_ncc.findMany({
    where: { trang_thai_duyet: 'DA_DUYET' },
    include: { nguoi_dung: { select: { email: true } } },
  });
  const vendorByEmail = new Map(
    vendors.map((v) => [String(v.nguoi_dung?.email || '').toLowerCase(), v])
  );
  const fallbackVendor = vendors[0];

  const amenities = await prisma.tien_ich.findMany();
  const amenityByName = new Map(
    amenities.map((a) => [String(a.ten_tienich || '').trim().toLowerCase(), a.id_tienich])
  );

  // 3. Seed 10 khách sạn nhỏ TP.HCM (idempotent)
  let addedHotels = 0;
  for (const item of MINI_HOTELS_HCM) {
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
      addedHotels += 1;
    }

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
      }

      for (const roomNo of rtDef.rooms) {
        const exists = await prisma.phong.findFirst({
          where: { id_loaiphong: rt.id_loaiphong, so_phong: roomNo },
        });
        if (!exists) {
          await prisma.phong.create({
            data: {
              id_loaiphong: rt.id_loaiphong,
              so_phong: roomNo,
              tang: Math.max(1, parseInt(roomNo.slice(0, 1), 10) || 1),
              trang_thai_phong: 'TRONG',
              ghi_chu: `${rtDef.ten_loaiphong} - ${item.district}`,
            },
          });
        }
      }
    }
  }

  // 4. Tạo 8 tài khoản khách hàng mẫu để bình luận đa dạng tên
  const userRole = await prisma.vai_tro.findFirst({
    where: { ten_vaitro: { equals: 'USER', mode: 'insensitive' } },
  });
  const passwordHash = await bcrypt.hash('User@123', 10);
  const reviewerUsers = [];

  for (const r of SAMPLE_REVIEWERS) {
    let u = await prisma.nguoi_dung.findUnique({ where: { email: r.email } });
    if (!u && userRole) {
      u = await prisma.nguoi_dung.create({
        data: {
          id_vaitro: userRole.id_vaitro,
          ho_ten: r.ho_ten,
          email: r.email,
          mat_khau: passwordHash,
          sdt: null,
          trang_thai_tk: 'HOAT_DONG',
        },
      });
    }
    if (u) reviewerUsers.push(u);
  }

  // 5. Thêm ~36 bình luận mẫu trải đều trên các khách sạn TP.HCM (idempotent)
  const hcmHotels = await prisma.khach_san.findMany({
    where: { dia_diem: { tinh_thanh: { equals: 'TP. Hồ Chí Minh', mode: 'insensitive' } } },
    orderBy: { id_khachsan: 'asc' },
  });

  let addedReviews = 0;
  let cursor = 0;

  for (let hIdx = 0; hIdx < hcmHotels.length; hIdx += 1) {
    const hotel = hcmHotels[hIdx];
    // Các khách sạn nổi bật/mini cho 2-4 bình luận (tổng ~36+ bình luận mới)
    const targetCount = hIdx < 6 ? 4 : hIdx < 14 ? 2 : 1;

    for (let k = 0; k < targetCount; k += 1) {
      const reviewer = reviewerUsers[(hIdx + k) % reviewerUsers.length];
      const tpl = SAMPLE_REVIEW_TEXTS[cursor % SAMPLE_REVIEW_TEXTS.length];
      cursor += 1;

      const exists = await prisma.danh_gia.findFirst({
        where: {
          id_khachsan: hotel.id_khachsan,
          id_nguoidung: reviewer.id_nguoidung,
        },
      });

      if (!exists) {
        await prisma.danh_gia.create({
          data: {
            id_khachsan: hotel.id_khachsan,
            id_nguoidung: reviewer.id_nguoidung,
            so_sao: tpl.so_sao,
            noi_dung: tpl.noi_dung,
            phan_hoi_ncc: tpl.phan_hoi_ncc || null,
            trang_thai_duyet: 'HIEN_THI',
          },
        });
        addedReviews += 1;
      }
    }
  }

  const totalHcmHotels = await prisma.khach_san.count({
    where: { dia_diem: { tinh_thanh: { equals: 'TP. Hồ Chí Minh', mode: 'insensitive' } } },
  });
  const totalReviews = await prisma.danh_gia.count();

  console.log(
    `\n[Seed HCM More] Đã thêm mới ${addedHotels} khách sạn nhỏ TP.HCM và ${addedReviews} bình luận mẫu!`
  );
  console.log(
    `[Seed HCM More] Tổng khách sạn tại TP.HCM: ${totalHcmHotels} | Tổng bình luận toàn hệ thống: ${totalReviews}.`
  );
};

seedMoreHcmAndReviews()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed HCM More] Lỗi:', err);
    await prisma.$disconnect();
    process.exit(1);
  });

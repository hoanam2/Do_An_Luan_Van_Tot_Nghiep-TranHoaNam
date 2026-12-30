/**
 * Script bổ sung dữ liệu ưu đãi mẫu (idempotent - chạy nhiều lần không trùng lặp):
 * 1. Voucher toàn sàn của Website StayWithUs (id_khachsan = null) — khớp 100% với DAILY_DEALS & sự kiện.
 * 2. Sự kiện & Đặc quyền của Website (bảng su_kien_dac_quyen).
 * 3. Voucher riêng của các Nhà cung cấp & Khách sạn thuộc quyền quản lý (id_khachsan != null),
 *    phủ đều toàn bộ nhà cung cấp đã duyệt trên 6 tỉnh thành du lịch.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const { prisma } = require('../../shared/config/prisma');

const PLATFORM_VOUCHERS = [
  { ma_voucher: 'WELCOME10', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 10 },
  { ma_voucher: 'GIAM200K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 200000 },
  { ma_voucher: 'STAY15', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 15 },
  { ma_voucher: 'LUXURY20', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 20 },
  { ma_voucher: 'STAY20', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 20 },
  { ma_voucher: 'TANG50K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 50000 },
  { ma_voucher: 'HOURLY30K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 30000 },
  { ma_voucher: 'WEEKEND15', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 15 },
  { ma_voucher: 'SAIGON100K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 100000 },
  { ma_voucher: 'VIP300K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 300000 },
  { ma_voucher: 'DANANG150K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 150000 },
  { ma_voucher: 'DALAT120K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 120000 },
  { ma_voucher: 'PHUQUOC250K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 250000 },
  { ma_voucher: 'HANOI100K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 100000 },
  { ma_voucher: 'NHATRANG150K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 150000 },
  { ma_voucher: 'FLASH50K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 50000 },
  { ma_voucher: 'FAMILY250K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 250000 },
  { ma_voucher: 'COUPLE12', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 12 },
];

const WEBSITE_EVENTS = [
  {
    tieu_de: 'Lễ Hội Săn Mây Đà Lạt – Giảm Ngay 120K',
    mo_ta: 'Ưu đãi dành riêng cho các tín đồ du lịch thành phố ngàn hoa đặt phòng homestay, villa và boutique hotel trên StayWithUs.',
    doi_tuong: 'KHÁCH DU LỊCH ĐÀ LẠT',
    dac_quyen: 'Giảm 120.000đ + Miễn phí check-in sớm tùy tình trạng phòng',
    ma_voucher_kem: 'DALAT120K',
  },
  {
    tieu_de: 'Tuần Lễ Đặt Phòng Theo Giờ Linh Hoạt',
    mo_ta: 'Nghỉ ngơi thư giãn ngắn hạn trong khung 09:00 – 22:00 với mức giá tiết kiệm tối đa tại hàng trăm khách sạn trung tâm.',
    doi_tuong: 'ĐẶT PHÒNG THEO GIỜ',
    dac_quyen: 'Giảm trực tiếp 30.000đ – 50.000đ cho đơn từ 2 giờ trở lên',
    ma_voucher_kem: 'HOURLY30K',
  },
  {
    tieu_de: 'Siêu Hội Biển Đảo Đà Nẵng – Nha Trang – Phú Quốc',
    mo_ta: 'Trải nghiệm resort 4–5 sao sát biển có hồ bơi vô cực và buffet sáng với mức ưu đãi lớn nhất mùa lễ hội.',
    doi_tuong: 'NGHỈ DƯỠNG BIỂN',
    dac_quyen: 'Giảm đến 250.000đ + Nâng hạng phòng hướng biển (tùy đối tác)',
    ma_voucher_kem: 'PHUQUOC250K',
  },
  {
    tieu_de: 'Đặc Quyền Doanh Nhân & Công Tác Trung Tâm',
    mo_ta: 'Dành cho khách hàng đặt phòng công tác tại Quận 1 TP.HCM và Hoàn Kiếm Hà Nội với đầy đủ xuất hóa đơn VAT điện tử.',
    doi_tuong: 'DOANH NHÂN & CÔNG TÁC',
    dac_quyen: 'Giảm ngay 100.000đ + Hỗ trợ xuất hóa đơn VAT tự động 1-1',
    ma_voucher_kem: 'SAIGON100K',
  },
  {
    tieu_de: 'Combo Gia Đình Hạnh Phúc – Ưu Đãi 250K',
    mo_ta: 'Áp dụng khi đặt từ 2 phòng hoặc chọn hạng phòng Gia đình / Villa nguyên căn cuối tuần trên toàn hệ thống.',
    doi_tuong: 'GIA ĐÌNH & NHÓM BẠN',
    dac_quyen: 'Giảm thẳng 250.000đ + Tặng nước uống chào mừng tại quầy',
    ma_voucher_kem: 'FAMILY250K',
  },
  {
    tieu_de: 'Mùa Yêu Thương – Deal Cặp Đôi Giảm 12%',
    mo_ta: 'Không gian riêng tư, lãng mạn tại các khách sạn Boutique & Villa dành cho kỳ nghỉ của hai người.',
    doi_tuong: 'CẶP ĐÔI LÃNG MẠN',
    dac_quyen: 'Giảm 12% tổng đơn + Ưu tiên phòng tầng cao view đẹp',
    ma_voucher_kem: 'COUPLE12',
  },
];

// Mẫu cấu hình ưu đãi riêng theo loại hình khách sạn để mỗi NCC/KS có deal hợp lý
const VENDOR_DEAL_TEMPLATES = {
  RESORT: [
    { suffix: 'RESORT15', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 15 },
    { suffix: 'VIP250K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 250000 },
  ],
  VILLA: [
    { suffix: 'VILLA12', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 12 },
    { suffix: 'VILLA200K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 200000 },
  ],
  BOUTIQUE: [
    { suffix: 'BTQ10', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 10 },
    { suffix: 'CHILL100K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 100000 },
  ],
  KHACH_SAN: [
    { suffix: 'STAY10', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 10 },
    { suffix: 'DEAL120K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 120000 },
  ],
  HOMESTAY: [
    { suffix: 'HOME80K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 80000 },
    { suffix: 'HOME10', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 10 },
  ],
  KHACH_SAN_MINI: [
    { suffix: 'MINI50K', loai_giamgia: 'SO_TIEN', gia_tri_giam: 50000 },
    { suffix: 'MINI10', loai_giamgia: 'PHAN_TRAM', gia_tri_giam: 10 },
  ],
};

async function main() {
  const start = new Date('2026-01-01T00:00:00+07:00');
  const end = new Date('2027-06-30T23:59:59+07:00');

  // 1. Upsert toàn bộ voucher toàn sàn của Website
  let platformCreated = 0;
  for (const v of PLATFORM_VOUCHERS) {
    const existing = await prisma.khuyen_mai.findUnique({
      where: { ma_voucher: v.ma_voucher },
    });
    if (!existing) {
      await prisma.khuyen_mai.create({
        data: {
          ma_voucher: v.ma_voucher,
          loai_giamgia: v.loai_giamgia,
          gia_tri_giam: v.gia_tri_giam,
          ngay_batdau: start,
          ngay_ketthuc: end,
          id_khachsan: null,
        },
      });
      platformCreated++;
    } else {
      // Gia hạn nếu voucher cũ đã gần hết hạn
      await prisma.khuyen_mai.update({
        where: { id_khuyenmai: existing.id_khuyenmai },
        data: { ngay_batdau: start, ngay_ketthuc: end },
      });
    }
  }

  // 2. Thêm các Sự kiện & Đặc quyền của Website (không trùng tiêu đề)
  let eventsCreated = 0;
  for (const ev of WEBSITE_EVENTS) {
    const existing = await prisma.su_kien_dac_quyen.findFirst({
      where: { tieu_de: ev.tieu_de },
    });
    if (!existing) {
      await prisma.su_kien_dac_quyen.create({
        data: {
          ...ev,
          ngay_batdau: start,
          ngay_ketthuc: end,
          trang_thai: 'DANG_DIEN_RA',
        },
      });
      eventsCreated++;
    }
  }

  // 3. Tạo voucher riêng cho từng Nhà cung cấp & các Khách sạn đã duyệt của họ
  const vendors = await prisma.ho_so_ncc.findMany({
    where: { trang_thai_duyet: 'DA_DUYET' },
    include: {
      khach_san: {
        where: { trang_thai_duyet: 'DA_DUYET' },
        orderBy: { id_khachsan: 'asc' },
      },
    },
    orderBy: { id_ncc: 'asc' },
  });

  let vendorVouchersCreated = 0;
  for (const vendor of vendors) {
    if (!vendor.khach_san || vendor.khach_san.length === 0) continue;

    // Tạo tối thiểu 1 voucher cho MỖI khách sạn thuộc NCC (và 2 voucher cho khách sạn đầu tiên của NCC)
    for (let idx = 0; idx < vendor.khach_san.length; idx++) {
      const hotel = vendor.khach_san[idx];
      const templates = VENDOR_DEAL_TEMPLATES[hotel.loai_hinh] || VENDOR_DEAL_TEMPLATES.KHACH_SAN;
      const countForHotel = idx === 0 ? 2 : 1;

      for (let t = 0; t < countForHotel; t++) {
        const tpl = templates[t % templates.length];
        const code = `KS${hotel.id_khachsan}_${tpl.suffix}`;

        const existing = await prisma.khuyen_mai.findUnique({
          where: { ma_voucher: code },
        });
        if (!existing) {
          await prisma.khuyen_mai.create({
            data: {
              ma_voucher: code,
              loai_giamgia: tpl.loai_giamgia,
              gia_tri_giam: tpl.gia_tri_giam,
              ngay_batdau: start,
              ngay_ketthuc: end,
              id_khachsan: hotel.id_khachsan,
            },
          });
          vendorVouchersCreated++;
        }
      }
    }
  }

  const [totalVouchers, totalPlatform, totalHotelVouchers, totalEvents] = await Promise.all([
    prisma.khuyen_mai.count(),
    prisma.khuyen_mai.count({ where: { id_khachsan: null } }),
    prisma.khuyen_mai.count({ where: { id_khachsan: { not: null } } }),
    prisma.su_kien_dac_quyen.count(),
  ]);

  console.log('=== SEED PROMOTIONS DONE ===');
  console.log({
    platformCreated,
    eventsCreated,
    vendorVouchersCreated,
    totals: {
      totalVouchers,
      totalPlatform,
      totalHotelVouchers,
      totalEvents,
    },
  });
}

main()
  .catch((err) => {
    console.error('Seed promotions failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

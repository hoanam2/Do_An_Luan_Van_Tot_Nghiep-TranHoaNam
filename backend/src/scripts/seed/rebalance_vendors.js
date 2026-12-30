const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });
const { prisma } = require('../../shared/config/prisma');

const NEW_VENDORS = [
  {
    ho_ten: 'Lê Thanh Bình',
    email: 'vendor.q3@smarthotel.vn',
    ten_doanh_nghiep: 'Indochine Saigon Hospitality',
    ma_so_thue: '0319100001',
    so_tai_khoan: '0071001100001 - Vietcombank',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Nguyễn Thu Hà',
    email: 'vendor.q7@smarthotel.vn',
    ten_doanh_nghiep: 'Phú Mỹ Hưng Stays Group',
    ma_so_thue: '0319100002',
    so_tai_khoan: '0071001100002 - Techcombank',
    ty_le_chiet_khau: 11.0,
  },
  {
    ho_ten: 'Trần Quang Khải',
    email: 'vendor.binhthanh@smarthotel.vn',
    ten_doanh_nghiep: 'Landmark Urban Stays',
    ma_so_thue: '0319100003',
    so_tai_khoan: '0071001100003 - ACB',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Võ Hoàng Yến',
    email: 'vendor.govap@smarthotel.vn',
    ten_doanh_nghiep: 'Hoàng Yến Hospitality',
    ma_so_thue: '0319100004',
    so_tai_khoan: '0071001100004 - Sacombank',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Đoàn Minh Khoa',
    email: 'vendor.q5@smarthotel.vn',
    ten_doanh_nghiep: 'An Đông Central Rooms',
    ma_so_thue: '0319100005',
    so_tai_khoan: '0071001100005 - MB Bank',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Phan Ngọc Mai',
    email: 'vendor.trungson@smarthotel.vn',
    ten_doanh_nghiep: 'Trung Sơn Cozy Hospitality',
    ma_so_thue: '0319100006',
    so_tai_khoan: '0071001100006 - VPBank',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Huỳnh Tấn Phát',
    email: 'vendor.q4@smarthotel.vn',
    ten_doanh_nghiep: 'Bến Vân Đồn River Stays',
    ma_so_thue: '0319100007',
    so_tai_khoan: '0071001100007 - BIDV',
    ty_le_chiet_khau: 11.0,
  },
  {
    ho_ten: 'Bùi Thị Thanh Xuân',
    email: 'vendor.tanphu@smarthotel.vn',
    ten_doanh_nghiep: 'Tân Phú Comfort Hotel Group',
    ma_so_thue: '0319100008',
    so_tai_khoan: '0071001100008 - VietinBank',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Đặng Văn Hùng',
    email: 'vendor.q11@smarthotel.vn',
    ten_doanh_nghiep: 'Đầm Sen Urban Hospitality',
    ma_so_thue: '0319100009',
    so_tai_khoan: '0071001100009 - TPBank',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Lý Gia Bảo',
    email: 'vendor.binhtan@smarthotel.vn',
    ten_doanh_nghiep: 'Tên Lửa Modern Stays',
    ma_so_thue: '0319100010',
    so_tai_khoan: '0071001100010 - OCB',
    ty_le_chiet_khau: 10.0,
  },
  {
    ho_ten: 'Ngô Khánh Linh',
    email: 'vendor.thuduc@smarthotel.vn',
    ten_doanh_nghiep: 'Thảo Điền Boutique Living',
    ma_so_thue: '0319100011',
    so_tai_khoan: '0071001100011 - Techcombank',
    ty_le_chiet_khau: 12.0,
  },
];

const rebalanceVendors = async () => {
  const vendorRole = await prisma.vai_tro.findFirst({
    where: { ten_vaitro: { equals: 'VENDOR', mode: 'insensitive' } },
  });
  if (!vendorRole) throw new Error('Không tìm thấy vai trò VENDOR.');

  const passwordHash = await bcrypt.hash('Vendor@123', 10);

  for (const item of NEW_VENDORS) {
    let user = await prisma.nguoi_dung.findUnique({ where: { email: item.email } });
    if (!user) {
      user = await prisma.nguoi_dung.create({
        data: {
          id_vaitro: vendorRole.id_vaitro,
          ho_ten: item.ho_ten,
          email: item.email,
          mat_khau: passwordHash,
          sdt: null,
          trang_thai_tk: 'HOAT_DONG',
        },
      });
    }

    const existingVendor = await prisma.ho_so_ncc.findUnique({
      where: { id_nguoidung: user.id_nguoidung },
    });
    if (!existingVendor) {
      await prisma.ho_so_ncc.create({
        data: {
          id_nguoidung: user.id_nguoidung,
          ten_doanh_nghiep: item.ten_doanh_nghiep,
          ma_so_thue: item.ma_so_thue,
          so_tai_khoan: item.so_tai_khoan,
          ty_le_chiet_khau: item.ty_le_chiet_khau,
          trang_thai_duyet: 'DA_DUYET',
        },
      });
    }
  }

  // Lấy toàn bộ NCC DA_DUYET & toàn bộ khách sạn, chia đều mỗi NCC tối đa 2 khách sạn (dữ liệu mẫu)
  const allVendors = await prisma.ho_so_ncc.findMany({
    where: { trang_thai_duyet: 'DA_DUYET' },
    include: { nguoi_dung: { select: { email: true } } },
    orderBy: { id_ncc: 'asc' },
  });

  const allHotels = await prisma.khach_san.findMany({
    orderBy: { id_khachsan: 'asc' },
  });

  for (let i = 0; i < allHotels.length; i += 1) {
    const hotel = allHotels[i];
    const targetVendor = allVendors[Math.floor(i / 2) % allVendors.length];
    if (Number(hotel.id_ncc) !== Number(targetVendor.id_ncc)) {
      await prisma.khach_san.update({
        where: { id_khachsan: hotel.id_khachsan },
        data: { id_ncc: targetVendor.id_ncc },
      });
    }
  }

  const summary = await prisma.ho_so_ncc.findMany({
    where: { trang_thai_duyet: 'DA_DUYET' },
    include: {
      nguoi_dung: { select: { email: true } },
      _count: { select: { khach_san: true } },
    },
    orderBy: { id_ncc: 'asc' },
  });

  console.table(
    summary.map((v) => ({
      ID_NCC: Number(v.id_ncc),
      DoanhNghiep: v.ten_doanh_nghiep,
      Email: v.nguoi_dung?.email,
      SoKhachSan: v._count.khach_san,
    }))
  );
};

rebalanceVendors()
  .then(async () => {
    await prisma.$disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Rebalance Vendors] Lỗi:', err);
    await prisma.$disconnect();
    process.exit(1);
  });

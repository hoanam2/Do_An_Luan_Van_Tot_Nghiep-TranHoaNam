# TỔNG HỢP KỸ THUẬT DỰ ÁN — STAYWITHUS

> Tài liệu được tổng hợp trực tiếp từ mã nguồn thực tế (`backend/`, `frontend/`, `database/`) nhằm phục vụ viết báo cáo Khóa luận Tốt nghiệp đề tài: **Nền tảng đặt phòng khách sạn đa nhà cung cấp tích hợp AI tìm kiếm ngữ nghĩa (StayWithUs)**.

---

## 1. Cấu trúc cây thư mục dự án

*(Đã loại bỏ `node_modules/`, `.git/`, `dist/` và dữ liệu export lớn để gọn nhẹ)*

```text
TranHoaNam_DH52201083_LuanVan/
├── .dockerignore
├── .gitignore
├── AGENTS.md                         # Bộ quy tắc kỹ thuật bắt buộc của dự án
├── docker-compose.yml                # Điều phối 3 container: PostgreSQL 16 + Backend + Frontend Nginx
├── README.md
├── project_summary.md                # File tổng hợp kỹ thuật phục vụ viết báo cáo khóa luận
├── docker/
│   ├── backend.Dockerfile            # Build image Node 20 Alpine + Prisma Client
│   ├── frontend.Dockerfile           # Multi-stage build (Vite build -> Nginx Alpine)
│   └── nginx.conf                    # Reverse Proxy /api/* & try_files cho React SPA
├── database/
│   ├── README.md
│   ├── schema.sql                    # DDL 18 bảng, khóa ngoại & hàm PL/pgSQL cosine_similarity
│   └── seed_data.sql                 # Dữ liệu mẫu PostgreSQL
├── backend/
│   ├── .env / .env.example / .dockerignore
│   ├── eslint.config.js / knip.json
│   ├── package.json
│   ├── prisma/
│   │   └── schema.prisma             # Mô hình Prisma ORM ánh xạ 1-1 với 18 bảng PostgreSQL
│   └── src/
│       ├── app.js                    # Khởi tạo Express, mount toàn bộ routes theo 4 cụm vai trò
│       ├── admin/                    # Cụm Quản trị viên (ADMIN)
│       │   ├── controllers/
│       │   │   ├── adminBooking.controller.js
│       │   │   ├── adminHotel.controller.js
│       │   │   ├── adminPayment.controller.js
│       │   │   ├── adminReview.controller.js
│       │   │   ├── adminVendor.controller.js
│       │   │   ├── category.controller.js
│       │   │   ├── event.controller.js
│       │   │   └── report.controller.js
│       │   └── routes/
│       │       ├── adminBooking.routes.js
│       │       ├── adminHotel.routes.js
│       │       ├── adminPayment.routes.js
│       │       ├── adminReview.routes.js
│       │       ├── adminVendor.routes.js
│       │       ├── category.routes.js
│       │       ├── event.routes.js
│       │       └── report.routes.js
│       ├── vendor/                   # Cụm Nhà cung cấp (VENDOR)
│       │   ├── controllers/
│       │   │   ├── hotel.controller.js
│       │   │   ├── room.controller.js
│       │   │   ├── vendor.controller.js
│       │   │   ├── vendorBooking.controller.js
│       │   │   ├── vendorPayment.controller.js
│       │   │   ├── vendorReport.controller.js
│       │   │   ├── vendorReview.controller.js
│       │   │   └── voucher.controller.js
│       │   ├── routes/
│       │   │   ├── hotel.routes.js
│       │   │   ├── room.routes.js
│       │   │   ├── vendor.routes.js
│       │   │   ├── vendorBooking.routes.js
│       │   │   ├── vendorPayment.routes.js
│       │   │   ├── vendorReport.routes.js
│       │   │   ├── vendorReview.routes.js
│       │   │   └── voucher.routes.js
│       │   ├── utils/
│       │   │   └── vendorEmail.util.js
│       │   └── validators/
│       │       └── hotel.validator.js
│       ├── user/                     # Cụm Khách hàng (USER)
│       │   ├── controllers/
│       │   │   ├── booking.controller.js
│       │   │   ├── payment.controller.js
│       │   │   └── review.controller.js
│       │   ├── routes/
│       │   │   ├── booking.routes.js
│       │   │   ├── payment.routes.js
│       │   │   └── review.routes.js
│       │   ├── utils/
│       │   │   └── bookingEmail.util.js
│       │   └── validators/
│       │       ├── booking.validator.js
│       │       └── payment.validator.js
│       ├── shared/                   # Cụm dùng chung & công khai (SHARED)
│       │   ├── config/               # db.js, gemini.js, prisma.js
│       │   ├── constants/            # index.js, roles.js, statuses.js, validation.js
│       │   ├── controllers/          # ai.controller.js, auth.controller.js
│       │   ├── middlewares/          # auth.middleware.js, rateLimit.middleware.js
│       │   ├── routes/               # ai.routes.js, auth.routes.js
│       │   ├── services/             # ai.service.js
│       │   ├── utils/                # dateTime.util.js, helpers.js, localSemantic.util.js, mailer.js, otpStore.js, validation.util.js
│       │   └── validators/           # auth.validator.js
│       └── scripts/
│           ├── migrations/           # migrate_ai_embedding.js, migrate_hourly_booking.js, migrate_property_type.js
│           ├── seed/                 # seed.js, seed_demo.js, seed_mini_hotel.js, seed_hcm_hotels.js, seed_30_per_city.js, seed_promotions.js, rebalance_vendors.js...
│           └── tools/                # export_database.js, import_database.js, test_e2e.js
└── frontend/
    ├── .env / .env.example / .dockerignore
    ├── eslint.config.js / knip.json / index.html / package.json / vite.config.js
    ├── public/
    │   └── payment-qr.png
    └── src/
        ├── App.jsx                   # Ghép 4 cụm route: sharedRoutes, userRoutes, vendorRoutes, adminRoutes
        ├── main.jsx
        ├── admin/                    # Cụm Quản trị viên (ADMIN)
        │   ├── components/           # AdminBookingsTab.jsx, AdminCategoriesTab.jsx, AdminReviewsTab.jsx
        │   ├── pages/                # AdminDashboardPage.jsx, AdminVendorsPage.jsx
        │   ├── routes/               # adminRoutes.jsx
        │   ├── services/             # admin.service.js
        │   └── validators/           # admin.validator.js
        ├── vendor/                   # Cụm Nhà cung cấp (VENDOR)
        │   ├── components/           # VendorCooperationCard.jsx, VendorRoomTypeCard.jsx
        │   ├── pages/                # VendorDashboardPage.jsx, VendorAddHotelPage.jsx, VendorEditHotelPage.jsx, VendorAddRoomTypePage.jsx, VendorEditRoomTypePage.jsx
        │   ├── routes/               # vendorRoutes.jsx
        │   ├── services/             # vendorHotel.service.js
        │   └── validators/           # vendorHotel.validator.js
        ├── user/                     # Cụm Khách hàng (USER)
        │   ├── components/           # BookingDetailView.jsx, BookingReviewModal.jsx
        │   ├── pages/                # BookingDetailPage.jsx, CheckoutPage.jsx, MyBookingsPage.jsx, MyVouchersPage.jsx, PartnerRegisterPage.jsx
        │   ├── routes/               # userRoutes.jsx
        │   ├── services/             # booking.service.js
        │   └── validators/           # booking.validator.js
        └── shared/                   # Cụm dùng chung & công khai (SHARED)
            ├── api/                  # client.js (Axios + JWT interceptor)
            ├── components/           # AccountSidebar, AiChatWidget, BookingTimePicker, BookingTypeDropdown, ConfirmDialog, DefaultDateNoticeModal, DestinationSearchInput, Footer, HeroSaleBanner, HomeDiscoverySections, HotelChatModal, HotelPolicySection, HotelReviewSection, Navbar, NewHotelsSection, PasswordInput, ProtectedRoute, RevenueBarChart, RoundedSelect
            ├── context/              # AuthContext.jsx, ConfirmContext.jsx, LocationContext.jsx
            ├── data/                 # homeContent.js, hotelPhotos.js
            ├── pages/                # DestinationsPage.jsx, FlashSalePage.jsx, ForgotPasswordPage.jsx, HomePage.jsx, HotelDetailPage.jsx, LoginPage.jsx, ProfilePage.jsx, PromotionDetailPage.jsx, PromotionsPage.jsx, RegisterPage.jsx
            ├── routes/               # sharedRoutes.jsx
            ├── services/             # auth.service.js, hotel.service.js
            ├── styles/               # booking-widgets.css, global.css
            ├── utils/                # dateTime.js, favorites.js, format.js, roomFeatures.js, userBehavior.js, validation.js
            └── validators/           # auth.validator.js
```

---

## 2. Danh sách công nghệ, framework và phiên bản thư viện thực tế

### 2.1. Backend (`backend/package.json`)

| Nhóm | Thư viện / Công nghệ | Phiên bản | Vai trò thực tế trong dự án |
|---|---|---|---|
| **Web Framework** | `express` | `^4.21.2` | Xây dựng RESTful API theo kiến trúc phân lớp |
| **ORM & Database** | `prisma` & `@prisma/client` | `^5.22.0` | ORM ánh xạ 18 bảng PostgreSQL, hỗ trợ `$transaction` và `$queryRaw` |
| **PostgreSQL Driver** | `pg` | `^8.13.3` | Kết nối trực tiếp cho script migration & export/import dữ liệu |
| **Trí tuệ nhân tạo (AI)** | `@google/genai` | `^1.0.0` | SDK Google Gemini (`gemini-2.5-flash` Structured Output + `gemini-embedding-001`) |
| **Toán học Vector** | `compute-cosine-similarity` | `^1.1.0` | Tính độ tương đồng Cosin cho cả Gemini Vector 3072 chiều và Local Vector 256 chiều |
| **Validation** | `zod` | `^4.6.7` | Kiểm tra dữ liệu đầu vào (`auth`, `booking`, `hotel`, `payment`) và đầu ra JSON của AI |
| **Bảo mật & Xác thực** | `bcryptjs` | `^2.4.3` | Băm mật khẩu an toàn (10 vòng salt) |
| **Bảo mật & Xác thực** | `jsonwebtoken` | `^9.0.2` | Cấp phát và xác minh Stateless JWT (`Bearer Token`) |
| **Bảo mật & Xác thực** | `helmet` | `^8.0.0` | Tự động gắn các HTTP Security Headers |
| **Bảo mật & Xác thực** | `express-rate-limit` | `^8.7.5` | Chống brute-force đăng nhập (30 req/15p) và spam OTP (15 req/10p) |
| **CORS & Logging** | `cors` / `morgan` / `dotenv` | `^2.8.5` / `^1.10.0` / `^16.4.7` | Kiểm soát nguồn gọi API, ghi log HTTP và nạp biến môi trường `.env` |
| **Email SMTP** | `nodemailer` | `^6.10.0` | Gửi Email OTP, xác nhận/hủy/hoàn tiền đơn, duyệt đối tác và đề xuất hoa hồng 2 chiều |
| **Ngày giờ & Chuỗi** | `dayjs` / `slugify` | `^1.11.23` / `^1.6.9` | Xử lý ngày giờ múi giờ `Asia/Ho_Chi_Minh` và chuẩn hóa slug tiếng Việt |
| **Dev & Clean Code** | `nodemon` / `eslint` (`@eslint/js`) / `knip` / `globals` | `^3.1.9` / `^10.17.0` (`^10.0.1`) / `^6.56.0` / `^17.15.0` | Reload tự động, kiểm tra chất lượng mã nguồn và dọn mã thừa |

### 2.2. Frontend (`frontend/package.json`)

| Nhóm | Thư viện / Công nghệ | Phiên bản | Vai trò thực tế trong dự án |
|---|---|---|---|
| **UI Core** | `react` & `react-dom` | `^18.3.1` | Xây dựng giao diện SPA hướng thành phần |
| **Build Tool** | `vite` & `@vitejs/plugin-react` | `^6.0.5` / `^4.3.4` | Dev server tốc độ cao và đóng gói production bundle |
| **Điều hướng (Routing)** | `react-router-dom` | `^6.28.0` | Quản lý 22 tuyến trang SPA phân quyền bằng `ProtectedRoute` |
| **HTTP Client** | `axios` | `^1.7.9` | Gọi API kèm interceptor tự gắn JWT và xử lý lỗi `401` tập trung |
| **Validation** | `zod` | `^4.6.7` | Đồng bộ quy tắc kiểm tra form phía Client (`auth`, `booking`, `vendorHotel`, `admin`) |
| **Biểu đồ** | `recharts` | `^3.11.3` | Vẽ biểu đồ cột doanh thu 12 tháng dạng SVG cho Vendor & Admin Dashboard |
| **Thông báo & Icon** | `sonner` / `lucide-react` | `^2.0.8` / `^0.469.0` | Hiển thị Toast thông báo mượt mà và bộ biểu tượng SVG sắc nét |
| **Xử lý ảnh & Ngày giờ** | `browser-image-compression` / `dayjs` | `^2.0.2` / `^1.11.23` | Nén ảnh <= 0.45 MB trên WebWorker và tính khung giờ đặt theo giờ/đêm |
| **Dev & Clean Code** | `eslint` (`@eslint/js`) / `eslint-plugin-react` / `eslint-plugin-react-hooks` / `knip` / `globals` | `^9.39.5` / `^7.37.5` / `^7.1.1` / `^6.56.0` / `^17.15.0` | Kiểm tra quy chuẩn React/Hooks và phát hiện file/export thừa |

### 2.3. Hạ tầng & Triển khai
- **Cơ sở dữ liệu:** PostgreSQL 16 (`postgres:16-alpine`, cổng `5433` ánh xạ `5432`).
- **Đóng gói:** Docker & Docker Compose (`node:20-alpine` cổng `5000`, `nginx:alpine` cổng `3000` làm Reverse Proxy).

---

## 3. Chi tiết Cơ sở dữ liệu (`hotel_booking_db` — 18 bảng)

Nguồn trích xuất trực tiếp từ `backend/prisma/schema.prisma` và `database/schema.sql`:

| STT | Tên bảng | Khóa chính (PK) | Khóa ngoại (FK) & Quan hệ | Các cột chính & Ràng buộc đáng chú ý |
|---|---|---|---|---|
| 1 | `vai_tro` | `id_vaitro` | — | `ten_vaitro` (`UNIQUE`: `USER`, `VENDOR`, `ADMIN`), `mo_ta_vaitro` |
| 2 | `nguoi_dung` | `id_nguoidung` | `id_vaitro` → `vai_tro` (`RESTRICT`) | `ho_ten`, `email` (`UNIQUE`), `mat_khau` (bcrypt), `sdt` (`UNIQUE`, nullable), `avatar`, `trang_thai_tk` (`CHO_XAC_THUC`, `HOAT_DONG`, `BI_KHOA`) |
| 3 | `ho_so_ncc` | `id_ncc` | `id_nguoidung` (`UNIQUE`) → `nguoi_dung` (`CASCADE`, 1–1) | `ten_doanh_nghiep`, `ma_so_thue` (`UNIQUE`), `so_tai_khoan`, `ty_le_chiet_khau` (`Decimal(5,2)`, mặc định `10.00`), `chiet_khau_de_xuat`, `ly_do_de_xuat`, `trang_thai_de_xuat`, `ngay_de_xuat`, `trang_thai_duyet` (`CHO_DUYET`, `DA_DUYET`, `TU_CHOI`, `TAM_NGUNG`) |
| 4 | `dia_diem` | `id_diadiem` | — | `tinh_thanh`, `quan_huyen`, `slug` (`UNIQUE`) |
| 5 | `tien_ich` | `id_tienich` | — | `ten_tienich`, `loai_tienich`, `icon` |
| 6 | `khach_san` | `id_khachsan` | `id_ncc` → `ho_so_ncc` (`CASCADE`), `id_diadiem` → `dia_diem` (`RESTRICT`) | `ten_khachsan`, `dia_chi`, `mo_ta`, `hang_sao`, `loai_hinh` (`KHACH_SAN`, `KHACH_SAN_MINI`, `HOMESTAY`, `BOUTIQUE`, `RESORT`, `VILLA`), `cho_phep_dat_theo_gio` (`Boolean`), `trang_thai_duyet` (`CHO_DUYET`, `DA_DUYET`, `AN`), **`embedding REAL[]`** (vector AI) |
| 7 | `khach_san_tien_ich` | `(id_khachsan, id_tienich)` | `id_khachsan` → `khach_san`, `id_tienich` → `tien_ich` (`CASCADE`) | Bảng trung gian N–N giữa khách sạn và tiện ích |
| 8 | `loai_phong` | `id_loaiphong` | `id_khachsan` → `khach_san` (`CASCADE`) | `ten_loaiphong`, `suc_chua`, `gia_moi_dem` (`Decimal(12,2)`), `gia_theo_gio` (`Decimal(12,2)`, nullable), `dien_tich`, `mo_ta_lp` |
| 9 | `phong` | `id_phong` | `id_loaiphong` → `loai_phong` (`CASCADE`) | `so_phong`, `tang`, `trang_thai_phong` (`TRONG`, `DANG_SU_DUNG`, `BAO_TRI`), `ghi_chu` |
| 10 | `dich_vu` | `id_dichvu` | `id_khachsan` → `khach_san` (`CASCADE`) | `ten_dichvu`, `gia_dichvu` (`Decimal(12,2)`), `don_vi_tinh` |
| 11 | `khuyen_mai` | `id_khuyenmai` | `id_khachsan` (nullable) → `khach_san` (`CASCADE`) | `ma_voucher` (`UNIQUE`), `loai_giamgia` (`PHAN_TRAM`, `SO_TIEN`), `gia_tri_giam`, `ngay_batdau`, `ngay_ketthuc` (`id_khachsan = NULL` là voucher toàn sàn) |
| 12 | `su_kien_dac_quyen` | `id_sukien` | — | `tieu_de`, `mo_ta`, `doi_tuong`, `dac_quyen`, `ma_voucher_kem`, `ngay_batdau`, `ngay_ketthuc`, `trang_thai`, `ngay_tao` |
| 13 | `don_dat_phong` | `id_dondat` | `id_nguoidung` → `nguoi_dung` (`RESTRICT`), `id_khachsan` → `khach_san` (`RESTRICT`), `id_khuyenmai` → `khuyen_mai` (`SET NULL`) | `ngay_nhan_phong`, `ngay_tra_phong`, `loai_dat_phong` (`THEO_DEM`, `THEO_GIO`), `gio_nhan_phong`, `gio_tra_phong`, `so_gio`, `tong_tien`, `phi_hoa_hong`, `trang_thai_don` (`CHO_XAC_NHAN`, `DA_XAC_NHAN`, `DA_CHECKIN`, `HOAN_THANH`, `DA_HUY`, `TU_CHOI`) |
| 14 | `chi_tiet_dat_phong` | `(id_dondat, id_phong)` | `id_dondat` → `don_dat_phong` (`CASCADE`), `id_phong` → `phong` (`RESTRICT`) | `don_gia`, `so_dem` (hoặc số giờ), `thanh_tien` |
| 15 | `chi_tiet_dich_vu` | `(id_dondat, id_dichvu)` | `id_dondat` → `don_dat_phong` (`CASCADE`), `id_dichvu` → `dich_vu` (`RESTRICT`) | `so_luong`, `don_gia` |
| 16 | `thanh_toan` | `id_thanhtoan` | `id_dondat` → `don_dat_phong` (`CASCADE`) | `phuong_thuc` (`MOMO`, `VNPAY`, `CHUYEN_KHOAN`, `THE_TIN_DUNG`, `TIEN_MAT`), `so_tien`, `ma_giao_dich`, `trang_thai_tt` (`CHO_THANH_TOAN`, `DA_THANH_TOAN`, `THAT_BAI`, `DA_HOAN_TIEN`) |
| 17 | `hoa_don` | `id_hoadon` | `id_thanhtoan` (`UNIQUE`) → `thanh_toan` (`CASCADE`, 1–1) | `ma_so_thue`, `ten_cong_ty`, `email_nhan_hd`, `ngay_xuat` |
| 18 | `danh_gia` | `id_danhgia` | `id_nguoidung` → `nguoi_dung` (`CASCADE`), `id_khachsan` → `khach_san` (`CASCADE`) | `so_sao` (1–5), `noi_dung`, `phan_hoi_ncc`, `trang_thai_duyet` (`HIEN_THI`, `AN`) |

### Hàm PL/pgSQL `cosine_similarity` (`database/schema.sql`)

```sql
CREATE OR REPLACE FUNCTION public.cosine_similarity(a real[], b real[])
 RETURNS double precision
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
    dot_product DOUBLE PRECISION := 0;
    norm_a DOUBLE PRECISION := 0;
    norm_b DOUBLE PRECISION := 0;
    i INT;
BEGIN
    IF a IS NULL OR b IS NULL OR array_length(a, 1) IS DISTINCT FROM array_length(b, 1) THEN
        RETURN 0;
    END IF;
    FOR i IN 1..array_length(a, 1) LOOP
        dot_product := dot_product + (a[i] * b[i]);
        norm_a := norm_a + (a[i] * a[i]);
        norm_b := norm_b + (b[i] * b[i]);
    END LOOP;
    IF norm_a = 0 OR norm_b = 0 THEN
        RETURN 0;
    END IF;
    RETURN dot_product / (sqrt(norm_a) * sqrt(norm_b));
END;
$function$;
```

---

## 4. Danh sách đầy đủ API Endpoints (73 Endpoints)

### 4.1. Hệ thống & Xác thực (`/api/health`, `/api/auth`)

| Method | URL | Middleware phân quyền | Controller | Mô tả ngắn |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | `app.js` | Kiểm tra trạng thái API & kết nối PostgreSQL |
| `POST` | `/api/auth/register` | `authOtpLimiter` | `authController.register` | Đăng ký tài khoản mới & gửi OTP 6 số về Email |
| `POST` | `/api/auth/verify-otp` | `authOtpLimiter` | `authController.verifyOtp` | Xác thực OTP Email, kích hoạt `HOAT_DONG` & cấp JWT |
| `POST` | `/api/auth/resend-otp` | `authOtpLimiter` | `authController.resendOtp` | Gửi lại mã OTP (cooldown 60 giây) |
| `POST` | `/api/auth/login` | `authLoginLimiter` | `authController.login` | Đăng nhập bằng Email + Mật khẩu, trả về JWT |
| `POST` | `/api/auth/forgot-password` | `authOtpLimiter` | `authController.forgotPassword` | Gửi OTP khôi phục mật khẩu về Email đã đăng ký |
| `POST` | `/api/auth/reset-password` | `authOtpLimiter` | `authController.resetPassword` | Xác thực OTP và đặt mật khẩu mới 6 tiêu chí |
| `GET` | `/api/auth/me` | `authenticate` | `authController.getMe` | Lấy thông tin tài khoản hiện tại & hồ sơ NCC (nếu có) |
| `PUT` | `/api/auth/profile` | `authenticate` | `authController.updateProfile` | Cập nhật họ tên hồ sơ cá nhân |
| `PUT` | `/api/auth/change-password` | `authenticate` | `authController.changePassword` | Đổi mật khẩu đang đăng nhập |
| `GET` | `/api/auth/check/vendor` | `authenticate, requireVendor` | inline | Kiểm tra quyền truy cập nhóm Vendor |
| `GET` | `/api/auth/check/vendor-approved` | `authenticate, requireApprovedVendor` | inline | Kiểm tra Vendor đã được Admin duyệt |
| `GET` | `/api/auth/check/admin` | `authenticate, requireAdmin` | inline | Kiểm tra quyền Quản trị viên |

### 4.2. Trí tuệ nhân tạo AI (`/api/ai`)

| Method | URL | Middleware phân quyền | Controller | Mô tả ngắn |
|---|---|---|---|---|
| `POST` | `/api/ai/search` | Public | `aiController.semanticSearch` | Tìm kiếm khách sạn bằng ngôn ngữ tự nhiên (Hybrid Search) |
| `POST` | `/api/ai/chat` | Public | `aiController.chatAdvisor` | Chatbot RAG tư vấn đặt phòng dựa trên dữ liệu khách sạn thật |
| `GET` | `/api/ai/hotels/:id/similar` | Public | `aiController.getSimilarHotels` | Gợi ý khách sạn tương tự theo vector embedding |
| `GET` | `/api/ai/hotels/:id/review-summary` | Public | `aiController.summarizeHotelReviews` | AI tóm tắt ưu/nhược điểm từ các đánh giá thực tế |
| `POST` | `/api/ai/embeddings/sync` | `authenticate, requireAdmin` | `aiController.syncAllEmbeddings` | Đồng bộ hàng loạt vector embedding (batch 20 KS + retry 429) |
| `POST` | `/api/ai/embeddings/hotel/:id` | `authenticate, requireApprovedVendor` | `aiController.syncHotelEmbedding` | Đồng bộ vector embedding cho 1 khách sạn cụ thể |

### 4.3. Danh mục & Sự kiện (`/api/categories`, `/api/events`)

| Method | URL | Middleware phân quyền | Controller | Mô tả ngắn |
|---|---|---|---|---|
| `GET` | `/api/categories/locations` | Public | `categoryController.listLocations` | Lấy danh sách địa điểm (tỉnh/thành, quận/huyện) |
| `POST` | `/api/categories/locations` | `authenticate, requireAdmin` | `categoryController.createLocation` | Thêm địa điểm mới |
| `PUT` | `/api/categories/locations/:id` | `authenticate, requireAdmin` | `categoryController.updateLocation` | Cập nhật thông tin địa điểm |
| `DELETE` | `/api/categories/locations/:id` | `authenticate, requireAdmin` | `categoryController.deleteLocation` | Xóa địa điểm (kiểm tra ràng buộc khách sạn) |
| `GET` | `/api/categories/amenities` | Public | `categoryController.listAmenities` | Lấy danh sách tiện ích |
| `POST` | `/api/categories/amenities` | `authenticate, requireAdmin` | `categoryController.createAmenity` | Thêm tiện ích mới |
| `PUT` | `/api/categories/amenities/:id` | `authenticate, requireAdmin` | `categoryController.updateAmenity` | Cập nhật tiện ích |
| `DELETE` | `/api/categories/amenities/:id` | `authenticate, requireAdmin` | `categoryController.deleteAmenity` | Xóa tiện ích |
| `GET` | `/api/events` | `optionalAuth` | `eventController.listEvents` | Lấy danh sách sự kiện & đặc quyền khuyến mãi |
| `POST` | `/api/events` | `authenticate, requireAdmin` | `eventController.createEvent` | Tạo sự kiện ưu đãi mới |
| `PUT` | `/api/events/:id` | `authenticate, requireAdmin` | `eventController.updateEvent` | Cập nhật sự kiện |
| `DELETE` | `/api/events/:id` | `authenticate, requireAdmin` | `eventController.deleteEvent` | Xóa sự kiện |

### 4.4. Đối tác Nhà cung cấp (`/api/vendors`)

| Method | URL | Middleware phân quyền | Controller | Mô tả ngắn |
|---|---|---|---|---|
| `POST` | `/api/vendors/register` | `authenticate` | `vendorController.registerVendorProfile` | Gửi hồ sơ đăng ký đối tác NCC (`CHO_DUYET`) |
| `GET` | `/api/vendors/me` | `authenticate` | `vendorController.getMyVendorProfile` | Xem hồ sơ pháp lý & trạng thái đề xuất hoa hồng của NCC |
| `PUT` | `/api/vendors/me` | `authenticate` | `vendorController.updateMyVendorProfile` | Cập nhật thông tin doanh nghiệp, MST, số tài khoản |
| `POST` | `/api/vendors/me/terminate` | `authenticate` | `vendorController.terminateMyCooperation` | Chấm dứt hợp tác (chặn nếu còn đơn active / chờ hoàn tiền) |
| `POST` | `/api/vendors/me/commission-proposal/respond` | `authenticate` | `vendorController.respondCommissionProposalVendor` | NCC phản hồi Đồng ý / Từ chối đề xuất điều chỉnh hoa hồng |
| `GET` | `/api/vendors` | `authenticate, requireAdmin` | `adminVendorController.listVendorsAdmin` | Admin xem danh sách tất cả đối tác NCC |
| `PATCH` | `/api/vendors/:id/approval` | `authenticate, requireAdmin` | `adminVendorController.approveVendorAdmin` | Admin duyệt / từ chối / tạm ngưng NCC + gửi Email tự động |
| `POST` | `/api/vendors/:id/commission-proposal` | `authenticate, requireAdmin` | `adminVendorController.proposeCommissionAdmin` | Admin gửi đề xuất đổi % hoa hồng kèm lý do qua Email |

### 4.5. Khách sạn, Loại phòng, Phòng & Dịch vụ (`/api/hotels`, `/api/rooms`)

| Method | URL | Middleware phân quyền | Controller | Mô tả ngắn |
|---|---|---|---|---|
| `GET` | `/api/hotels/admin/all` | `authenticate, requireAdmin` | `adminHotelController.listHotelsAdmin` | Admin xem toàn bộ khách sạn mọi trạng thái |
| `PATCH` | `/api/hotels/:id/approval` | `authenticate, requireAdmin` | `adminHotelController.approveHotelAdmin` | Admin duyệt hiển thị (`DA_DUYET`) hoặc ẩn (`AN`) khách sạn |
| `GET` | `/api/hotels/vendor/my-hotels` | `authenticate, requireVendor` | `hotelController.listMyHotels` | NCC xem danh sách khách sạn thuộc sở hữu |
| `GET` | `/api/hotels` | Public | `hotelController.searchHotels` | Tìm kiếm & lọc khách sạn truyền thống (địa điểm, giá, ngày, giờ) |
| `GET` | `/api/hotels/:id` | `optionalAuth` | `hotelController.getHotelDetail` | Xem chi tiết khách sạn, tiện ích, phòng trống & đánh giá |
| `POST` | `/api/hotels` | `authenticate, requireApprovedVendorOnly` | `hotelController.createHotel` | NCC tạo khách sạn mới + tự động đồng bộ Vector AI nền |
| `PUT` | `/api/hotels/:id` | `authenticate, requireApprovedVendorOnly` | `hotelController.updateHotel` | NCC cập nhật khách sạn & tiện ích + đồng bộ lại Vector AI |
| `DELETE` | `/api/hotels/:id` | `authenticate, requireApprovedVendor` | `hotelController.deleteHotel` | Xóa khách sạn |
| `GET` | `/api/hotels/:hotelId/room-types` | Public | `roomController.listRoomTypesByHotel` | Lấy danh sách loại phòng của khách sạn |
| `POST` | `/api/hotels/:hotelId/room-types` | `authenticate, requireApprovedVendorOnly` | `roomController.createRoomType` | NCC thêm loại phòng mới |
| `GET` | `/api/hotels/:hotelId/services` | Public | `roomController.listServicesByHotel` | Lấy danh sách dịch vụ bổ sung của khách sạn |
| `POST` | `/api/hotels/:hotelId/services` | `authenticate, requireApprovedVendorOnly` | `roomController.createService` | NCC thêm dịch vụ bổ sung |
| `PUT` | `/api/rooms/types/:id` | `authenticate, requireApprovedVendorOnly` | `roomController.updateRoomType` | NCC cập nhật loại phòng |
| `DELETE` | `/api/rooms/types/:id` | `authenticate, requireApprovedVendorOnly` | `roomController.deleteRoomType` | NCC xóa loại phòng |
| `GET` | `/api/rooms/types/:roomTypeId/rooms` | Public | `roomController.listRoomsByType` | Lấy danh sách phòng vật lý kèm trạng thái trống/đang dùng/quá hạn |
| `POST` | `/api/rooms/types/:roomTypeId/rooms` | `authenticate, requireApprovedVendorOnly` | `roomController.createRooms` | NCC thêm hàng loạt phòng theo tầng (tự động tăng số phòng) |
| `PUT` | `/api/rooms/:id` | `authenticate, requireApprovedVendorOnly` | `roomController.updateRoom` | NCC chuyển đổi loại phòng (giữ nguyên số phòng & tầng) |
| `PATCH` | `/api/rooms/:id/status` | `authenticate, requireApprovedVendorOnly` | `roomController.updateRoomStatus` | NCC cập nhật trạng thái phòng (`TRONG`/`DANG_SU_DUNG`/`BAO_TRI`) |
| `DELETE` | `/api/rooms/:id` | `authenticate, requireApprovedVendorOnly` | `roomController.deleteRoom` | NCC xóa phòng vật lý |
| `PUT` | `/api/rooms/services/:id` | `authenticate, requireApprovedVendorOnly` | `roomController.updateService` | NCC cập nhật dịch vụ bổ sung |
| `DELETE` | `/api/rooms/services/:id` | `authenticate, requireApprovedVendorOnly` | `roomController.deleteService` | NCC xóa dịch vụ bổ sung |

### 4.6. Voucher, Đặt phòng, Thanh toán, Đánh giá & Báo cáo

| Method | URL | Middleware phân quyền | Controller | Mô tả ngắn |
|---|---|---|---|---|
| `GET` | `/api/vouchers` | `optionalAuth` | `voucherController.listVouchers` | Lấy danh sách voucher còn hạn (toàn sàn + theo `id_khachsan`) |
| `POST` | `/api/vouchers/validate` | Public | `voucherController.validateVoucher` | Kiểm tra hợp lệ & tính trước số tiền giảm của mã voucher |
| `GET` | `/api/vouchers/vendor/my-vouchers` | `authenticate, requireVendor` | `voucherController.listVendorVouchers` | NCC xem voucher riêng của các khách sạn mình sở hữu |
| `POST` | `/api/vouchers` | `authenticate, requireApprovedVendor` | `voucherController.createVoucher` | Admin tạo voucher toàn sàn hoặc NCC tạo voucher riêng KS |
| `PUT` | `/api/vouchers/:id` | `authenticate, requireApprovedVendor` | `voucherController.updateVoucher` | Cập nhật voucher |
| `DELETE` | `/api/vouchers/:id` | `authenticate, requireApprovedVendor` | `voucherController.deleteVoucher` | Xóa voucher |
| `GET` | `/api/bookings/admin/all` | `authenticate, requireAdmin` | `adminBookingController.listAdminBookings` | Admin giám sát toàn bộ đơn đặt phòng & hoa hồng toàn sàn |
| `GET` | `/api/bookings/vendor/list` | `authenticate, requireVendor` | `vendorBookingController.listVendorBookings` | NCC xem đơn đặt phòng thuộc các khách sạn của mình |
| `PATCH` | `/api/bookings/:id/status` | `authenticate, requireVendor` | `vendorBookingController.updateBookingStatus` | NCC cập nhật trạng thái đơn (`HOAN_THANH`, `TU_CHOI`...) |
| `GET` | `/api/bookings/my-bookings` | `authenticate, authorize(ROLES.USER)` | `bookingController.listMyBookings` | Khách hàng xem lịch sử đơn đặt phòng của mình |
| `POST` | `/api/bookings` | `authenticate, authorize(ROLES.USER)` | `bookingController.createBooking` | Khách hàng đặt phòng (Transaction + `FOR UPDATE`) |
| `GET` | `/api/bookings/:id` | `authenticate` | `bookingController.getBookingById` | Xem chi tiết 1 đơn đặt phòng (kiểm tra quyền chủ đơn/NCC/Admin) |
| `PATCH` | `/api/bookings/:id/cancel` | `authenticate` | `bookingController.cancelBooking` | Khách hàng hủy đơn, trả phòng về `TRONG` & gắn cờ hoàn tiền |
| `GET` | `/api/payments/admin/all` | `authenticate, requireAdmin` | `adminPaymentController.listAllPaymentsAdmin` | Admin xem toàn bộ giao dịch thanh toán & danh sách chờ hoàn tiền |
| `POST` | `/api/payments/booking/:bookingId/collect-cash` | `authenticate` | `vendorPaymentController.collectCashAtCounter` | NCC xác nhận đã thu tiền mặt tại quầy lễ tân |
| `POST` | `/api/payments` | `authenticate` | `paymentController.createPayment` | Khởi tạo giao dịch thanh toán cho đơn đặt phòng |
| `GET` | `/api/payments/booking/:bookingId` | `authenticate` | `paymentController.listPaymentsByBooking` | Xem lịch sử giao dịch của 1 đơn đặt phòng |
| `POST` | `/api/payments/:id/confirm` | `authenticate` | `paymentController.confirmPayment` | Xác nhận `DA_THANH_TOAN` hoặc xác nhận `DA_HOAN_TIEN` |
| `POST` | `/api/payments/:paymentId/invoice` | `authenticate` | `paymentController.createInvoice` | Xuất hóa đơn điện tử VAT (quan hệ 1–1 với giao dịch đã thanh toán) |
| `GET` | `/api/payments/invoices/my` | `authenticate` | `paymentController.listMyInvoices` | Khách hàng xem danh sách hóa đơn VAT của mình |
| `GET` | `/api/payments/invoices/:id` | `authenticate` | `paymentController.getInvoiceById` | Xem chi tiết 1 hóa đơn VAT |
| `GET` | `/api/reviews/admin/all` | `authenticate, requireAdmin` | `adminReviewController.listAllReviewsAdmin` | Admin xem toàn bộ đánh giá để kiểm duyệt |
| `PATCH` | `/api/reviews/:id/moderation` | `authenticate, requireAdmin` | `adminReviewController.moderateReviewAdmin` | Admin ẩn/hiện đánh giá (`HIEN_THI` ↔ `AN`) |
| `PATCH` | `/api/reviews/:id/reply` | `authenticate, requireVendor` | `vendorReviewController.replyReview` | NCC gửi phản hồi cho đánh giá thuộc khách sạn của mình |
| `GET` | `/api/reviews/hotel/:hotelId` | Public | `reviewController.listReviewsByHotel` | Xem danh sách đánh giá hiển thị của 1 khách sạn |
| `POST` | `/api/reviews` | `authenticate` | `reviewController.createReview` | Khách viết đánh giá (chống đánh giá ảo qua `isEligibleToReview`) |
| `PUT` | `/api/reviews/:id` | `authenticate` | `reviewController.updateReview` | Khách sửa đánh giá của chính mình |
| `DELETE` | `/api/reviews/:id` | `authenticate` | `reviewController.deleteReview` | Xóa đánh giá |
| `GET` | `/api/reports/admin/overview` | `authenticate, requireAdmin` | `reportController.getAdminOverview` | KPI tổng quan toàn sàn (GMV, hoa hồng, đối tác, đơn) |
| `GET` | `/api/reports/admin/revenue` | `authenticate, requireAdmin` | `reportController.getAdminRevenue` | Doanh thu & hoa hồng 12 tháng liên tiếp (Admin) |
| `GET` | `/api/reports/admin/customers` | `authenticate, requireAdmin` | `reportController.listCustomersAdmin` | Quản lý danh sách khách hàng toàn sàn |
| `GET` | `/api/reports/admin/customers/:id/history` | `authenticate, requireAdmin` | `reportController.getCustomerHistoryAdmin` | Tra cứu lịch sử đặt phòng của 1 khách hàng |
| `PATCH` | `/api/reports/admin/users/:id/status` | `authenticate, requireAdmin` | `reportController.updateUserStatusAdmin` | Khóa / mở khóa tài khoản (chặn Admin tự khóa mình) |
| `GET` | `/api/reports/vendor/overview` | `authenticate, requireVendor` | `vendorReportController.getVendorOverview` | KPI NCC + công thức đối soát bù trừ Online / Tiền mặt |
| `GET` | `/api/reports/vendor/revenue` | `authenticate, requireVendor` | `vendorReportController.getVendorRevenue` | Biểu đồ doanh thu 12 tháng của NCC |

---

## 5. Tóm tắt logic xử lý cốt lõi của các tính năng nổi bật

### 5.1. AI Semantic Search (Hybrid Search 2 tầng chịu lỗi)
- **File chính:** `backend/src/shared/services/ai.service.js`, `backend/src/shared/utils/localSemantic.util.js`, `backend/src/shared/config/gemini.js`.
- **Luồng xử lý:**
  1. **Đồng bộ Vector (`buildHotelSemanticText` + `createBatchEmbeddings`):** Ghép tên khách sạn, loại hình, địa điểm, đặt theo giờ, mô tả, tiện ích và loại phòng → gọi `gemini-embedding-001` tạo vector **3072 chiều** lưu thẳng vào `khach_san.embedding REAL[]`. Hỗ trợ chia lô 20 KS/batch + tự retry theo `retryDelay` khi chạm hạn mức HTTP 429; tự chạy nền (`triggerHotelEmbeddingSyncAsync`) mỗi khi NCC thêm/sửa khách sạn.
  2. **Trích xuất bộ lọc từ câu tiếng Việt tự nhiên:** Tầng chính dùng `gemini-2.5-flash` (Structured Output + kiểm định bằng Zod `extractedFiltersSchema`) bóc tách `tinh_thanh`, `min_price`, `max_price`, `price_unit` (`THEO_GIO`/`THEO_DEM`), `so_khach`, `ngay_nhan_phong`, `ngay_tra_phong`, `cho_phep_dat_theo_gio`, `tien_ich`. Hiểu tiếng lóng giá tiền (*"củ rưỡi"*, *"200 ngàn 1 giờ"*, *"500k/đêm"*) và ngày tương đối (*"cuối tuần sau"*).
  3. **Tầng dự phòng nội bộ (`LOCAL_SEMANTIC_COSINE_SIMILARITY`):** Khi thiếu API key hoặc lỗi `402`/`429`, `localSemantic.util.js` tự động trích xuất bộ lọc cục bộ và dựng vector **256 chiều** chuẩn hóa L2 (FNV-1a Feature Hashing: unigram `1.5`, bi-gram `2.2`, 12 nhóm từ đồng nghĩa tiếng Việt `3.5`, char 3-gram `0.35`).
  4. **Lọc cứng Prisma + Xếp hạng Cosin:** Lọc cứng dữ liệu thật trong PostgreSQL (`DA_DUYET`, địa điểm, giá đúng theo giờ/đêm, phòng trống nếu có ngày) → tính điểm tương đồng bằng `compute-cosine-similarity` (ngưỡng `min_similarity = 0.25`), cộng điểm mềm `+0.025` cho thành phố gần vị trí người dùng (`user_city`). Không sinh khách sạn ảo (zero hallucination).

### 5.2. Chatbot RAG tư vấn đặt phòng (`POST /api/ai/chat`)
- **File chính:** `backend/src/shared/services/ai.service.js` (`runChatAdvisor`), `frontend/src/shared/components/AiChatWidget.jsx`.
- **Luồng xử lý:** Truy xuất ngữ cảnh khách sạn thực tế phù hợp nhất từ PostgreSQL (dùng chính pipeline tìm kiếm ngữ nghĩa ở trên làm bước **Retrieval**), đóng gói danh sách khách sạn thực (tên, địa chỉ, giá đêm/giờ, tiện ích, đánh giá) vào system prompt (**Augmentation**) rồi gọi `gemini-2.5-flash` sinh câu trả lời tự nhiên bằng tiếng Việt (**Generation**). Nếu Gemini tạm gián đoạn, tự trả về gợi ý có cấu trúc từ kết quả tìm kiếm nội bộ.

### 5.3. Đặt phòng chống bán trùng đồng thời (`SELECT ... FOR UPDATE`) & Đặt theo giờ
- **File chính:** `backend/src/user/controllers/booking.controller.js` (`createBooking`), `backend/src/shared/utils/dateTime.util.js`.
- **Luồng xử lý:**
  1. Kiểm tra đầu vào bằng Zod (`booking.validator.js`) và `dayjs.tz(..., 'Asia/Ho_Chi_Minh')`: chặn ngày/giờ quá khứ, khóa khung đặt theo giờ ngoài `09:00–22:00`.
  2. Mở **Prisma Interactive Transaction (`prisma.$transaction`)** và khóa bi quan mức dòng trên các phòng được đặt:
     ```sql
     SELECT p.id_phong, ... FROM phong p WHERE p.id_phong = ANY($1) FOR UPDATE OF p
     ```
  3. Kiểm tra giao thoa lịch (`hasBookingTimeOverlap`) giữa các đơn đang hiệu lực, tự cộng **30 phút đệm vệ sinh** (`CLEANING_BUFFER_MINUTES = 30`) sau giờ trả của đơn `THEO_GIO`. Nếu trùng lịch → `ROLLBACK` trả `HTTP 409 Conflict`.
  4. Backend tự tính lại toàn bộ tiền phòng, dịch vụ, giảm giá voucher và phí hoa hồng (`tong_tien * ty_le_chiet_khau / 100`), tạo đơn ở trạng thái `DA_CHECKIN` và đồng bộ `phong.trang_thai_phong = 'DANG_SU_DUNG'` trong cùng transaction.

### 5.4. Thanh toán 5 phương thức, Hóa đơn VAT 1–1 & Đối soát hoàn tiền
- **File chính:** `backend/src/user/controllers/payment.controller.js`, `backend/src/vendor/controllers/vendorPayment.controller.js`, `backend/src/user/utils/bookingEmail.util.js`.
- **Luồng xử lý:**
  - Hỗ trợ 5 phương thức (`MOMO`, `VNPAY`, `CHUYEN_KHOAN` VietQR, `THE_TIN_DUNG`, `TIEN_MAT`); không tạo trùng bản ghi `CHO_THANH_TOAN` khi đổi phương thức.
  - Đơn tiền mặt cần lễ tân bấm **Thu tiền mặt** (`collectCashAtCounter`) mới được chốt `HOAN_THANH`.
  - Khi đơn đã thanh toán bị hủy/từ chối → gắn cờ `can_hoan_tien = true` và chỉ cho xác nhận `DA_HOAN_TIEN` trên đúng giao dịch hợp lệ + gửi Email tự động.
  - **Hóa đơn VAT (`createInvoice`):** Chỉ xuất khi `trang_thai_tt === 'DA_THANH_TOAN'` và đơn không bị hủy; khóa quan hệ **1–1** bằng ràng buộc `UNIQUE(id_thanhtoan)` trên bảng `hoa_don`.

### 5.5. Xác thực OTP Email, Mật khẩu mạnh & Rate Limiting
- **File chính:** `backend/src/shared/controllers/auth.controller.js`, `backend/src/shared/utils/otpStore.js`, `backend/src/shared/utils/mailer.js`, `backend/src/shared/middlewares/rateLimit.middleware.js`.
- **Luồng xử lý:**
  - Validate đầu vào bằng Zod (`auth.validator.js`) cả 2 đầu: Họ tên ≥ 2 từ (4–100 ký tự, chặn ký tự lặp), Email chuẩn, mật khẩu 6 tiêu chí (8–64 ký tự, hoa/thường/số/ký tự đặc biệt, không khoảng trắng).
  - Sinh mã OTP 6 chữ số an toàn mật mã bằng `crypto.randomInt(100000, 1000000)`, lưu trong `otpStore` (TTL 10 phút, tối đa 5 lần nhập sai, cooldown gửi lại 60 giây), gửi qua `Nodemailer` SMTP (tự bỏ qua các tên miền demo như `smarthotel.vn` để tránh bounce mail).
  - Bảo vệ các tuyến xác thực bằng `authLoginLimiter` (30 req/15 phút) và `authOtpLimiter` (15 req/10 phút).

---

## 6. Danh sách toàn bộ trang giao diện Frontend (22 trang — chia theo 4 cụm vai trò)

### 6.1. Cụm Công khai & Dùng chung (`frontend/src/shared/pages/` — 10 trang)

| Route | File trang | Chức năng người dùng thao tác |
|---|---|---|
| `/` | `HomePage.jsx` | Tìm kiếm truyền thống (ô chọn điểm đến/tên KS hỗ trợ gõ không dấu) & Tìm kiếm thông minh AI (2 ô ngày tùy chọn + prompt gợi ý); danh mục chọn nhanh theo hành vi người dùng; xem Flash Sale, Khách sạn mới và điểm đến nổi bật. |
| `/hotels/:id` | `HotelDetailPage.jsx` | Xem bộ ảnh mosaic, tiện ích, sao đánh giá thực tế; chọn chế độ Theo giờ (`09:00–22:00`) / Qua đêm trên thanh sticky 2 tầng; chọn phòng trống bấm Đặt ngay (khóa `disabled` với Admin/Vendor); xem AI tóm tắt đánh giá, KS tương tự và chat lễ tân. |
| `/flash-sale` | `FlashSalePage.jsx` | Xem danh sách khách sạn đang giảm giá sâu (hiển thị giá gốc gạch ngang + % giảm) và chuyển nhanh sang đặt phòng. |
| `/promotions` | `PromotionsPage.jsx` | Duyệt chương trình ưu đãi, sự kiện đặc quyền và sao chép mã Voucher toàn sàn/khách sạn. |
| `/promotions/:id` | `PromotionDetailPage.jsx` | Xem chi tiết thể lệ chương trình khuyến mãi, điều kiện áp dụng và lưu mã ưu đãi. |
| `/destinations` | `DestinationsPage.jsx` | Khám phá khách sạn theo 6 điểm đến trọng điểm (TP.HCM, Đà Nẵng, Hà Nội, Đà Lạt, Nha Trang, Phú Quốc) kèm bộ lọc khu vực/loại hình. |
| `/login` | `LoginPage.jsx` | Đăng nhập bằng Email + Mật khẩu (có nút ẩn/hiện mật khẩu, báo lỗi viền đỏ tức thì) và tự điều hướng theo vai trò. |
| `/register` | `RegisterPage.jsx` | Đăng ký tài khoản Khách hàng mới (checklist mật khẩu 6 tiêu chí) và nhập mã OTP 6 số xác thực qua Email. |
| `/forgot-password` | `ForgotPasswordPage.jsx` | Nhập Email nhận mã OTP khôi phục và đặt mật khẩu mới 6 tiêu chí. |
| `/profile` | `ProfilePage.jsx` | Cả 3 vai trò cập nhật họ tên, đổi mật khẩu; riêng `VENDOR` có thêm tab cập nhật hồ sơ pháp lý doanh nghiệp (`ho_so_ncc`). |

### 6.2. Cụm Khách hàng (`frontend/src/user/pages/` — 5 trang)

| Route | File trang | Chức năng người dùng thao tác |
|---|---|---|
| `/checkout` | `CheckoutPage.jsx` | Kiểm tra tóm tắt phòng đã chọn; chọn/nhập mã Voucher khả dụng (lưới 2 cột Toàn sàn/Khách sạn); bật tùy chọn xuất hóa đơn VAT; chọn 5 phương thức thanh toán (kèm khung mã VietQR ngang); xác nhận thanh toán và nhận popup thành công có 2 nút về Trang chủ / Xem chi tiết đơn. |
| `/bookings/:id` | `BookingDetailPage.jsx` | Trang độc lập xem chi tiết từng đơn đặt phòng: trạng thái đơn & thanh toán, thông tin nhận/trả phòng, thanh toán lại, hủy đơn trực tuyến, xuất hóa đơn VAT và viết đánh giá sau lưu trú. |
| `/my-bookings` | `MyBookingsPage.jsx` | Xem danh sách lịch sử đơn đặt phòng, theo dõi trạng thái thanh toán/chờ hoàn tiền, thao tác nhanh (Hủy đơn, Hóa đơn VAT, Đánh giá) hoặc mở sang `/bookings/:id`. |
| `/my-vouchers` | `MyVouchersPage.jsx` | Xem kho mã ưu đãi còn hiệu lực và bấm sao chép nhanh mã để dùng ở trang thanh toán. |
| `/partner` | `PartnerRegisterPage.jsx` | Đăng ký trở thành đối tác Nhà cung cấp (thông tin đại diện + pháp lý doanh nghiệp, MST, STK ngân hàng) và xác thực OTP Email. |

### 6.3. Cụm Nhà cung cấp (`frontend/src/vendor/pages/` — 5 trang)

| Route | File trang | Chức năng người dùng thao tác |
|---|---|---|
| `/vendor` | `VendorDashboardPage.jsx` | Kênh NCC 7 tab: Tổng quan KPI & biểu đồ doanh thu 12 tháng + thẻ Hợp tác/Đối soát bù trừ Online–Tiền mặt (phản hồi đề xuất hoa hồng 2 chiều, chấm dứt hợp tác); quản lý Khách sạn; quản lý Phòng & Tình trạng theo tầng (Trống / Đang Check-in / Quá hạn, chuyển đổi loại phòng, thêm phòng tự tăng số); xử lý Đơn đặt phòng & Thu tiền mặt; Dịch vụ; Voucher riêng; Phản hồi đánh giá. |
| `/vendor/hotels/new` | `VendorAddHotelPage.jsx` | Tạo cơ sở lưu trú mới (loại hình, địa điểm, bật/tắt đặt theo giờ, tiện ích, tải nhiều ảnh tự nén) và tự đồng bộ Vector AI. |
| `/vendor/hotels/:hotelId/edit` | `VendorEditHotelPage.jsx` | Chỉnh sửa thông tin chi tiết, hình ảnh, cấu hình đặt theo giờ và danh sách tiện ích của khách sạn. |
| `/vendor/hotels/:hotelId/room-types/new` | `VendorAddRoomTypePage.jsx` | Tạo loại phòng mới (giá đêm, giá giờ, sức chứa, tiện nghi) và khởi tạo danh sách phòng theo tầng. |
| `/vendor/room-types/:roomTypeId/edit` | `VendorEditRoomTypePage.jsx` | Cập nhật thông số, giá bán và hình ảnh của một loại phòng hiện có. |

### 6.4. Cụm Quản trị viên (`frontend/src/admin/pages/` — 2 trang)

| Route | File trang | Chức năng người dùng thao tác |
|---|---|---|
| `/admin` | `AdminDashboardPage.jsx` | Trung tâm quản trị toàn sàn: KPI GMV/Hoa hồng & biểu đồ 12 tháng; giám sát Đơn đặt phòng & Hoa hồng (bảng gọn + modal xem chi tiết); quản lý Thanh toán & xác nhận Hoàn tiền; kiểm duyệt Đánh giá; quản lý Địa điểm & Tiện ích; Voucher toàn sàn & Sự kiện; quản lý Người dùng (khóa/mở khóa, xem lịch sử); bấm Đồng bộ hàng loạt Vector AI. |
| `/admin/vendors` | `AdminVendorsPage.jsx` | Thẩm định hồ sơ đối tác đăng ký mới (Duyệt / Từ chối / Tạm ngưng kèm gửi Email), xem danh sách khách sạn trực thuộc từng đối tác và gửi Đề xuất điều chỉnh % hoa hồng 2 chiều qua Email. |

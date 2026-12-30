# StayWithUs — Nền tảng Đặt phòng Khách sạn Đa Nhà Cung Cấp tích hợp AI Semantic Search

> **Luận văn Tốt nghiệp** — Khoa Công Nghệ Thông Tin, Trường Đại học Công Nghệ Sài Gòn (2026)  
> **Sinh viên thực hiện:** Trần Hoa Nam (DH52201083)  
> **Giảng viên hướng dẫn:** ThS. Dương Văn Đeo

---

## Tổng quan tính năng
- **Khách hàng (`USER`):**
  - Đăng ký bằng Email (không yêu cầu SĐT) với mật khẩu mạnh 6 tiêu chí, xác thực OTP 6 chữ số qua Email, quên mật khẩu qua OTP Email (`/forgot-password`), cụm quản lý tài khoản 2 cột có Sidebar dính (`sticky`): **Hồ sơ của tôi**, **Cài đặt tài khoản / Đổi mật khẩu**, **Thông tin xuất hóa đơn VAT**, **Khách sạn yêu thích**, **Tem tích lũy** & **Kho Voucher**.
  - Định vị **khu vực / tọa độ GPS** ngay trên thanh điều hướng Navbar (mặc định TP. Hồ Chí Minh) và tự động lọc đồng bộ toàn bộ khách sạn (Flash Sale, Khách sạn mới, Danh sách gợi ý, Tìm kiếm AI) theo khu vực đang chọn.
  - Tìm kiếm khách sạn bằng ngôn ngữ tự nhiên tiếng Việt tích hợp **Google Gemini AI** (NLP Intent + Zod schema + Vector Embedding tính độ tương đồng bằng `compute-cosine-similarity`), có **Local Semantic Fallback 256 chiều** (`localSemantic.util.js`) khi chưa cấu hình hoặc hết hạn mức Gemini API, kết hợp Hero Sale Banner tương tác và thanh tìm kiếm liền mạch.
  - Phân tách rõ **Loại hình lưu trú** (`KHACH_SAN_MINI`, `HOMESTAY`, `BOUTIQUE`, `KHACH_SAN`, `RESORT`, `VILLA`) với **Hạng sao** (ẩn hạng sao ngoài Trang chủ, chỉ hiển thị khi vào Chi tiết khách sạn); ngoài danh sách ưu tiên hiển thị giá **Theo giờ**, chi tiết giá theo ngày/đêm hiển thị bên trong trang Chi tiết, kèm **Hộp thoại chat trực tiếp với lễ tân khách sạn** (`HotelChatModal`).
  - Đặt phòng **theo giờ** (bước nhảy 30 phút, khóa khung giờ ngoài giờ hoạt động `09:00–22:00`; thời lượng 1–8 giờ) hoặc **qua đêm / theo ngày**, chặn tuyệt đối ngày/giờ quá khứ chuẩn múi giờ `Asia/Ho_Chi_Minh` (`dayjs`), chống trùng lịch đồng thời (`SELECT ... FOR UPDATE`), thanh toán trên trang riêng `/checkout` (MoMo, VNPAY, VietQR Sacombank, Tiền mặt, Thẻ), xuất hóa đơn điện tử VAT.
  - Trang **Đơn đặt phòng của tôi (`/my-bookings`)** dạng thẻ hiện đại + màn hình **Chi tiết đơn đầy đủ** + **Modal Đánh giá 3 tiêu chí** (*Độ sạch sẽ*, *Tiện nghi*, *Dịch vụ*).
- **Nhà cung cấp (`VENDOR`):**
  - Đăng ký đối tác (nhận Email tự động ngay khi Admin phê duyệt/từ chối), cập nhật hồ sơ doanh nghiệp, quản lý khách sạn (`loai_hinh`, bật/tắt đặt theo giờ `cho_phep_dat_theo_gio`, tự động đồng bộ AI Vector khi tạo/sửa KS), trang thêm KS độc lập (`/vendor/hotels/new`) & sửa loại phòng (`/vendor/room-types/:id/edit`) có nén ảnh WebWorker (`browser-image-compression`), quản lý phòng vật lý, dịch vụ đi kèm, voucher riêng, xử lý đơn (Xác nhận / Từ chối / Thu tiền mặt tại quầy / Hoàn tiền đơn hủy / Check-in / Hoàn thành kèm cảnh báo `Quá hạn Check-out` & gửi Email tự động), phản hồi đánh giá và biểu đồ doanh thu 12 tháng trực quan (`Recharts`).
- **Quản trị viên (`ADMIN`):**
  - Khu vực xét duyệt **Đơn đăng ký làm đối tác chờ duyệt** (`/admin/vendors`) tự động nâng vai trò `USER -> VENDOR`, cấu hình `% chiết khấu` và **gửi Email thông báo tự động** tới đối tác; kiểm duyệt khách sạn, danh mục Địa điểm & Tiện ích, Voucher toàn sàn, Sự kiện đặc quyền, giám sát thanh toán/hoàn tiền & khách hàng, thống kê toàn sàn (`Recharts`) và thông báo Toast hiện đại (`Sonner`).

---

## Cấu trúc thư mục
```text
├── docker-compose.yml           # Đóng gói & chạy 3 container (PostgreSQL 16 + Backend + Frontend Nginx)
├── backend/                     # Node.js + Express + Prisma ORM + Zod + express-rate-limit + dayjs + Gemini AI + Local Semantic
├── frontend/                    # React 18 + Vite + Zod + Recharts + Sonner + dayjs SPA (18 trang giao diện, kiến trúc 3 lớp)
├── database/                    # schema.sql, seed_data.sql (180 KS = 30 KS/địa điểm, 359 loại phòng, 818 phòng, 88 NCC), exports (JSON/CSV)
├── docs/                        # Bộ tài liệu Phân tích, Thiết kế, Kiến trúc & So sánh Thư viện (01..08_*.md)
└── TAI_LIEU_TEST_DANG_NHAP.md   # Danh sách tài khoản test & kịch bản kiểm thử
```

---

## Hướng dẫn chạy toàn bộ hệ thống bằng Docker (Khuyên dùng)

### Yêu cầu trước khi chạy
1. Cài đặt và mở **Docker Desktop** (Windows / macOS) hoặc **Docker Engine + Docker Compose v2** (Linux).
2. *(Tùy chọn để bật AI Gemini & gửi Email SMTP thật)* Tạo file `backend/.env` từ `backend/.env.example` và điền:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_gmail@gmail.com
   SMTP_PASS=your_gmail_app_password
   ```
   *(Nếu chưa tạo `backend/.env`, Docker vẫn chạy bình thường với cấu hình mặc định an toàn; mã OTP và email sẽ được in trực tiếp trong `docker compose logs -f backend`.)*

### Bước 1: Dựng và khởi chạy 3 container (1 lệnh duy nhất)
Tại thư mục gốc dự án, chạy:
```bash
docker compose up -d --build
```

Docker tự động khởi tạo theo thứ tự phụ thuộc (`healthcheck`):
1. **`staywithus_db` (PostgreSQL 16 Alpine):**
   - Tự động chạy `database/schema.sql` (18 bảng + hàm `cosine_similarity`) và `database/seed_data.sql` (**180 khách sạn** — đúng **30 khách sạn mỗi địa điểm** TP.HCM, Đà Nẵng, Hà Nội, Đà Lạt/Lâm Đồng, Nha Trang/Khánh Hòa, Phú Quốc/Kiên Giang; **88 NCC**, 359 loại phòng, 818 phòng vật lý, 356 đánh giá, 8 voucher toàn sàn).
   - Mở cổng **`5433`** ra máy thật (tránh đụng PostgreSQL cài sẵn ở cổng `5432`).
2. **`staywithus_backend` (Node 20 Alpine + Express + Prisma Client):**
   - Chạy API tại **`http://localhost:5000`**, kiểm tra sức khỏe tại `http://localhost:5000/api/health`.
   - Tự kết nối nội bộ tới `db:5432` và thiết lập múi giờ `Asia/Ho_Chi_Minh`.
3. **`staywithus_frontend` (React Build + Nginx Reverse Proxy):**
   - Mở website hoàn chỉnh tại **`http://localhost:3000`**.
   - Nginx tự reverse-proxy `/api/*` sang `http://backend:5000/api/*` và xử lý SPA fallback (`try_files`) không bị lỗi 404 khi nhấn F5.

### Bước 2: Các lệnh quản lý Docker thường dùng
```bash
docker compose ps                   # Kiểm tra trạng thái healthy của 3 container
docker compose logs -f backend      # Xem log API (và mã OTP / Email ở chế độ dev)
docker compose down                 # Dừng 3 container (giữ nguyên dữ liệu PostgreSQL)
docker compose down -v              # Dừng và xóa volume DB để nạp lại sạch database/seed_data.sql
docker compose up -d --build        # Build lại image sau khi cập nhật mã nguồn
```

### Tùy chỉnh cổng (nếu máy bị trùng cổng 3000 / 5000 / 5433)
Có thể truyền biến môi trường trước lệnh chạy:
- `DOCKER_WEB_PORT` (mặc định `3000`)
- `DOCKER_BACKEND_PORT` (mặc định `5000`)
- `DOCKER_DB_PORT` (mặc định `5433`)

---

## Hướng dẫn chạy thủ công không dùng Docker (Local Dev)

### 1. Cài đặt thư viện
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Cấu hình biến môi trường
- Tạo `backend/.env` từ `backend/.env.example` và điền `DB_PASSWORD`, `JWT_SECRET`, `GEMINI_API_KEY`, `SMTP_USER`/`SMTP_PASS`.
- Tạo `frontend/.env` từ `frontend/.env.example` (`VITE_API_URL=http://localhost:5000/api`).

### 3. Khởi tạo cơ sở dữ liệu PostgreSQL & Generate Prisma Client
Tạo database trống `hotel_booking_db` trong PostgreSQL rồi chạy:
```bash
npm --prefix backend run prisma:generate
npm --prefix backend run db:import
```
*(Nếu muốn bổ sung riêng bộ 12 khách sạn mẫu TP.HCM vào DB đang chạy: `npm --prefix backend run seed:hcm`.)*

### 4. Khởi chạy Backend & Frontend
```bash
# Terminal 1 - Backend (http://localhost:5000)
npm --prefix backend run dev

# Terminal 2 - Frontend (http://localhost:5173)
npm --prefix frontend run dev
```

Xem chi tiết tài liệu hệ thống tại [docs/README.md](./docs/README.md) và hướng dẫn CSDL tại [database/README.md](./database/README.md).

# Tài Liệu Kiểm Thử Đăng Nhập, Hồ Sơ & Phân Quyền — StayWithUs

Tài liệu hướng dẫn kiểm thử đầy đủ chức năng **Đăng ký OTP Email, Đăng nhập JWT, Quên mật khẩu (`/forgot-password`), Hồ sơ & Đổi mật khẩu (`/profile`), Cảnh báo Quá hạn Check-out và Phân quyền RBAC** cho 3 vai trò: **Khách hàng (`USER`)**, **Nhà cung cấp (`VENDOR`)** và **Quản trị viên (`ADMIN`)**.

---

## 1. Chuẩn bị môi trường trước khi test

### Cách A: Chạy nhanh bằng Docker (1 câu lệnh)
```powershell
docker compose up -d --build
```
- Mở giao diện Web tại: **`http://localhost:3000`** (API tự động chạy tại `http://localhost:5000/api`).

### Cách B: Chạy thủ công trên máy (Node.js + PostgreSQL local)
```powershell
# Terminal 1 — Nạp dữ liệu (nếu DB mới) & chạy Backend (http://localhost:5000)
cd backend
npm run db:import
npm run dev
```

```powershell
# Terminal 2 — Chạy Frontend (http://localhost:5173)
cd frontend
npm run dev
```

---

## 2. Danh sách tài khoản test mặc định

> Các nút điền nhanh demo trên giao diện `/login` đã được gỡ bỏ để giữ trang đăng nhập chuẩn thực tế. Toàn bộ danh sách tài khoản mẫu và dữ liệu mẫu test đăng ký được lưu chi tiết tại `docs/TAI_KHOAN_MAU.md` và bảng dưới đây:

| Vai trò | Họ tên / Đơn vị | Email | Mật khẩu | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| **ADMIN** | Quản trị viên hệ thống | `admin@smarthotel.vn` | `Admin@123` | Toàn quyền duyệt NCC, duyệt khách sạn, đồng bộ AI, chỉ xem giao diện web (không đặt phòng) |
| **VENDOR** | Nguyễn Minh Quân *(Ocean Hospitality)* | `vendor.danang@smarthotel.vn` | `Vendor@123` | Sở hữu 3 khách sạn (Đà Nẵng, TP.HCM, Phú Quốc), hồ sơ `DA_DUYET`, chỉ xem trước KS của mình |
| **VENDOR** | Trần Thảo Vy *(Highland Stays)* | `vendor.dalat@smarthotel.vn` | `Vendor@123` | Sở hữu 3 khách sạn (Đà Lạt, Hà Nội, Nha Trang — có KS 3★ đặt theo giờ), hồ sơ `DA_DUYET` |
| **VENDOR** | Phạm Minh Tuấn *(Saigon Mini Stay & Cozy Rooms)* | `vendor.mini@smarthotel.vn` | `Vendor@123` | Sở hữu **Cozy Corner Mini Hotel Quận 1 (2★)** chuyên cho thuê theo giờ (2h, 3h, 4h, 6h) & qua đêm, hồ sơ `DA_DUYET` |
| **USER** | Lê Hoàng Nam | `khach1@smarthotel.vn` | `User@123` | Đã có đơn `HOAN_THANH` & `DA_XAC_NHAN`, đã có hóa đơn VAT |
| **USER** | Phạm Ngọc Anh | `khach2@smarthotel.vn` | `User@123` | Đã có đơn `HOAN_THANH` tại Đà Lạt |

---

## 3. Kịch bản test trên giao diện Web (`http://localhost:3000` hoặc `http://localhost:5173`)

### Case 1: Đăng ký tài khoản mới bằng Email (không dùng SĐT) + Xác thực OTP 6 số
1. Truy cập `/register` (đăng ký Khách hàng `USER`) hoặc `/partner` (**Hợp tác với chúng tôi** — đăng ký Đối tác `VENDOR`).
2. Nhập thông tin (có nút con mắt Hiện/Ẩn mật khẩu và kiểm tra lỗi viền đỏ tức thì):
   - **Khách hàng (`/register`):**
     - **Họ và tên:** Tối thiểu 2 từ, 4–100 ký tự, chỉ chữ cái (VD: `Nguyễn Văn Minh`).
     - **Email:** Đúng định dạng email, không khoảng trắng (VD: `testuser.staywithus@gmail.com`).
     - **Mật khẩu & Xác nhận mật khẩu:** Đạt đủ **6 tiêu chí** trên checklist (8–64 ký tự, có chữ hoa `A-Z`, chữ thường `a-z`, số `0-9`, ký tự đặc biệt `!@#$%...`, không khoảng trắng — VD: `StayWithUs@2026`).
   - **Đối tác (`/partner`):** Nhập thêm `Tên doanh nghiệp` (2–150 ký tự), `Mã số thuế` (10 chữ số hoặc `10 số-XXX`) và `Số tài khoản ngân hàng` (6–100 ký tự).
3. Bấm **Đăng ký & Nhận OTP** → hệ thống chuyển sang bước nhập mã OTP 6 số (phiên chờ được giữ trong `localStorage` khi chuyển tab sang Gmail).
4. Lấy mã OTP 6 số:
   - Nếu đã cấu hình `SMTP_USER` / `SMTP_PASS` trong `backend/.env`: kiểm tra hộp thư Email vừa đăng ký.
   - Nếu chưa cấu hình SMTP: xem mã OTP in ra ở log Backend (`docker compose logs -f backend` hoặc terminal chạy Backend).
5. Nhập đúng mã OTP → bấm **Xác thực & Đăng nhập**.
6. **Kết quả kỳ vọng:** Tài khoản chuyển từ `CHO_XAC_THUC` sang `HOAT_DONG`, tự động đăng nhập và lưu JWT. Nếu đăng ký từ `/partner`, hồ sơ `ho_so_ncc` ở trạng thái `CHO_DUYET` chờ Admin phê duyệt.

---

### Case 2: Quên mật khẩu & Đặt lại mật khẩu qua OTP Email (`/forgot-password`)
1. Vào `/login` → bấm liên kết **"Quên mật khẩu?"** (chuyển sang `/forgot-password`).
2. Nhập Email đã đăng ký (VD: `khach2@smarthotel.vn`) → bấm **Gửi mã OTP về Email**.
3. Nhập mã OTP 6 số nhận được + **Mật khẩu mới** đạt 6 tiêu chí + **Xác nhận mật khẩu mới** → bấm **Xác nhận & Đặt mật khẩu mới**.
4. **Kết quả kỳ vọng:** Báo đặt lại mật khẩu thành công, tự chuyển về `/login` và đăng nhập được bằng mật khẩu mới.

---

### Case 3: Đăng nhập, Đặt phòng `/checkout` & Hồ sơ Khách hàng (`USER`)
1. Vào `/login` → đăng nhập `khach1@smarthotel.vn` / `User@123`.
2. **Kiểm tra phân quyền điều hướng:**
   - Điều hướng về trang chủ `/`; mở menu tài khoản trên Navbar thấy **Hồ sơ cá nhân**, **Đổi mật khẩu**, **Đơn đặt phòng của tôi**, **Kho Voucher**.
   - Thử nhập thẳng URL `/vendor` hoặc `/admin` → bị chặn và đẩy về `/`.
3. **Kiểm tra đặt phòng & thanh toán trên `/checkout`:**
   - Mở trang `/promotions` hoặc `/my-vouchers` để lưu/sao chép mã Voucher.
   - Chọn 1 khách sạn → chọn ngày nhận/trả → bấm **Đặt ngay** trên 1 phòng còn trống → hệ thống chuyển sang trang riêng **`/checkout`** (thông tin khách sạn, phòng, ngày lưu trú được khóa cố định chỉ đọc).
   - Mở mục **Mã ưu đãi (Voucher)** áp mã giảm giá → chọn 1 trong 5 phương thức thanh toán (`Ví MoMo`, `VNPAY-QR`, `Chuyển khoản ngân hàng VietQR` hiển thị mã QR Sacombank `/payment-qr.png`, `Tiền mặt`, `Thẻ tín dụng`) + tùy chọn bật **Xuất hóa đơn VAT** → bấm **Thanh toán** → chuyển về `/my-bookings`.
4. **Kiểm tra Hồ sơ & Đổi mật khẩu (`/profile`):**
   - Vào `/profile` sửa **Họ và tên** → bấm **Lưu thay đổi** (tên trên Navbar cập nhật ngay); chuyển sang tab **Thay đổi mật khẩu** để kiểm tra đổi mật khẩu.

---

### Case 4: Đăng nhập, Xem trước KS, Xử lý đơn Quá hạn Check-out & Hồ sơ Nhà cung cấp (`VENDOR`)
1. Đăng xuất → vào `/login` → đăng nhập `vendor.danang@smarthotel.vn` / `Vendor@123`.
2. **Kiểm tra phân quyền & chế độ xem trước khách sạn (Không đặt phòng):**
   - Tự động chuyển vào `/vendor` (**Kênh Nhà cung cấp**); thử vào `/admin` bị đẩy về `/`.
   - Tại tab **Khách sạn** trên `/vendor` (hoặc ra trang chủ `/`, nơi hệ thống chỉ tải 3 khách sạn thuộc sở hữu của Vendor này), bấm **"Xem trang KS"**: xem được giao diện trang chi tiết khách sạn của mình nhưng nút đặt phòng bị khóa thành **"Khách sạn của bạn (Không đặt phòng)"**.
   - Thử gõ URL khách sạn của nhà cung cấp khác (VD: khách sạn Đà Lạt của `vendor.dalat`) → hệ thống chặn hiển thị và báo chỉ được xem khách sạn thuộc sở hữu của mình.
3. **Kiểm tra vận hành đơn & cảnh báo `⚠ Quá hạn Check-out`:**
   - Tại tab **Đơn đặt phòng**: chuyển trạng thái đơn hợp lệ `CHO_XAC_NHAN` → `DA_XAC_NHAN` → `DA_CHECKIN` (phòng chuyển sang `DANG_SU_DUNG`) → `HOAN_THANH` (phòng về `TRONG`).
   - Với các đơn đang `DA_CHECKIN` đã quá 12:00 trưa ngày trả phòng: kiểm tra banner đỏ cảnh báo đầu trang, nút lọc nhanh **"Xem đơn quá hạn ngay"** và nhãn **`⚠ Quá hạn Check-out (+X ngày)`**.
4. **Kiểm tra Hồ sơ Nhà cung cấp (`/profile?tab=vendor`):**
   - Bấm menu **Hồ sơ Nhà cung cấp** trên Navbar → cập nhật Tên doanh nghiệp, Mã số thuế, Số tài khoản ngân hàng và xem danh sách khách sạn đang sở hữu.

---

### Case 5: Đăng nhập, Quản trị sàn & Chế độ chỉ xem của Quản trị viên (`ADMIN`)
1. Đăng xuất → vào `/login` → đăng nhập `admin@smarthotel.vn` / `Admin@123`.
2. **Kiểm tra Navbar & chế độ chỉ xem giao diện (Không đặt phòng):**
   - Tự động chuyển vào `/admin`; Navbar hiển thị `Khám phá`, `Quản trị`, `Quản lý NCC` (không có `Kênh NCC`, Admin không can thiệp phòng/voucher riêng của NCC).
   - Bấm `Khám phá` ra trang chủ `/` và mở một khách sạn bất kỳ: thấy banner chế độ xem Admin và nút đặt phòng bị khóa thành **"Chế độ xem Admin (Không đặt phòng)"**.
3. **Kiểm tra nghiệp vụ quản trị sàn:**
   - Vào `/admin/vendors` (**Quản lý NCC**): duyệt hồ sơ đối tác mới đăng ký ở Case 1 (tự động nâng quyền thành `VENDOR`) & cấu hình tỷ lệ chiết khấu hoa hồng; duyệt khách sạn mới của NCC.
   - Tại `/admin`: xem KPI tổng GMV, hoa hồng (`phi_hoa_hong`), biểu đồ 12 tháng, quản lý Địa điểm/Tiện ích, Voucher toàn sàn, Sự kiện đặc quyền, tra cứu lịch sử khách hàng & khóa/mở khóa tài khoản, bấm **Đồng bộ Vector AI**.

---

## 4. Các trường hợp kiểm thử lỗi & bảo mật (Negative Cases)

| STT | Kịch bản test | Kết quả kỳ vọng |
| :-: | :--- | :--- |
| 1 | Đăng ký nhập Họ tên 1 từ, lặp `aaa`, Email thiếu `@` hoặc mật khẩu thiếu ký tự đặc biệt | Ô nhập tô viền đỏ tức thì kèm thông báo tiếng Việt dưới ô (không hiện tooltip tiếng Anh trình duyệt) |
| 2 | Đăng nhập sai mật khẩu | Trả về `401` — *"Email hoặc mật khẩu không chính xác."* |
| 3 | Đăng nhập tài khoản vừa đăng ký nhưng **chưa nhập OTP** | Trả về `403` (`requireVerification: true`) — cho quay lại màn hình nhập OTP |
| 4 | Quên mật khẩu nhập Email chưa đăng ký trên hệ thống | Trả về `404` — báo Email chưa được đăng ký tài khoản |
| 5 | Nhập sai mã OTP hoặc mã quá hạn 10 phút | Trả về `400` — báo mã OTP không đúng/hết hạn (sai quá 5 lần tự hủy mã) |
| 6 | Bấm **Gửi lại mã OTP** liên tục dưới 60 giây | Trả về `429` — báo số giây cần chờ |
| 7 | Dùng token `ADMIN` hoặc `VENDOR` gọi `POST /api/bookings` | Trả về `403 Forbidden` (chỉ `USER` mới được đặt phòng) |
| 8 | Đặt 2 đơn trùng cùng `id_phong` và trùng ngày | Đơn thứ 2 bị chặn `409 Conflict` nhờ khóa `SELECT ... FOR UPDATE` |

---

## 5. Script PowerShell test nhanh đăng nhập & phân quyền API cả 3 vai trò

Mở PowerShell bất kỳ (khi Backend đang chạy tại `http://localhost:5000`) và copy chạy toàn bộ đoạn sau:

```powershell
$base = "http://localhost:5000/api"

function Test-Login($label, $email, $pass) {
  $body = @{ email = $email; mat_khau = $pass } | ConvertTo-Json
  $res = Invoke-RestMethod -Uri "$base/auth/login" -Method POST -ContentType "application/json" -Body $body
  Write-Host "[$label] OK -> $($res.data.user.ho_ten) | Role: $($res.data.user.vai_tro)" -ForegroundColor Green
  return $res.data.token
}

$userToken   = Test-Login "USER"   "khach1@smarthotel.vn"        "User@123"
$vendorToken = Test-Login "VENDOR" "vendor.danang@smarthotel.vn" "Vendor@123"
$adminToken  = Test-Login "ADMIN"  "admin@smarthotel.vn"         "Admin@123"

# Kiểm tra phân quyền hợp lệ
Invoke-RestMethod "$base/auth/check/vendor-approved" -Headers @{ Authorization = "Bearer $vendorToken" } | Select-Object success, message
Invoke-RestMethod "$base/auth/check/admin"           -Headers @{ Authorization = "Bearer $adminToken" }  | Select-Object success, message

# Kiểm tra USER bị chặn vào route ADMIN (kỳ vọng 403)
try {
  Invoke-RestMethod "$base/auth/check/admin" -Headers @{ Authorization = "Bearer $userToken" }
} catch {
  Write-Host "[RBAC CHECK] USER bị chặn đúng như kỳ vọng: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Cyan
}
```

Hoặc chạy bộ kiểm thử tự động đầu-cuối:

```powershell
cd backend
npm run test:e2e
```

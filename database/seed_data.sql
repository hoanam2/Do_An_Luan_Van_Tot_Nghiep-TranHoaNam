-- ============================================================================
-- STAYWITHUS - DỮ LIỆU THỰC TẾ TỪ POSTGRESQL (hotel_booking_db)
-- Xuất tự động lúc: 2026-12-08T09:31:28.726Z
-- Ghi chú: Chạy database/schema.sql trước khi nạp file này.
-- ============================================================================

SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

BEGIN;

-- Dữ liệu bảng dia_diem (15 dòng)
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (1, 'TP. Hồ Chí Minh', 'Quận 1', 'tp-ho-chi-minh-quan-1') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (2, 'TP. Hồ Chí Minh', 'Quận 3', 'tp-ho-chi-minh-quan-3') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (3, 'TP. Hồ Chí Minh', 'TP. Thủ Đức', 'tp-ho-chi-minh-thu-duc') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (4, 'Hà Nội', 'Quận Hoàn Kiếm', 'ha-noi-hoan-kiem') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (5, 'Hà Nội', 'Quận Tây Hồ', 'ha-noi-tay-ho') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (6, 'Đà Nẵng', 'Quận Sơn Trà', 'da-nang-son-tra') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (7, 'Đà Nẵng', 'Quận Ngũ Hành Sơn', 'da-nang-ngu-hanh-son') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (8, 'Lâm Đồng', 'TP. Đà Lạt', 'lam-dong-da-lat') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (9, 'Khánh Hòa', 'TP. Nha Trang', 'khanh-hoa-nha-trang') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (10, 'Kiên Giang', 'TP. Phú Quốc', 'kien-giang-phu-quoc') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (11, 'TP. Hồ Chí Minh', 'Quận 7', 'tp-ho-chi-minh-quan-7') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (12, 'TP. Hồ Chí Minh', 'Quận Bình Thạnh', 'tp-ho-chi-minh-quan-binh-thanh') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (13, 'TP. Hồ Chí Minh', 'Quận Phú Nhuận', 'tp-ho-chi-minh-quan-phu-nhuan') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (14, 'TP. Hồ Chí Minh', 'Quận 10', 'tp-ho-chi-minh-quan-10') ON CONFLICT DO NOTHING;
INSERT INTO public.dia_diem (id_diadiem, tinh_thanh, quan_huyen, slug) VALUES (15, 'TP. Hồ Chí Minh', 'Quận Tân Bình', 'tp-ho-chi-minh-quan-tan-binh') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng su_kien_dac_quyen (2 dòng)
INSERT INTO public.su_kien_dac_quyen (id_sukien, tieu_de, mo_ta, doi_tuong, dac_quyen, ma_voucher_kem, ngay_batdau, ngay_ketthuc, trang_thai, ngay_tao) VALUES (1, 'Đêm Hội Thành Viên StayWithUs', 'Ưu đãi độc quyền tặng mã giảm giá và miễn phí nhận phòng sớm cho khách hàng đăng nhập tài khoản StayWithUs.', 'THANH_VIEN', 'Giảm 10% tổng đơn + Ưu tiên nhận phòng sớm 2 giờ', 'WELCOME10', '2026-11-20T06:05:43.022Z', '2027-05-20T06:05:43.022Z', 'DANG_DIEN_RA', '2026-11-21T06:05:43.022Z') ON CONFLICT DO NOTHING;
INSERT INTO public.su_kien_dac_quyen (id_sukien, tieu_de, mo_ta, doi_tuong, dac_quyen, ma_voucher_kem, ngay_batdau, ngay_ketthuc, trang_thai, ngay_tao) VALUES (2, 'Tuần Lễ Nghỉ Dưỡng Biển Hè VIP', 'Sự kiện đặc quyền áp dụng cho các khu nghỉ dưỡng biển 4-5 sao tại Đà Nẵng, Phú Quốc và Nha Trang.', 'KHACH_VIP', 'Giảm trực tiếp 200.000đ + Miễn phí nâng hạng phòng nếu còn trống', 'GIAM200K', '2026-11-20T06:05:43.022Z', '2027-03-21T06:05:43.022Z', 'DANG_DIEN_RA', '2026-11-21T06:05:43.022Z') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng tien_ich (12 dòng)
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (1, 'Wi-Fi tốc độ cao miễn phí', 'CO_BAN', 'wifi') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (2, 'Hồ bơi vô cực', 'GIAI_TRI', 'pool') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (3, 'Bãi đỗ xe miễn phí', 'CO_BAN', 'parking') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (4, 'Phòng tập Gym', 'GIAI_TRI', 'dumbbell') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (5, 'Spa & Massage', 'GIAI_TRI', 'spa') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (6, 'Nhà hàng buffet sáng', 'AM_THUC', 'utensils') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (7, 'Quầy bar tầng thượng', 'AM_THUC', 'martini') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (8, 'Đưa đón sân bay', 'DI_CHUYEN', 'plane') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (9, 'Lễ tân 24/7', 'CO_BAN', 'clock') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (10, 'Hướng biển', 'KHONG_GIAN', 'waves') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (11, 'Phòng họp / Hội nghị', 'CONG_TAC', 'briefcase') ON CONFLICT DO NOTHING;
INSERT INTO public.tien_ich (id_tienich, ten_tienich, loai_tienich, icon) VALUES (12, 'Cho phép thú cưng', 'TIEN_NGHI', 'paw') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng vai_tro (3 dòng)
INSERT INTO public.vai_tro (id_vaitro, ten_vaitro, mo_ta_vaitro) VALUES (1, 'USER', 'Khách hàng đặt phòng và đánh giá') ON CONFLICT DO NOTHING;
INSERT INTO public.vai_tro (id_vaitro, ten_vaitro, mo_ta_vaitro) VALUES (2, 'VENDOR', 'Nhà cung cấp / Chủ khách sạn') ON CONFLICT DO NOTHING;
INSERT INTO public.vai_tro (id_vaitro, ten_vaitro, mo_ta_vaitro) VALUES (3, 'ADMIN', 'Quản trị viên hệ thống') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng nguoi_dung (12 dòng)
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (1, 3, 'Quản trị viên hệ thống', 'admin@smarthotel.vn', '$2a$10$CVSLimX5Ol9viecoq7ERZ.qjzZiM/yeKh0boPl3KjTDA4YjkCyVe6', '0900000001', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (2, 2, 'Nguyễn Minh Quân (Ocean Hospitality)', 'vendor.danang@smarthotel.vn', '$2a$10$13S6bf/aBMSe9kQu1u1OHuDAuRVqCXL0cPnLasF7wqkVJj.J1ZBde', '0905111222', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (3, 2, 'Trần Thảo Vy (Highland Stays)', 'vendor.dalat@smarthotel.vn', '$2a$10$501Sw45iJ.OGE1vosKU.FOB2iubVgzis3lV2TIltf4TZBBjGOIStC', '0908333444', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (4, 1, 'Lê Hoàng Nam', 'khach1@smarthotel.vn', '$2a$10$CRxDg7EENz15eldWVc72MO2ShgNF9AOLYj/lR27ghM1uoi0ORxEh.', '0912345678', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (5, 1, 'Phạm Ngọc Anh', 'khach2@smarthotel.vn', '$2a$10$3mBkHzZ9UcCp60Eo.PF6Kujnrh7DaoBtcuswO1LjoCuzYMYwPHNoW', '0987654321', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (7, 1, 'NamNam', 'hoanamtran68@gmail.com', '$2a$10$1GflSjSJs6FtI2SbyKxjXeWm/A/oBNOawv7aZQUwrr30EI05CxaW2', '0777106713', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (8, 1, 'duong', 'deo.duong@mailinator.com', '$2a$10$NWthjBTS6K6U.mvhIYpVe.b2GtYhcuEWr.c.fhAmPu.WYZHsmmRym', '0912356791', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (9, 1, 'duong', 'deo.duong1@mailinator.com', '$2a$10$s5an1mwBx5LNcL40dSWO.uMHMzXDV62bZdEDrTiIHi4FX5SM6nnQq', '0912356792', NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (10, 1, 'aa', '1@mailinator.com', '$2a$10$jncRceQQi4B.0aHdt/nv2OG.ovDhzz8VAT7/1L2BsacftWnn42ZJu', NULL, NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (11, 1, 'Nam', 'a@mailinator.com', '$2a$10$BCJjC6wW/Kr3V9cg9dkTGOP55XIzdOdLPDgIIpY1YnsmXbYpTqg9G', NULL, NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (12, 2, 'Trần Hoa Nam', 'royal@mailinator.com', '$2a$10$9B7Ck2Wa51rJEWJpFhWwLetgCcBQHYadfPYbUHVxym1sLDUOxtiiu', NULL, NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;
INSERT INTO public.nguoi_dung (id_nguoidung, id_vaitro, ho_ten, email, mat_khau, sdt, avatar, trang_thai_tk) VALUES (13, 2, 'Phạm Minh Tuấn', 'vendor.mini@smarthotel.vn', '$2a$10$2PwiGPcTcvzriffJHq.rOuYFSAzD/.pKcO.P2f2Dk8Cz5JlWaP7TO', NULL, NULL, 'HOAT_DONG') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng ho_so_ncc (4 dòng)
INSERT INTO public.ho_so_ncc (id_ncc, id_nguoidung, ten_doanh_nghiep, ma_so_thue, so_tai_khoan, ty_le_chiet_khau, trang_thai_duyet) VALUES (1, 2, 'Tập đoàn Khách sạn Ocean Hospitality', '0401999888', 'VCB-0041000999888', 10.00, 'DA_DUYET') ON CONFLICT DO NOTHING;
INSERT INTO public.ho_so_ncc (id_ncc, id_nguoidung, ten_doanh_nghiep, ma_so_thue, so_tai_khoan, ty_le_chiet_khau, trang_thai_duyet) VALUES (2, 3, 'Công ty Nghỉ dưỡng Highland Stays', '5801777666', 'TCB-1903666777888', 12.00, 'DA_DUYET') ON CONFLICT DO NOTHING;
INSERT INTO public.ho_so_ncc (id_ncc, id_nguoidung, ten_doanh_nghiep, ma_so_thue, so_tai_khoan, ty_le_chiet_khau, trang_thai_duyet) VALUES (3, 12, 'Công ty TNHH Khách sạn Sài Gòn Royal', '0316888999', 'VCB - 0071001234567', 10.00, 'DA_DUYET') ON CONFLICT DO NOTHING;
INSERT INTO public.ho_so_ncc (id_ncc, id_nguoidung, ten_doanh_nghiep, ma_so_thue, so_tai_khoan, ty_le_chiet_khau, trang_thai_duyet) VALUES (4, 13, 'Saigon Mini Stay & Cozy Rooms', '0319888777', '060299988877 - Sacombank', 10.00, 'DA_DUYET') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng khach_san (19 dòng)
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (1, 1, 6, 'Grand Ocean Bay Resort & Spa', '88 Võ Nguyên Giáp, Quận Sơn Trà, Đà Nẵng', 'Khu nghỉ dưỡng 5 sao sang trọng nằm trực diện bãi biển Mỹ Khê với hồ bơi vô cực hướng biển, spa cao cấp và nhà hàng buffet quốc tế. Lý tưởng cho cặp đôi nghỉ dưỡng và gia đình.', 5, 'DA_DUYET', NULL, FALSE, 'RESORT') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (2, 1, 1, 'Saigon Central Boutique Hotel', '125 Lê Lợi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh', 'Khách sạn 4 sao phong cách hiện đại ngay trung tâm Quận 1, cách chợ Bến Thành 3 phút đi bộ. Có phòng họp chuyên nghiệp, quầy bar tầng thượng ngắm toàn cảnh thành phố.', 4, 'DA_DUYET', NULL, FALSE, 'BOUTIQUE') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (3, 2, 8, 'Pine Hill Mist Villa Đà Lạt', '18 Đường Trần Hưng Đạo, TP. Đà Lạt, Lâm Đồng', 'Biệt thự nghỉ dưỡng 4 sao ẩn mình giữa rừng thông yên tĩnh, không khí se lạnh, thiết kế gỗ ấm cúng lãng mạn cực kỳ phù hợp cho cặp đôi, gia đình nhỏ và thân thiện với thú cưng.', 4, 'DA_DUYET', NULL, FALSE, 'VILLA') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (4, 1, 10, 'Emerald Pearl Phú Quốc Resort', 'Bãi Trường, Dương Tơ, TP. Phú Quốc, Kiên Giang', 'Thiên đường nghỉ dưỡng 5 sao bên bờ biển Phú Quốc với bãi cát trắng riêng, hồ bơi vô cực ngắm hoàng hôn tuyệt đẹp, spa thảo mộc và khu vui chơi trẻ em.', 5, 'DA_DUYET', NULL, FALSE, 'RESORT') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (5, 2, 4, 'Hanoi Old Quarter Heritage Hotel', '42 Hàng Bè, Quận Hoàn Kiếm, Hà Nội', 'Khách sạn 4 sao mang phong cách Đông Dương tinh tế giữa lòng phố cổ Hà Nội, cách Hồ Hoàn Kiếm chỉ 200m, thuận tiện khám phá ẩm thực và văn hóa thủ đô.', 4, 'DA_DUYET', NULL, FALSE, 'KHACH_SAN') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (6, 2, 9, 'Sunrise Beachfront Nha Trang', '64 Trần Phú, TP. Nha Trang, Khánh Hòa', 'Khách sạn 3 sao giá tốt ngay mặt tiền đường biển Trần Phú, phòng sạch sẽ sáng sủa, có hồ bơi ngoài trời và nhân viên thân thiện. Phù hợp du lịch tiết kiệm cùng bạn bè, gia đình.', 3, 'DA_DUYET', NULL, TRUE, 'KHACH_SAN_MINI') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (7, 4, 1, 'Cozy Corner Mini Hotel Quận 1', '45/12 Bùi Thị Xuân, Phường Phạm Ngũ Lão, Quận 1, TP. Hồ Chí Minh', 'Khách sạn mini 2 sao sạch sẽ, riêng tư ngay trung tâm Quận 1. Hỗ trợ thuê linh hoạt theo các mốc giờ (2 giờ, 3 giờ, 4 giờ, 6 giờ) lẫn thuê qua đêm với mức giá tiết kiệm, lễ tân hỗ trợ 24/7.', 2, 'DA_DUYET', NULL, TRUE, 'KHACH_SAN_MINI') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (8, 4, 14, 'Lumi Nest Mini Hotel Quận 10', '218/14 Tô Hiến Thành, Phường 15, Quận 10, TP. Hồ Chí Minh', 'Khách sạn mini phong cách rạp chiếu phim tại phòng với máy chiếu 4K Netflix, không gian ấm cúng riêng tư ngay trung tâm Quận 10. Hỗ trợ thuê linh hoạt theo giờ (2h, 3h, 4h, 6h) và qua đêm giá tiết kiệm.', 2, 'DA_DUYET', NULL, TRUE, 'KHACH_SAN_MINI') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (9, 4, 15, 'AeroRest Transit Hotel Tân Sơn Nhất', '56 Trường Sơn, Phường 2, Quận Tân Bình, TP. Hồ Chí Minh', 'Khách sạn mini cách sân bay Tân Sơn Nhất chỉ 3 phút di chuyển, lý tưởng cho khách nghỉ ngắn theo giờ chờ nối chuyến, công tác nhanh hoặc bay sáng sớm. Check-in nhanh 24/7.', 2, 'DA_DUYET', NULL, TRUE, 'KHACH_SAN_MINI') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (10, 4, 12, 'Lumina Studio & Loft Bình Thạnh', '92 Nguyễn Hữu Cảnh, Phường 22, Quận Bình Thạnh, TP. Hồ Chí Minh', 'Homestay & Studio phong cách tối giản gần Landmark 81, ban công đón gió sông Sài Gòn, có bếp nhỏ tiện nghi và góc làm việc sáng tạo. Hỗ trợ thuê theo giờ lẫn lưu trú dài ngày.', 3, 'DA_DUYET', NULL, TRUE, 'HOMESTAY') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (11, 2, 3, 'Thảo Điền River Garden Villa', '28 Xuân Thủy, Phường Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh', 'Villa nguyên căn sân vườn nhiệt đới giữa lòng Thảo Điền yên tĩnh, có hồ bơi riêng, khu tiệc nướng BBQ ngoài trời và chấp nhận thú cưng. Lý tưởng cho gia đình hoặc nhóm bạn staycation cuối tuần.', 5, 'DA_DUYET', NULL, FALSE, 'VILLA') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (12, 2, 2, 'Maison Indochine Boutique Quận 3', '142 Võ Văn Tần, Phường Võ Thị Sáu, Quận 3, TP. Hồ Chí Minh', 'Boutique Hotel mang phong cách Đông Dương tinh tế nằm trên con đường rợp bóng cây cổ thụ Quận 3. Không gian yên tĩnh, lãng mạn với bồn tắm nằm cổ điển, rất được các cặp đôi yêu thích.', 4, 'DA_DUYET', NULL, TRUE, 'BOUTIQUE') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (13, 2, 11, 'Crescent Lake Serviced Residence Quận 7', '105 Tôn Dật Tiên, Phú Mỹ Hưng, Quận 7, TP. Hồ Chí Minh', 'Căn hộ dịch vụ cao cấp ngay khu đô thị Phú Mỹ Hưng, cách Hồ Bán Nguyệt và Crescent Mall 2 phút đi bộ. Không gian rộng rãi, yên tĩnh, đầy đủ máy giặt, bếp nấu, phù hợp gia đình và chuyên gia.', 4, 'DA_DUYET', NULL, TRUE, 'HOMESTAY') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (14, 3, 1, 'Saigon Royal Landmark Hotel Quận 1', '88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh', 'Khách sạn 5 sao sang trọng ngay trục đường Đồng Khởi trung tâm Quận 1, sở hữu hồ bơi vô cực tầng thượng ngắm toàn cảnh sông Sài Gòn, nhà hàng buffet quốc tế và hệ thống phòng hội nghị đẳng cấp.', 5, 'DA_DUYET', NULL, FALSE, 'KHACH_SAN') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (15, 3, 13, 'Royal Airport Business Hotel Phú Nhuận', '185 Nguyễn Văn Trỗi, Phường 10, Quận Phú Nhuận, TP. Hồ Chí Minh', 'Khách sạn 4 sao chuyên phục vụ khách công tác nằm trên trục Nguyễn Văn Trỗi kết nối trực tiếp sân bay Tân Sơn Nhất và Quận 1. Có phòng họp chuyên nghiệp và hỗ trợ gói nghỉ trưa theo giờ linh hoạt.', 4, 'DA_DUYET', NULL, TRUE, 'KHACH_SAN') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (16, 3, 2, 'Velvet Corner Love & Chill Hotel Quận 3', '312 Lê Văn Sỹ, Phường 14, Quận 3, TP. Hồ Chí Minh', 'Boutique Hotel thiết kế lãng mạn dành riêng cho các cặp đôi tại Quận 3, nổi bật với bồn tắm đôi sục Jacuzzi, đèn LED đổi màu ấm áp và thủ tục nhận phòng riêng tư cực nhanh theo giờ hoặc qua đêm.', 3, 'DA_DUYET', NULL, TRUE, 'BOUTIQUE') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (17, 1, 3, 'Saigon Riverside Oasis Resort & Spa', '15 Nguyễn Văn Hưởng, Phường Thảo Điền, TP. Thủ Đức, TP. Hồ Chí Minh', 'Khu nghỉ dưỡng 5 sao ven sông Sài Gòn xanh mát như ốc đảo tách biệt khỏi ồn ào phố thị. Sở hữu hồ bơi tràn bờ sát sông, Spa trị liệu cao cấp và nhà hàng ẩm thực Á - Âu.', 5, 'DA_DUYET', NULL, FALSE, 'RESORT') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (18, 1, 11, 'Southside Executive Hotel Phú Mỹ Hưng', '799 Nguyễn Văn Linh, Phường Tân Phú, Quận 7, TP. Hồ Chí Minh', 'Khách sạn 4 sao hiện đại nằm ngay sát Trung tâm Hội chợ & Triển lãm SECC Quận 7. Tiện lợi cho khách tham dự hội nghị, triển lãm thương mại và gia đình du lịch khu Nam Sài Gòn.', 4, 'DA_DUYET', NULL, FALSE, 'KHACH_SAN') ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san (id_khachsan, id_ncc, id_diadiem, ten_khachsan, dia_chi, mo_ta, hang_sao, trang_thai_duyet, embedding, cho_phep_dat_theo_gio, loai_hinh) VALUES (19, 1, 12, 'Skyline View Boutique Bình Thạnh', '158 Điện Biên Phủ, Phường 17, Quận Bình Thạnh, TP. Hồ Chí Minh', 'Boutique Hotel 4 sao với tầm nhìn triệu đô hướng Landmark 81 và cầu Thủ Thiêm, sở hữu quầy bar sân thượng cực chill về đêm. Hỗ trợ cả đặt phòng theo giờ nghỉ trưa lẫn lưu trú qua đêm.', 4, 'DA_DUYET', NULL, TRUE, 'BOUTIQUE') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng danh_gia (4 dòng)
INSERT INTO public.danh_gia (id_danhgia, id_nguoidung, id_khachsan, so_sao, noi_dung, phan_hoi_ncc, trang_thai_duyet) VALUES (1, 4, 1, 5, 'Resort quá tuyệt vời! Hồ bơi vô cực nhìn thẳng ra biển Mỹ Khê, phòng sạch sẽ, nhân viên nhiệt tình và buffet sáng rất phong phú.', 'Grand Ocean Bay xin cảm ơn anh Nam đã dành lời khen. Rất mong được đón tiếp anh trong chuyến đi sắp tới!', 'HIEN_THI') ON CONFLICT DO NOTHING;
INSERT INTO public.danh_gia (id_danhgia, id_nguoidung, id_khachsan, so_sao, noi_dung, phan_hoi_ncc, trang_thai_duyet) VALUES (2, 5, 1, 4, 'Phòng đẹp, view biển rất thư giãn, spa làm tốt. Tuy nhiên giờ cao điểm thang máy hơi đông một chút.', NULL, 'HIEN_THI') ON CONFLICT DO NOTHING;
INSERT INTO public.danh_gia (id_danhgia, id_nguoidung, id_khachsan, so_sao, noi_dung, phan_hoi_ncc, trang_thai_duyet) VALUES (3, 5, 3, 5, 'Không gian rừng thông siêu chill và yên tĩnh, buổi sáng mở ban công ngắm mây cực thích. Rất hợp đi nghỉ dưỡng cùng người yêu.', 'Cảm ơn chị Ngọc Anh đã ghé thăm Pine Hill Mist Villa Đà Lạt ạ!', 'HIEN_THI') ON CONFLICT DO NOTHING;
INSERT INTO public.danh_gia (id_danhgia, id_nguoidung, id_khachsan, so_sao, noi_dung, phan_hoi_ncc, trang_thai_duyet) VALUES (4, 4, 2, 5, 'Vị trí ngay trung tâm Quận 1 đi công tác rất tiện lợi, Wi-Fi mạnh và quầy bar tầng thượng có view đẹp.', NULL, 'HIEN_THI') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng dich_vu (37 dòng)
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (1, 1, 'Đưa đón sân bay Đà Nẵng', 350000.00, 'Lượt') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (2, 1, 'Liệu trình Spa thư giãn 60 phút', 650000.00, 'Suất') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (3, 1, 'Buffet hải sản tối', 590000.00, 'Khách') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (4, 2, 'Giặt ủi nhanh trong ngày', 150000.00, 'Kg') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (5, 2, 'Đưa đón sân bay Tân Sơn Nhất', 300000.00, 'Lượt') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (6, 3, 'Set tiệc BBQ sân vườn (2-4 người)', 850000.00, 'Set') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (7, 3, 'Thuê xe máy khám phá Đà Lạt', 150000.00, 'Ngày') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (8, 4, 'Tour cano 4 đảo Phú Quốc', 950000.00, 'Khách') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (9, 4, 'Đưa đón sân bay Phú Quốc', 250000.00, 'Lượt') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (10, 5, 'Đưa đón sân bay Nội Bài', 400000.00, 'Lượt') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (11, 5, 'City Tour Hà Nội nửa ngày', 550000.00, 'Khách') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (12, 6, 'Thuê xe máy Nha Trang', 130000.00, 'Ngày') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (13, 6, 'Ăn sáng tự chọn', 120000.00, 'Khách') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (14, 8, 'Combo Bắp nước xem phim tại phòng', 85000.00, 'Combo') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (15, 8, 'Trang trí nến & hoa cặp đôi', 180000.00, 'Lần') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (16, 9, 'Xe đưa tiễn sân bay Tân Sơn Nhất', 120000.00, 'Lượt') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (17, 9, 'Giặt ủi lấy nhanh 3 giờ', 90000.00, 'Kg') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (18, 10, 'Bộ gia vị & dụng cụ nấu ăn cao cấp', 60000.00, 'Bộ') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (19, 10, 'Phụ thu thú cưng nhỏ', 150000.00, 'Đêm') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (20, 11, 'Set tiệc nướng BBQ sân vườn (6 người)', 1450000.00, 'Set') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (21, 11, 'Bữa sáng nổi tại hồ bơi (Floating Breakfast)', 480000.00, 'Set') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (22, 12, 'Trà chiều kiểu Pháp cho 2 người', 320000.00, 'Set') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (23, 12, 'Massage tinh dầu thư giãn 60 phút', 450000.00, 'Người') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (24, 13, 'Dọn phòng tăng cường theo yêu cầu', 150000.00, 'Lần') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (25, 13, 'Thuê xe đạp dạo Phú Mỹ Hưng', 80000.00, 'Ngày') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (26, 14, 'Buffet tối Hải sản Tầng thượng', 890000.00, 'Người') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (27, 14, 'Đưa đón sân bay xe Mercedes E-Class', 650000.00, 'Lượt') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (28, 15, 'Thuê phòng họp nhỏ (tối đa 10 người)', 500000.00, 'Giờ') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (29, 15, 'Đưa đón sân bay Tân Sơn Nhất (4 chỗ)', 180000.00, 'Lượt') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (30, 16, 'Rượu vang đỏ & Trái cây lãng mạn', 350000.00, 'Set') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (31, 16, 'Trang trí bong bóng & hoa hồng sinh nhật', 290000.00, 'Gói') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (32, 17, 'Liệu trình Spa thảo mộc 90 phút', 750000.00, 'Người') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (33, 17, 'Du thuyền cano ngắm hoàng hôn sông Sài Gòn', 1200000.00, 'Chuyến') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (34, 18, 'Buffet sáng tiêu chuẩn quốc tế', 220000.00, 'Người') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (35, 18, 'In ấn & hỗ trợ tài liệu hội nghị', 100000.00, 'Gói') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (36, 19, 'Cocktail Rooftop Bar cho 2 người', 280000.00, 'Set') ON CONFLICT DO NOTHING;
INSERT INTO public.dich_vu (id_dichvu, id_khachsan, ten_dichvu, gia_dichvu, don_vi_tinh) VALUES (37, 19, 'Bữa sáng phục vụ tại phòng', 190000.00, 'Người') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng khach_san_tien_ich (101 dòng)
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (1, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (1, 2) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (1, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (1, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (1, 8) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (1, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (1, 10) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (2, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (2, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (2, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (2, 7) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (2, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (2, 11) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (3, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (3, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (3, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (3, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (3, 12) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 2) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 7) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 8) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (4, 10) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (5, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (5, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (5, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (5, 8) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (5, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (6, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (6, 2) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (6, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (6, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (6, 10) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (7, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (7, 2) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (7, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (7, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (7, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (8, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (8, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (8, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (9, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (9, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (9, 8) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (9, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (10, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (10, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (10, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (10, 12) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (11, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (11, 2) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (11, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (11, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (11, 12) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (12, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (12, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (12, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (12, 7) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (12, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (13, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (13, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (13, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (13, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (13, 12) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (14, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (14, 2) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (14, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (14, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (14, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (14, 7) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (14, 11) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (15, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (15, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (15, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (15, 8) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (15, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (15, 11) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (16, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (16, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (16, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (17, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (17, 2) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (17, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (17, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (17, 5) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (17, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (17, 7) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (18, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (18, 3) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (18, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (18, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (18, 9) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (18, 11) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (19, 1) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (19, 4) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (19, 6) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (19, 7) ON CONFLICT DO NOTHING;
INSERT INTO public.khach_san_tien_ich (id_khachsan, id_tienich) VALUES (19, 9) ON CONFLICT DO NOTHING;

-- Dữ liệu bảng khuyen_mai (2 dòng)
INSERT INTO public.khuyen_mai (id_khuyenmai, ma_voucher, loai_giamgia, gia_tri_giam, ngay_batdau, ngay_ketthuc, id_khachsan) VALUES (1, 'WELCOME10', 'PHAN_TRAM', 10.00, '2026-11-19T17:37:57.816Z', '2027-11-20T17:37:57.816Z', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.khuyen_mai (id_khuyenmai, ma_voucher, loai_giamgia, gia_tri_giam, ngay_batdau, ngay_ketthuc, id_khachsan) VALUES (2, 'GIAM200K', 'SO_TIEN', 200000.00, '2026-11-19T17:37:57.816Z', '2027-11-20T17:37:57.816Z', NULL) ON CONFLICT DO NOTHING;

-- Dữ liệu bảng don_dat_phong (6 dòng)
INSERT INTO public.don_dat_phong (id_dondat, id_nguoidung, id_khachsan, id_khuyenmai, ngay_nhan_phong, ngay_tra_phong, tong_tien, phi_hoa_hong, trang_thai_don, loai_dat_phong, gio_nhan_phong, gio_tra_phong, so_gio) VALUES (1, 4, 1, NULL, '2026-08-10', '2026-08-12', 4050000.00, 405000.00, 'HOAN_THANH', 'THEO_DEM', NULL, NULL, NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.don_dat_phong (id_dondat, id_nguoidung, id_khachsan, id_khuyenmai, ngay_nhan_phong, ngay_tra_phong, tong_tien, phi_hoa_hong, trang_thai_don, loai_dat_phong, gio_nhan_phong, gio_tra_phong, so_gio) VALUES (2, 5, 3, NULL, '2026-09-15', '2026-09-18', 3300000.00, 396000.00, 'HOAN_THANH', 'THEO_DEM', NULL, NULL, NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.don_dat_phong (id_dondat, id_nguoidung, id_khachsan, id_khuyenmai, ngay_nhan_phong, ngay_tra_phong, tong_tien, phi_hoa_hong, trang_thai_don, loai_dat_phong, gio_nhan_phong, gio_tra_phong, so_gio) VALUES (3, 4, 2, NULL, '2026-10-05', '2026-10-07', 2500000.00, 250000.00, 'DA_HUY', 'THEO_DEM', NULL, NULL, NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.don_dat_phong (id_dondat, id_nguoidung, id_khachsan, id_khuyenmai, ngay_nhan_phong, ngay_tra_phong, tong_tien, phi_hoa_hong, trang_thai_don, loai_dat_phong, gio_nhan_phong, gio_tra_phong, so_gio) VALUES (4, 7, 3, NULL, '2026-11-24', '2026-11-26', 2200000.00, 264000.00, 'DA_HUY', 'THEO_DEM', NULL, NULL, NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.don_dat_phong (id_dondat, id_nguoidung, id_khachsan, id_khuyenmai, ngay_nhan_phong, ngay_tra_phong, tong_tien, phi_hoa_hong, trang_thai_don, loai_dat_phong, gio_nhan_phong, gio_tra_phong, so_gio) VALUES (5, 9, 3, NULL, '2026-11-10', '2026-11-21', 25850000.00, 3102000.00, 'CHO_XAC_NHAN', 'THEO_DEM', NULL, NULL, NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.don_dat_phong (id_dondat, id_nguoidung, id_khachsan, id_khuyenmai, ngay_nhan_phong, ngay_tra_phong, tong_tien, phi_hoa_hong, trang_thai_don, loai_dat_phong, gio_nhan_phong, gio_tra_phong, so_gio) VALUES (6, 4, 7, 1, '2026-12-08', '2026-12-08', 162000.00, 16200.00, 'DA_XAC_NHAN', 'THEO_GIO', '16:00', '18:00', 2) ON CONFLICT DO NOTHING;

-- Dữ liệu bảng chi_tiet_dich_vu (1 dòng)
INSERT INTO public.chi_tiet_dich_vu (id_dondat, id_dichvu, so_luong, don_gia) VALUES (1, 1, 1, 350000.00) ON CONFLICT DO NOTHING;

-- Dữ liệu bảng loai_phong (37 dòng)
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (1, 1, 'Deluxe Ocean View', 2, 1850000.00, 42, 'Ban công riêng hướng biển Mỹ Khê, giường King, bồn tắm nằm.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (2, 1, 'Executive Family Suite', 4, 3400000.00, 75, '2 phòng ngủ rộng rãi, phòng khách riêng, miễn phí buffet sáng 4 khách.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (3, 2, 'Superior City View', 2, 1250000.00, 28, 'Phòng tiêu chuẩn đầy đủ tiện nghi công tác, bàn làm việc rộng.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (4, 2, 'Premier Executive', 2, 1950000.00, 40, 'Tầng cao nhìn ra trung tâm thành phố, tặng kèm đồ uống tầng thượng.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (5, 3, 'Forest Balcony Twin', 2, 1100000.00, 32, 'Ban công ngắm đồi thông săn mây buổi sáng, máy sưởi ấm áp.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (6, 3, 'Romantic Pine Villa', 4, 2350000.00, 65, 'Nguyên căn riêng tư có lò sưởi và sân vườn BBQ ngoài trời.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (7, 4, 'Ocean Sunset Bungalow', 2, 2650000.00, 50, 'Bungalow sát biển riêng tư, ngắm hoàng hôn trực diện.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (8, 4, 'Pool Villa 2 Phòng Ngủ', 4, 4500000.00, 110, 'Hồ bơi riêng trong khuôn viên villa, dịch vụ quản gia 24/7.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (9, 5, 'Heritage Deluxe', 2, 1350000.00, 30, 'Nội thất Indochine sang trọng, cửa sổ nhìn ra phố cổ.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (10, 6, 'Standard Sea Breeze', 2, 690000.00, 25, 'Phòng gọn gàng thoáng mát, cách bãi biển 1 phút băng qua đường.', 170000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (11, 6, 'Family Quad Ocean', 4, 1150000.00, 40, '2 giường lớn cho nhóm bạn hoặc gia đình 4 người.', 290000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (12, 7, 'Standard Mini Room (Theo giờ & Qua đêm)', 2, 450000.00, 20, 'Phòng tiêu chuẩn ấm cúng, giường Queen, Smart TV, nhận phòng nhanh theo mốc 2h/3h hoặc qua đêm.', 90000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (13, 7, 'Deluxe Balcony Mini (Theo giờ & Qua đêm)', 2, 620000.00, 26, 'Phòng mini có ban công thoáng mát, bồn tắm đứng, phù hợp nghỉ trưa 2-3 giờ hoặc lưu trú qua đêm.', 120000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (14, 8, 'Cine Mini Room (Máy chiếu Netflix)', 2, 290000.00, 20, 'Phòng mini sạch đẹp có máy chiếu 4K, tài khoản Netflix sẵn, giường Queen êm ái.', 70000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (15, 8, 'VIP Cine Window (Có cửa sổ & Ghế lười)', 2, 420000.00, 26, 'Phòng rộng có cửa sổ thoáng, ghế lười xem phim và bồn tắm đứng nước nóng.', 95000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (16, 9, 'Transit Standard Room', 2, 340000.00, 19, 'Phòng cách âm tốt gần sân bay, bàn làm việc gọn gàng, phù hợp nghỉ trưa hoặc nối chuyến.', 80000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (17, 9, 'Transit Twin (2 Giường đơn)', 2, 460000.00, 25, 'Phòng 2 giường đơn tiện cho đồng nghiệp đi công tác hoặc gia đình nhỏ.', 105000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (18, 10, 'Cozy Studio Ban Công', 2, 580000.00, 32, 'Căn studio ngập tràn ánh sáng tự nhiên, có bếp từ, tủ lạnh và ban công thoáng.', 120000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (19, 10, 'Duplex Loft View Landmark', 4, 920000.00, 48, 'Căn hộ gác lửng trần cao ngắm Landmark 81 về đêm, phù hợp nhóm bạn hoặc cặp đôi.', 185000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (20, 11, 'Garden Pool Villa 2 Phòng Ngủ', 4, 2450000.00, 140, 'Biệt thự 2 phòng ngủ sân vườn xanh mát, hồ bơi riêng tư và phòng bếp đầy đủ.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (21, 11, 'Grand Riverfront Villa 4 Phòng Ngủ', 8, 4200000.00, 260, 'Biệt thự lớn ven sông Sài Gòn cho đại gia đình, có khu BBQ và bàn ăn ngoài trời.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (22, 12, 'Indochine Deluxe King', 2, 980000.00, 34, 'Nội thất gỗ trầm ấm, gạch bông nghệ thuật, ban công nhìn ra hàng cây xanh Quận 3.', 210000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (23, 12, 'Heritage Bathtub Suite', 2, 1450000.00, 46, 'Suite lãng mạn có bồn tắm nằm sứ cổ điển, phòng khách nhỏ và máy pha cà phê espresso.', 290000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (24, 13, '1BR Executive Apartment', 2, 950000.00, 52, 'Căn hộ 1 phòng ngủ riêng biệt, phòng khách sofa lớn, bếp nấu và máy giặt sấy.', 190000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (25, 13, '2BR Family Lake View', 4, 1520000.00, 78, 'Căn hộ 2 phòng ngủ hướng hồ Bán Nguyệt, lý tưởng cho gia đình 4 người nghỉ dưỡng.', 280000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (26, 14, 'Royal Premier City View', 2, 2150000.00, 42, 'Phòng cao cấp kính chạm sàn ngắm trung tâm Quận 1, bao gồm buffet sáng 5 sao.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (27, 14, 'Presidential River Suite', 3, 3400000.00, 75, 'Suite sang trọng hướng sông Sài Gòn, phòng khách tiếp khách riêng và đặc quyền Executive Lounge.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (28, 15, 'Business Deluxe King', 2, 890000.00, 30, 'Bàn làm việc rộng chuẩn công thái học, Wi-Fi tốc độ cao, cách âm tốt.', 180000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (29, 15, 'Executive Corner Suite', 2, 1320000.00, 44, 'Phòng góc 2 mặt kính thoáng rộng, có khu vực tiếp khách và máy pha cà phê.', 260000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (30, 16, 'Romantic Velvet Room', 2, 550000.00, 26, 'Phòng thiết kế ánh sáng ấm cúng, Smart TV 55 inch, giường tròn hoặc giường King êm ái.', 125000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (31, 16, 'Jacuzzi Couple Suite', 2, 790000.00, 36, 'Trang bị bồn tắm sục Jacuzzi đôi, loa Bluetooth và không gian riêng tư tuyệt đối.', 165000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (32, 17, 'Tropical Garden Bungalow', 2, 2200000.00, 48, 'Bungalow mái lá hiện đại giữa khu vườn nhiệt đới yên bình, hiên gỗ thư giãn riêng.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (33, 17, 'Riverfront Pool Suite', 3, 3500000.00, 68, 'Suite hướng thẳng sông Sài Gòn, bồn tắm ngoài trời và đặc quyền Spa giảm 20%.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (34, 18, 'Superior Business Room', 2, 850000.00, 28, 'Phòng tiêu chuẩn 4 sao hiện đại, gần SECC, Wi-Fi tốc độ cao và bàn làm việc lớn.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (35, 18, 'Family Connecting Room', 4, 1480000.00, 54, 'Phòng gia đình 2 giường lớn thông nhau, phù hợp gia đình 4 người.', NULL) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (36, 19, 'Skyline Deluxe Room', 2, 960000.00, 32, 'Cửa kính lớn ngắm thành phố lung linh về đêm, thiết kế trẻ trung hiện đại.', 195000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.loai_phong (id_loaiphong, id_khachsan, ten_loaiphong, suc_chua, gia_moi_dem, dien_tich, mo_ta_lp, gia_theo_gio) VALUES (37, 19, 'Landmark Panorama Suite', 2, 1550000.00, 48, 'Suite tầng cao nhìn trực diện Landmark 81, có bồn tắm kính ngắm view cực đẹp.', 295000.00) ON CONFLICT DO NOTHING;

-- Dữ liệu bảng phong (101 dòng)
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (1, 1, '301', 3, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (2, 1, '302', 3, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (3, 1, '303', 3, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (4, 2, '501', 5, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (5, 2, '502', 5, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (6, 3, '201', 2, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (7, 3, '202', 2, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (8, 3, '203', 2, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (9, 4, '601', 6, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (10, 4, '602', 6, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (11, 5, '101', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (12, 5, '102', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (13, 5, '103', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (14, 6, 'V01', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (15, 6, 'V02', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (16, 7, 'B01', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (17, 7, 'B02', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (18, 7, 'B03', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (19, 8, 'PV01', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (20, 8, 'PV02', 1, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (21, 9, '401', 4, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (22, 9, '402', 4, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (23, 9, '403', 4, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (24, 10, '201', 2, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (25, 10, '202', 2, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (26, 10, '203', 2, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (27, 11, '301', 3, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (28, 11, '302', 3, 'TRONG', 'Phòng tiêu chuẩn đầy đủ tiện nghi') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (29, 12, '101', 1, 'TRONG', 'Phòng mini tiêu chuẩn') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (30, 12, '102', 1, 'TRONG', 'Phòng mini tiêu chuẩn') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (31, 12, '103', 1, 'TRONG', 'Phòng mini cửa sổ thoáng') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (32, 12, '104', 1, 'TRONG', 'Phòng mini yên tĩnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (33, 13, '201', 2, 'TRONG', 'Có ban công nhỏ') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (34, 13, '202', 2, 'TRONG', 'Có ban công nhỏ') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (35, 13, '203', 2, 'TRONG', 'Góc yên tĩnh tầng 2') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (36, 14, '101', 1, 'TRONG', 'Cine Mini Room (Máy chiếu Netflix) - Quận 10') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (37, 14, '102', 1, 'TRONG', 'Cine Mini Room (Máy chiếu Netflix) - Quận 10') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (38, 14, '103', 1, 'TRONG', 'Cine Mini Room (Máy chiếu Netflix) - Quận 10') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (39, 14, '104', 1, 'TRONG', 'Cine Mini Room (Máy chiếu Netflix) - Quận 10') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (40, 15, '201', 2, 'TRONG', 'VIP Cine Window (Có cửa sổ & Ghế lười) - Quận 10') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (41, 15, '202', 2, 'TRONG', 'VIP Cine Window (Có cửa sổ & Ghế lười) - Quận 10') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (42, 15, '203', 2, 'TRONG', 'VIP Cine Window (Có cửa sổ & Ghế lười) - Quận 10') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (43, 16, '101', 1, 'TRONG', 'Transit Standard Room - Quận Tân Bình') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (44, 16, '102', 1, 'TRONG', 'Transit Standard Room - Quận Tân Bình') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (45, 16, '103', 1, 'TRONG', 'Transit Standard Room - Quận Tân Bình') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (46, 16, '104', 1, 'TRONG', 'Transit Standard Room - Quận Tân Bình') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (47, 17, '201', 2, 'TRONG', 'Transit Twin (2 Giường đơn) - Quận Tân Bình') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (48, 17, '202', 2, 'TRONG', 'Transit Twin (2 Giường đơn) - Quận Tân Bình') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (49, 17, '203', 2, 'TRONG', 'Transit Twin (2 Giường đơn) - Quận Tân Bình') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (50, 18, 'S01', 1, 'TRONG', 'Cozy Studio Ban Công - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (51, 18, 'S02', 1, 'TRONG', 'Cozy Studio Ban Công - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (52, 18, 'S03', 1, 'TRONG', 'Cozy Studio Ban Công - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (53, 19, 'L01', 1, 'TRONG', 'Duplex Loft View Landmark - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (54, 19, 'L02', 1, 'TRONG', 'Duplex Loft View Landmark - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (55, 19, 'L03', 1, 'TRONG', 'Duplex Loft View Landmark - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (56, 20, 'V01', 1, 'TRONG', 'Garden Pool Villa 2 Phòng Ngủ - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (57, 20, 'V02', 1, 'TRONG', 'Garden Pool Villa 2 Phòng Ngủ - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (58, 21, 'V03', 1, 'TRONG', 'Grand Riverfront Villa 4 Phòng Ngủ - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (59, 21, 'V04', 1, 'TRONG', 'Grand Riverfront Villa 4 Phòng Ngủ - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (60, 22, '301', 3, 'TRONG', 'Indochine Deluxe King - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (61, 22, '302', 3, 'TRONG', 'Indochine Deluxe King - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (62, 22, '303', 3, 'TRONG', 'Indochine Deluxe King - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (63, 23, '401', 4, 'TRONG', 'Heritage Bathtub Suite - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (64, 23, '402', 4, 'TRONG', 'Heritage Bathtub Suite - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (65, 24, 'A101', 1, 'TRONG', '1BR Executive Apartment - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (66, 24, 'A102', 1, 'TRONG', '1BR Executive Apartment - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (67, 24, 'A103', 1, 'TRONG', '1BR Executive Apartment - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (68, 25, 'A201', 2, 'TRONG', '2BR Family Lake View - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (69, 25, 'A202', 2, 'TRONG', '2BR Family Lake View - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (70, 26, '1201', 1, 'TRONG', 'Royal Premier City View - Quận 1') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (71, 26, '1202', 1, 'TRONG', 'Royal Premier City View - Quận 1') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (72, 26, '1203', 1, 'TRONG', 'Royal Premier City View - Quận 1') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (73, 27, '1801', 1, 'TRONG', 'Presidential River Suite - Quận 1') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (74, 27, '1802', 1, 'TRONG', 'Presidential River Suite - Quận 1') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (75, 28, '501', 5, 'TRONG', 'Business Deluxe King - Quận Phú Nhuận') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (76, 28, '502', 5, 'TRONG', 'Business Deluxe King - Quận Phú Nhuận') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (77, 28, '503', 5, 'TRONG', 'Business Deluxe King - Quận Phú Nhuận') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (78, 28, '504', 5, 'TRONG', 'Business Deluxe King - Quận Phú Nhuận') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (79, 29, '601', 6, 'TRONG', 'Executive Corner Suite - Quận Phú Nhuận') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (80, 29, '602', 6, 'TRONG', 'Executive Corner Suite - Quận Phú Nhuận') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (81, 30, '201', 2, 'TRONG', 'Romantic Velvet Room - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (82, 30, '202', 2, 'TRONG', 'Romantic Velvet Room - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (83, 30, '203', 2, 'TRONG', 'Romantic Velvet Room - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (84, 31, '301', 3, 'TRONG', 'Jacuzzi Couple Suite - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (85, 31, '302', 3, 'TRONG', 'Jacuzzi Couple Suite - Quận 3') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (86, 32, 'B01', 1, 'TRONG', 'Tropical Garden Bungalow - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (87, 32, 'B02', 1, 'TRONG', 'Tropical Garden Bungalow - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (88, 32, 'B03', 1, 'TRONG', 'Tropical Garden Bungalow - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (89, 33, 'R01', 1, 'TRONG', 'Riverfront Pool Suite - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (90, 33, 'R02', 1, 'TRONG', 'Riverfront Pool Suite - TP. Thủ Đức') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (91, 34, '401', 4, 'TRONG', 'Superior Business Room - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (92, 34, '402', 4, 'TRONG', 'Superior Business Room - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (93, 34, '403', 4, 'TRONG', 'Superior Business Room - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (94, 34, '404', 4, 'TRONG', 'Superior Business Room - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (95, 35, '501', 5, 'TRONG', 'Family Connecting Room - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (96, 35, '502', 5, 'TRONG', 'Family Connecting Room - Quận 7') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (97, 36, '701', 7, 'TRONG', 'Skyline Deluxe Room - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (98, 36, '702', 7, 'TRONG', 'Skyline Deluxe Room - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (99, 36, '703', 7, 'TRONG', 'Skyline Deluxe Room - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (100, 37, '801', 8, 'TRONG', 'Landmark Panorama Suite - Quận Bình Thạnh') ON CONFLICT DO NOTHING;
INSERT INTO public.phong (id_phong, id_loaiphong, so_phong, tang, trang_thai_phong, ghi_chu) VALUES (101, 37, '802', 8, 'TRONG', 'Landmark Panorama Suite - Quận Bình Thạnh') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng chi_tiet_dat_phong (6 dòng)
INSERT INTO public.chi_tiet_dat_phong (id_dondat, id_phong, don_gia, so_dem, thanh_tien) VALUES (1, 1, 1850000.00, 2, 3700000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.chi_tiet_dat_phong (id_dondat, id_phong, don_gia, so_dem, thanh_tien) VALUES (2, 11, 1100000.00, 3, 3300000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.chi_tiet_dat_phong (id_dondat, id_phong, don_gia, so_dem, thanh_tien) VALUES (3, 6, 1250000.00, 2, 2500000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.chi_tiet_dat_phong (id_dondat, id_phong, don_gia, so_dem, thanh_tien) VALUES (4, 12, 1100000.00, 2, 2200000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.chi_tiet_dat_phong (id_dondat, id_phong, don_gia, so_dem, thanh_tien) VALUES (5, 14, 2350000.00, 11, 25850000.00) ON CONFLICT DO NOTHING;
INSERT INTO public.chi_tiet_dat_phong (id_dondat, id_phong, don_gia, so_dem, thanh_tien) VALUES (6, 29, 90000.00, 2, 180000.00) ON CONFLICT DO NOTHING;

-- Dữ liệu bảng thanh_toan (7 dòng)
INSERT INTO public.thanh_toan (id_thanhtoan, id_dondat, phuong_thuc, so_tien, ma_giao_dich, trang_thai_tt) VALUES (1, 1, 'VNPAY', 4050000.00, 'VNPA-DEMO-20260810', 'DA_THANH_TOAN') ON CONFLICT DO NOTHING;
INSERT INTO public.thanh_toan (id_thanhtoan, id_dondat, phuong_thuc, so_tien, ma_giao_dich, trang_thai_tt) VALUES (2, 2, 'MOMO', 3300000.00, 'MOMO-DEMO-20260915', 'DA_THANH_TOAN') ON CONFLICT DO NOTHING;
INSERT INTO public.thanh_toan (id_thanhtoan, id_dondat, phuong_thuc, so_tien, ma_giao_dich, trang_thai_tt) VALUES (3, 3, 'CHUYEN_KHOAN', 2500000.00, 'CHUY-DEMO-20261005', 'DA_THANH_TOAN') ON CONFLICT DO NOTHING;
INSERT INTO public.thanh_toan (id_thanhtoan, id_dondat, phuong_thuc, so_tien, ma_giao_dich, trang_thai_tt) VALUES (4, 4, 'VNPAY', 2200000.00, 'VNPA-1795239081456-D76D92', 'DA_HOAN_TIEN') ON CONFLICT DO NOTHING;
INSERT INTO public.thanh_toan (id_thanhtoan, id_dondat, phuong_thuc, so_tien, ma_giao_dich, trang_thai_tt) VALUES (5, 5, 'TIEN_MAT', 25850000.00, 'TIEN-1795243759710-00084C', 'CHO_THANH_TOAN') ON CONFLICT DO NOTHING;
INSERT INTO public.thanh_toan (id_thanhtoan, id_dondat, phuong_thuc, so_tien, ma_giao_dich, trang_thai_tt) VALUES (6, 5, 'TIEN_MAT', 25850000.00, 'TIEN-1795243770807-D32385', 'CHO_THANH_TOAN') ON CONFLICT DO NOTHING;
INSERT INTO public.thanh_toan (id_thanhtoan, id_dondat, phuong_thuc, so_tien, ma_giao_dich, trang_thai_tt) VALUES (7, 6, 'MOMO', 162000.00, 'MOMO-1796719000041-1C60B8', 'DA_THANH_TOAN') ON CONFLICT DO NOTHING;

-- Dữ liệu bảng hoa_don (1 dòng)
INSERT INTO public.hoa_don (id_hoadon, id_thanhtoan, ma_so_thue, ten_cong_ty, email_nhan_hd, ngay_xuat) VALUES (1, 1, '0316888999', 'Công ty TNHH Công Nghệ Phương Nam', 'ketoan@phuongnam.vn', '2026-11-20T17:52:23.666Z') ON CONFLICT DO NOTHING;

-- Đồng bộ lại bộ đếm SEQUENCE (tránh trùng khóa chính khi thêm dữ liệu mới)
SELECT setval(pg_get_serial_sequence('public.dia_diem', 'id_diadiem'), COALESCE((SELECT MAX(id_diadiem) FROM public.dia_diem), 1), (SELECT COUNT(*) > 0 FROM public.dia_diem));
SELECT setval(pg_get_serial_sequence('public.su_kien_dac_quyen', 'id_sukien'), COALESCE((SELECT MAX(id_sukien) FROM public.su_kien_dac_quyen), 1), (SELECT COUNT(*) > 0 FROM public.su_kien_dac_quyen));
SELECT setval(pg_get_serial_sequence('public.tien_ich', 'id_tienich'), COALESCE((SELECT MAX(id_tienich) FROM public.tien_ich), 1), (SELECT COUNT(*) > 0 FROM public.tien_ich));
SELECT setval(pg_get_serial_sequence('public.vai_tro', 'id_vaitro'), COALESCE((SELECT MAX(id_vaitro) FROM public.vai_tro), 1), (SELECT COUNT(*) > 0 FROM public.vai_tro));
SELECT setval(pg_get_serial_sequence('public.nguoi_dung', 'id_nguoidung'), COALESCE((SELECT MAX(id_nguoidung) FROM public.nguoi_dung), 1), (SELECT COUNT(*) > 0 FROM public.nguoi_dung));
SELECT setval(pg_get_serial_sequence('public.ho_so_ncc', 'id_ncc'), COALESCE((SELECT MAX(id_ncc) FROM public.ho_so_ncc), 1), (SELECT COUNT(*) > 0 FROM public.ho_so_ncc));
SELECT setval(pg_get_serial_sequence('public.khach_san', 'id_khachsan'), COALESCE((SELECT MAX(id_khachsan) FROM public.khach_san), 1), (SELECT COUNT(*) > 0 FROM public.khach_san));
SELECT setval(pg_get_serial_sequence('public.danh_gia', 'id_danhgia'), COALESCE((SELECT MAX(id_danhgia) FROM public.danh_gia), 1), (SELECT COUNT(*) > 0 FROM public.danh_gia));
SELECT setval(pg_get_serial_sequence('public.dich_vu', 'id_dichvu'), COALESCE((SELECT MAX(id_dichvu) FROM public.dich_vu), 1), (SELECT COUNT(*) > 0 FROM public.dich_vu));
SELECT setval(pg_get_serial_sequence('public.khuyen_mai', 'id_khuyenmai'), COALESCE((SELECT MAX(id_khuyenmai) FROM public.khuyen_mai), 1), (SELECT COUNT(*) > 0 FROM public.khuyen_mai));
SELECT setval(pg_get_serial_sequence('public.don_dat_phong', 'id_dondat'), COALESCE((SELECT MAX(id_dondat) FROM public.don_dat_phong), 1), (SELECT COUNT(*) > 0 FROM public.don_dat_phong));
SELECT setval(pg_get_serial_sequence('public.loai_phong', 'id_loaiphong'), COALESCE((SELECT MAX(id_loaiphong) FROM public.loai_phong), 1), (SELECT COUNT(*) > 0 FROM public.loai_phong));
SELECT setval(pg_get_serial_sequence('public.phong', 'id_phong'), COALESCE((SELECT MAX(id_phong) FROM public.phong), 1), (SELECT COUNT(*) > 0 FROM public.phong));
SELECT setval(pg_get_serial_sequence('public.thanh_toan', 'id_thanhtoan'), COALESCE((SELECT MAX(id_thanhtoan) FROM public.thanh_toan), 1), (SELECT COUNT(*) > 0 FROM public.thanh_toan));
SELECT setval(pg_get_serial_sequence('public.hoa_don', 'id_hoadon'), COALESCE((SELECT MAX(id_hoadon) FROM public.hoa_don), 1), (SELECT COUNT(*) > 0 FROM public.hoa_don));

COMMIT;

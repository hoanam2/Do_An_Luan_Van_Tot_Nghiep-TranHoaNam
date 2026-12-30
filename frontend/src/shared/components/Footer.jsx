import { Link } from 'react-router-dom';
import { Check, Phone, Smartphone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="site-footer-full">
      {/* Tầng 1 & 2: Nền trắng, 4 cột + dòng bản quyền & mạng xã hội */}
      <div className="footer-top-band">
        <div className="container">
          <div className="footer-4col-grid">
            {/* Cột 1: Hỗ trợ */}
            <div className="footer-clean-col">
              <h4 className="footer-clean-title">Hỗ trợ</h4>
              <ul className="footer-clean-list">
                <li className="footer-clean-hotline">
                  <Phone size={15} />
                  <span>Hotline: 1900 638 838</span>
                </li>
                <li>
                  <a href="mailto:hoanamtran68@gmail.com">
                    Chăm sóc khách hàng: hoanamtran68@gmail.com
                  </a>
                </li>
                <li>
                  <a href="mailto:hoanamtran68@gmail.com?subject=Hợp tác đối tác StayWithUs">
                    Liên hệ hợp tác: hoanamtran68@gmail.com
                  </a>
                </li>
                <li>
                  <Link to="/promotions">Chính sách giải quyết khiếu nại</Link>
                </li>
              </ul>
            </div>

            {/* Cột 2: Giới thiệu */}
            <div className="footer-clean-col">
              <h4 className="footer-clean-title">Giới thiệu</h4>
              <ul className="footer-clean-list">
                <li>
                  <Link to="/">Về StayWithUs</Link>
                </li>
                <li>
                  <Link to="/destinations">Blog du lịch</Link>
                </li>
                <li>
                  <Link to="/promotions">Quy chế hoạt động Website</Link>
                </li>
                <li>
                  <Link to="/flash-sale">Ưu đãi &amp; Flash Sale</Link>
                </li>
                <li>
                  <Link to="/partner">Hợp tác với chúng tôi</Link>
                </li>
              </ul>
            </div>

            {/* Cột 3: Đối tác thanh toán */}
            <div className="footer-clean-col">
              <h4 className="footer-clean-title">Đối tác thanh toán</h4>
              <div className="footer-pay-icons">
                <span className="fpay-badge fpay-vnpay" title="VNPAY-QR">
                  VN
                  <br />
                  PAY
                </span>
                <span className="fpay-badge fpay-momo" title="Ví MoMo">
                  mo
                  <br />
                  mo
                </span>
                <span className="fpay-badge fpay-vietqr" title="Chuyển khoản VietQR">
                  Viet
                  <br />
                  QR
                </span>
                <span className="fpay-badge fpay-mc" title="Mastercard">
                  <span className="fpay-mc-dots">
                    <i className="mc-red" />
                    <i className="mc-amber" />
                  </span>
                </span>
                <span className="fpay-badge fpay-visa" title="VISA">
                  VISA
                </span>
              </div>
            </div>

            {/* Cột 4: Tải ứng dụng & Chứng nhận Bộ Công Thương */}
            <div className="footer-clean-col">
              <h4 className="footer-clean-title">Tải ứng dụng</h4>
              <div className="footer-dl-row">
                <img
                  src="/payment-qr.png"
                  alt="QR StayWithUs"
                  className="footer-dl-qr"
                />
                <div className="footer-store-stack">
                  <a href="#top" className="footer-store-btn">
                    <Smartphone size={15} />
                    <span>
                      <small>Tải về trên</small>
                      <strong>App Store</strong>
                    </span>
                  </a>
                  <a href="#top" className="footer-store-btn">
                    <Smartphone size={15} />
                    <span>
                      <small>Tải nội dung trên</small>
                      <strong>Google Play</strong>
                    </span>
                  </a>
                </div>
              </div>

              <div className="footer-bct-badge" aria-label="Đã đăng ký Bộ Công Thương">
                <span className="bct-circle">
                  <Check size={16} strokeWidth={3.2} />
                </span>
                <span className="bct-texts">
                  <strong>ĐÃ ĐĂNG KÝ</strong>
                  <small>BỘ CÔNG THƯƠNG</small>
                </span>
              </div>
            </div>
          </div>

          {/* Tầng 2: Bản quyền & Mạng xã hội */}
          <div className="footer-mid-bar">
            <div className="footer-mid-links">
              <span>Bản quyền © {new Date().getFullYear()} StayWithUs Vietnam.</span>
              <span>·</span>
              <Link to="/promotions">Điều khoản sử dụng</Link>
              <span>·</span>
              <Link to="/promotions">Quy chế đăng tin</Link>
              <span>·</span>
              <Link to="/destinations">Sơ đồ trang</Link>
            </div>

            <div className="footer-socials" aria-label="Mạng xã hội StayWithUs">
              <a href="https://facebook.com" target="_blank" rel="noreferrer" className="fsoc-btn" aria-label="Facebook">
                f
              </a>
              <a href="https://instagram.com" target="_blank" rel="noreferrer" className="fsoc-btn" aria-label="Instagram">
                IG
              </a>
              <a href="https://tiktok.com" target="_blank" rel="noreferrer" className="fsoc-btn" aria-label="TikTok">
                ♪
              </a>
              <a href="https://youtube.com" target="_blank" rel="noreferrer" className="fsoc-btn" aria-label="YouTube">
                ▶
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Tầng 3: Dải thông tin doanh nghiệp nền xám nhẹ căn giữa */}
      <div className="footer-company-band">
        <div className="container footer-company-inner">
          <div className="footer-company-name">CÔNG TY CỔ PHẦN STAYWITHUS VIỆT NAM</div>
          <p>Trụ sở chính: 180 Cao Lỗ, Phường 4, Quận 8, TP. Hồ Chí Minh, Việt Nam</p>
          <p>
            Người đại diện: Trần Hoa Nam — Chức vụ: Phát triển nền tảng Đặt phòng Khách sạn Thông minh
          </p>
          <p>
            Email hỗ trợ: hoanamtran68@gmail.com · Hotline CSKH 24/7: 1900 638 838 · Chứng nhận giao dịch an toàn SSL
          </p>
        </div>
      </div>
    </footer>
  );
}

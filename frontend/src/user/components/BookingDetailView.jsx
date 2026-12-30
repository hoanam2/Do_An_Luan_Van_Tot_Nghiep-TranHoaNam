import { Link } from 'react-router-dom';
import {
  BedDouble,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Headphones,
  Info,
  MapPin,
  MessageCircle,
  Sparkles,
  Star,
  XCircle,
} from 'lucide-react';
import {
  formatCurrency,
  formatDate,
  formatPaymentMethod,
  getHotelCover,
  getStatusBadge,
} from '../../shared/utils/format';

export default function BookingDetailView({
  booking,
  detailData,
  loadingDetail,
  user,
  onBack,
  onOpenReview,
  onOpenInvoice,
  onCancel,
  onPayNow,
}) {
  if (!booking) return null;

  const st = getStatusBadge(booking.trang_thai_don);
  const pst = getStatusBadge(booking.trang_thai_thanh_toan);
  const isHourly = booking.loai_dat_phong === 'THEO_GIO';
  const isCanceledOrRejected = ['DA_HUY', 'TU_CHOI'].includes(booking.trang_thai_don);
  const canPay =
    ['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(booking.trang_thai_don) &&
    booking.trang_thai_thanh_toan !== 'DA_THANH_TOAN';
  const canCancel = ['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(booking.trang_thai_don);
  const canIssueVat =
    booking.trang_thai_thanh_toan === 'DA_THANH_TOAN' && !isCanceledOrRejected;
  const canReview = Boolean(booking.co_the_danh_gia && !booking.da_danh_gia);

  const hotelName = detailData?.khach_san?.ten_khachsan || booking.ten_khachsan;
  const hotelAddress = detailData?.khach_san?.dia_chi || booking.dia_chi || 'TP. Hồ Chí Minh';
  const roomSummary =
    detailData?.phong?.length > 0
      ? detailData.phong.map((p) => `${p.ten_loaiphong} (P.${p.so_phong})`).join(', ')
      : booking.ten_loaiphong || `${booking.so_phong || 1} phòng lưu trú`;

  const nights = (() => {
    if (isHourly) return 0;
    const s = new Date(`${String(booking.ngay_nhan_phong).slice(0, 10)}T00:00:00Z`);
    const e = new Date(`${String(booking.ngay_tra_phong).slice(0, 10)}T00:00:00Z`);
    return Math.max(1, Math.round((e - s) / 86400000));
  })();

  const serviceTotal = (detailData?.dich_vu || []).reduce(
    (sum, s) => sum + Number(s.thanh_tien || 0),
    0
  );
  const finalTotal = Number(booking.tong_tien || 0);
  const roomRate = Math.max(0, finalTotal - serviceTotal);
  const hasInvoice = Boolean((detailData?.thanh_toan || []).some((p) => p.hoa_don));

  const checkInText = isHourly
    ? `${booking.gio_nhan_phong || '09:00'}, ${formatDate(booking.ngay_nhan_phong)}`
    : `14:00, ${formatDate(booking.ngay_nhan_phong)}`;
  const checkOutText = isHourly
    ? `${booking.gio_tra_phong || '11:00'}, ${formatDate(booking.ngay_nhan_phong)}`
    : `12:00, ${formatDate(booking.ngay_tra_phong)}`;

  const bannerTone = isCanceledOrRejected
    ? 'mbd-banner-danger'
    : booking.trang_thai_don === 'CHO_XAC_NHAN'
    ? 'mbd-banner-warn'
    : 'mbd-banner-success';

  const bannerSubtitle = isCanceledOrRejected
    ? booking.can_hoan_tien
      ? 'Đơn đã hủy · Khoản thanh toán đang ở danh sách chờ hoàn tiền.'
      : 'Đơn đặt phòng này đã hủy.'
    : canReview
    ? 'Trải nghiệm lưu trú của bạn thế nào?'
    : booking.da_danh_gia
    ? 'Cảm ơn bạn đã gửi đánh giá cho khách sạn!'
    : canPay
    ? 'Vui lòng hoàn tất thanh toán hoặc thanh toán tại quầy khi nhận phòng.'
    : 'Đơn đặt phòng của bạn đã được xác nhận.';

  return (
    <div className="mbd-wrap">
      <button type="button" className="mbd-back-btn" onClick={onBack}>
        <ChevronLeft size={17} /> Đơn đặt phòng của tôi
      </button>

      {/* 1. Banner trạng thái đầu trang giống Hình 2 */}
      <div className={`mbd-status-banner ${bannerTone}`}>
        <div className="mbd-banner-left">
          <div className="mbd-banner-icon">
            {isCanceledOrRejected ? <XCircle size={22} /> : <CheckCircle2 size={22} />}
          </div>
          <div>
            <div className="mbd-banner-title">{st.label}</div>
            <div className="mbd-banner-sub">{bannerSubtitle}</div>
          </div>
        </div>

        <div className="mbd-banner-actions">
          {canReview && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenReview(booking)}>
              <Star size={14} /> Đánh giá
            </button>
          )}
          {canPay && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onPayNow(booking)}>
              <CreditCard size={14} /> Thanh toán
            </button>
          )}
        </div>
      </div>

      {/* 2. Thẻ "Lựa chọn của bạn" (Your choice) */}
      <section className="mbd-card">
        <h3 className="mbd-card-title">Lựa chọn của bạn</h3>
        <div className="mbd-choice-top">
          <img src={getHotelCover(booking.id_khachsan)} alt={hotelName} className="mbd-choice-img" />
          <div className="mbd-choice-info">
            <Link to={`/hotels/${booking.id_khachsan}`} className="mbd-choice-hotel">
              <Building2 size={14} /> {hotelName}
            </Link>
            <div className="mbd-choice-line">
              <BedDouble size={14} /> {roomSummary}
            </div>
            <div className="mbd-choice-line">
              <MapPin size={14} /> {hotelAddress}
            </div>
          </div>
        </div>

        <div className="mbd-time-strip">
          <div className="mbd-dur-box">
            <Sparkles size={13} className="mbd-dur-spark" />
            <Clock size={20} />
            <strong>{isHourly ? `${booking.so_gio || 2} giờ` : `${nights} đêm`}</strong>
          </div>
          <div className="mbd-date-box">
            <span className="mbd-date-lbl">Nhận phòng</span>
            <strong>{checkInText}</strong>
          </div>
          <span className="mbd-date-dash">—</span>
          <div className="mbd-date-box">
            <span className="mbd-date-lbl">Trả phòng</span>
            <strong>{checkOutText}</strong>
          </div>
        </div>
      </section>

      {/* 3. Thẻ "Thông tin nhận phòng" (Check-in information) */}
      <section className="mbd-card">
        <div className="mbd-card-head-row">
          <h3 className="mbd-card-title" style={{ marginBottom: 0 }}>
            Thông tin nhận phòng
          </h3>
          <span className="mb-code-pill">Mã đặt phòng: #{booking.id_dondat}</span>
        </div>
        <div className="mbd-kv-list">
          <div className="mbd-kv-row">
            <span>Họ và tên</span>
            <strong>{detailData?.khach_hang?.ho_ten || user?.ho_ten || '—'}</strong>
          </div>
          <div className="mbd-kv-row">
            <span>Email nhận xác nhận</span>
            <strong>{detailData?.khach_hang?.email || user?.email || '—'}</strong>
          </div>
          <div className="mbd-kv-row">
            <span>Số điện thoại</span>
            <strong>{detailData?.khach_hang?.sdt || user?.sdt || 'Chưa cập nhật'}</strong>
          </div>
        </div>
      </section>

      {/* 4. Thẻ "Chi tiết thanh toán" (Payment details) */}
      <section className="mbd-card">
        <div className="mbd-card-head-row">
          <h3 className="mbd-card-title" style={{ marginBottom: 0 }}>
            Chi tiết thanh toán
          </h3>
          <div className="mb-pay-status">
            {booking.phuong_thuc_thanh_toan && (
              <span className="mb-pay-method-pill">
                {formatPaymentMethod(booking.phuong_thuc_thanh_toan)}
              </span>
            )}
            <span
              className={
                booking.trang_thai_thanh_toan === 'DA_THANH_TOAN' ? 'mb-paid-txt' : 'mb-unpaid-txt'
              }
            >
              {booking.can_hoan_tien ? 'Chờ hoàn tiền' : pst.label}
            </span>
          </div>
        </div>

        <div className="mbd-kv-list">
          <div className="mbd-kv-row">
            <span>Giá phòng</span>
            <strong>{formatCurrency(roomRate)}</strong>
          </div>
          {detailData?.khuyen_mai && (
            <div className="mbd-kv-row">
              <span>Mã ưu đãi ({detailData.khuyen_mai.ma_voucher})</span>
              <strong style={{ color: '#16a34a' }}>Đã áp dụng</strong>
            </div>
          )}
          <div className="mbd-kv-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#0f766e' }}>
              Phí dịch vụ <Info size={13} color="#0f766e" />
            </span>
            <strong>+{formatCurrency(serviceTotal)}</strong>
          </div>
          <div className="co-price-divider" />
          <div className="mbd-kv-row mbd-total-row">
            <span>Tổng thanh toán</span>
            <strong>{formatCurrency(finalTotal)}</strong>
          </div>
        </div>
        {loadingDetail && (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
            Đang tải chi tiết giao dịch...
          </div>
        )}
      </section>

      {/* 5. Thẻ "Yêu cầu xuất hóa đơn VAT" (giống Hình 3) */}
      {canIssueVat && (
        <button
          type="button"
          className="mbd-card mbd-action-card"
          onClick={() => onOpenInvoice(booking)}
        >
          <div>
            <div className="mbd-card-title" style={{ marginBottom: 4 }}>
              Yêu cầu xuất hóa đơn điện tử VAT
            </div>
            <div style={{ fontSize: 13, color: '#0f766e', fontWeight: 600 }}>
              {hasInvoice ? 'Đã xuất hóa đơn VAT' : 'Nhấn để nhập thông tin xuất hóa đơn'}
            </div>
          </div>
          <ChevronRight size={18} color="#0f766e" />
        </button>
      )}

      {/* 6. Thẻ "Bạn cần hỗ trợ?" (giống Hình 3) */}
      <section className="mbd-card">
        <h3 className="mbd-card-title">Bạn cần hỗ trợ?</h3>
        <div className="mbd-support-list">
          <Link to={`/hotels/${booking.id_khachsan}`} className="mbd-support-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <MessageCircle size={17} color="#0f766e" /> Xem trang khách sạn & liên hệ
            </span>
            <ChevronRight size={16} color="#94a3b8" />
          </Link>
          <a
            href={`mailto:hoanamtran68@gmail.com?subject=Hỗ trợ đơn đặt phòng #${booking.id_dondat}`}
            className="mbd-support-row"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <Headphones size={17} color="#0284c7" /> Liên hệ bộ phận CSKH StayWithUs
            </span>
            <ChevronRight size={16} color="#94a3b8" />
          </a>
        </div>
      </section>

      {/* 7. Thẻ "Chính sách hủy phòng" (giống Hình 3) */}
      <section className="mbd-card">
        <div className="mbd-card-head-row">
          <h3 className="mbd-card-title" style={{ marginBottom: 0 }}>
            Chính sách hủy phòng
          </h3>
          {canCancel && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ color: '#dc2626', borderColor: '#fecaca' }}
              onClick={() => onCancel(booking)}
            >
              <XCircle size={14} /> Hủy đơn đặt phòng
            </button>
          )}
        </div>
        <p style={{ fontSize: 13.5, color: '#334155', marginTop: 10, lineHeight: 1.6 }}>
          Hủy miễn phí trước thời điểm nhận phòng (<strong>{checkInText}</strong>). Với các đơn đã
          thanh toán trực tuyến, khoản tiền sẽ được chuyển sang danh sách <strong>Chờ hoàn tiền</strong>{' '}
          để Nhà cung cấp và Ban quản trị StayWithUs xử lý hoàn trả.
        </p>
      </section>
    </div>
  );
}

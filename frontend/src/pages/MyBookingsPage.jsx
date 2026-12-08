import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BedDouble,
  Building2,
  CreditCard,
  FileText,
  Hourglass,
  Star,
  XCircle,
} from 'lucide-react';
import { getErrorMessage } from '../api/client';
import AccountSidebar from '../components/AccountSidebar';
import BookingDetailView from '../components/BookingDetailView';
import BookingReviewModal from '../components/BookingReviewModal';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { validateVatInvoiceForm } from '../validators/booking.validator';
import {
  cancelMyBooking,
  createHotelReview,
  createVatInvoice,
  fetchBookingDetail,
  fetchBookingPayments,
  fetchMyBookings,
} from '../services/booking.service';
import {
  formatCurrency,
  formatDayMonth,
  formatPaymentMethod,
  getHotelCover,
  getStatusBadge,
} from '../utils/format';

export default function MyBookingsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const confirm = useConfirm();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(() => location.state?.paymentSuccess || '');

  // Xem chi tiết đơn (mở ngay cột phải giống Hình 2 & 3)
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Modal hóa đơn VAT
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [invoiceForm, setInvoiceForm] = useState({
    ma_so_thue: '',
    ten_cong_ty: '',
    email_nhan_hd: '',
  });

  // Modal đánh giá (giống Hình 1)
  const [reviewModal, setReviewModal] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const openBookingDetail = async (booking) => {
    setSelectedBooking(booking);
    setDetailData(null);
    setLoadingDetail(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      const data = await fetchBookingDetail(booking.id_dondat);
      setDetailData(data || null);
    } catch {
      // Vẫn hiển thị được dữ liệu tóm tắt từ booking
    } finally {
      setLoadingDetail(false);
    }
  };

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchMyBookings(30);
      setBookings(list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (booking) => {
    const isAlreadyPaid = booking.trang_thai_thanh_toan === 'DA_THANH_TOAN';
    const confirmMsg = isAlreadyPaid
      ? `Đơn #${booking.id_dondat} đã được thanh toán (${formatCurrency(
          booking.tong_tien
        )}). Khi hủy đơn, giao dịch sẽ được chuyển sang danh sách Chờ hoàn tiền từ Nhà cung cấp / Quản trị viên. Xác nhận hủy đơn?`
      : `Xác nhận hủy đơn đặt phòng #${booking.id_dondat}?`;

    const ok = await confirm({
      title: 'Xác nhận hủy đơn đặt phòng',
      message: confirmMsg,
      confirmText: 'Có, hủy đơn',
      danger: true,
    });
    if (!ok) return;
    setError('');
    setSuccess('');
    try {
      const res = await cancelMyBooking(booking.id_dondat);
      const msg = res?.message || `Đã hủy đơn đặt phòng #${booking.id_dondat}.`;
      setSuccess(msg);
      toast.success(msg);
      loadBookings();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const openInvoiceModal = async (booking) => {
    setError('');
    try {
      const paymentsList = await fetchBookingPayments(booking.id_dondat);
      const paid = paymentsList.find((p) => p.trang_thai_tt === 'DA_THANH_TOAN');
      if (!paid) {
        setError('Đơn đặt phòng chưa có giao dịch thanh toán hoàn tất.');
        return;
      }
      if (paid.hoa_don) {
        setSuccess(
          `Đơn #${booking.id_dondat} đã xuất hóa đơn VAT #${paid.hoa_don.id_hoadon} (${paid.hoa_don.ten_cong_ty} - MST: ${paid.hoa_don.ma_so_thue}).`
        );
        return;
      }
      setInvoiceModal({ bookingId: booking.id_dondat, paymentId: paid.id_thanhtoan });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleIssueInvoice = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const check = validateVatInvoiceForm(invoiceForm);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    try {
      const res = await createVatInvoice(invoiceModal.paymentId, invoiceForm);
      setInvoiceModal(null);
      setInvoiceForm({ ma_so_thue: '', ten_cong_ty: '', email_nhan_hd: '' });
      const msg = `Đã xuất hóa đơn VAT #${res?.data?.id_hoadon} thành công!`;
      setSuccess(msg);
      toast.success(msg);
      loadBookings();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSubmitReview = async ({ so_sao, noi_dung }) => {
    if (!reviewModal) return;
    setError('');
    setSuccess('');
    setSubmittingReview(true);
    try {
      await createHotelReview({
        id_khachsan: reviewModal.id_khachsan,
        so_sao: Number(so_sao),
        noi_dung,
      });
      const reviewedName = reviewModal.ten_khachsan;
      const reviewedId = reviewModal.id_dondat;
      setReviewModal(null);
      const msg = `Cảm ơn bạn đã gửi đánh giá cho "${reviewedName}"!`;
      setSuccess(msg);
      toast.success(msg);
      await loadBookings();
      if (selectedBooking && selectedBooking.id_dondat === reviewedId) {
        setSelectedBooking((prev) => (prev ? { ...prev, da_danh_gia: true, co_the_danh_gia: false } : prev));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleComingSoon = (msg) => {
    setError('');
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 3500);
  };

  const getFooterNote = (b) => {
    if (b.trang_thai_don === 'DA_HUY') {
      if (b.trang_thai_thanh_toan === 'DA_HOAN_TIEN') {
        return 'Đơn đặt phòng đã hủy và khoản thanh toán đã được hoàn trả.';
      }
      if (b.can_hoan_tien || b.trang_thai_thanh_toan === 'DA_THANH_TOAN') {
        return 'Đơn đặt phòng đã hủy · Khoản thanh toán đang ở danh sách chờ hoàn tiền.';
      }
      return 'Đơn đặt phòng đã được hủy theo yêu cầu.';
    }
    if (b.trang_thai_don === 'TU_CHOI') {
      return 'Đơn đặt phòng không được khách sạn tiếp nhận.';
    }
    if (b.co_the_danh_gia && !b.da_danh_gia) {
      return 'Trải nghiệm lưu trú của bạn thế nào?';
    }
    if (b.trang_thai_don === 'HOAN_THANH' || b.da_danh_gia) {
      return 'Đơn đặt phòng đã hoàn tất, cảm ơn bạn đã lựa chọn StayWithUs!';
    }
    if (b.trang_thai_thanh_toan !== 'DA_THANH_TOAN') {
      return 'Vui lòng hoàn tất thanh toán trực tuyến hoặc thanh toán tại quầy lễ tân khi nhận phòng.';
    }
    return 'Đơn đặt phòng đã được xác nhận thanh toán. Chúc bạn có kỳ lưu trú tuyệt vời!';
  };

  return (
    <div className="container section">
      <div className="mb-layout">
        {/* CỘT TRÁI: SIDEBAR TÀI KHOẢN STICKY GIỐNG HÌNH 3 */}
        <AccountSidebar onComingSoon={handleComingSoon} />

        {/* CỘT PHẢI: DANH SÁCH THẺ ĐƠN HOẶC CHI TIẾT ĐƠN ĐẶT PHÒNG */}
        <div className="mb-content">
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {selectedBooking ? (
            <BookingDetailView
              booking={selectedBooking}
              detailData={detailData}
              loadingDetail={loadingDetail}
              user={user}
              onBack={() => {
                setSelectedBooking(null);
                setDetailData(null);
              }}
              onOpenReview={(b) => setReviewModal(b)}
              onOpenInvoice={(b) => openInvoiceModal(b)}
              onCancel={async (b) => {
                await handleCancel(b);
                setSelectedBooking(null);
              }}
              onPayNow={(b) => navigate(`/checkout?bookingId=${b.id_dondat}`)}
            />
          ) : (
            <>
              <h1 className="mb-page-title">Đơn đặt phòng của tôi</h1>

              {loading ? (
            <div className="mb-card" style={{ color: 'var(--text-muted)' }}>
              Đang tải danh sách đơn đặt phòng...
            </div>
          ) : bookings.length === 0 ? (
            <div className="mb-card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ color: 'var(--text-muted)', marginBottom: 14 }}>
                Bạn chưa có đơn đặt phòng nào.
              </p>
              <Link to="/" className="btn btn-primary btn-sm">
                Khám phá khách sạn ngay
              </Link>
            </div>
          ) : (
            <div className="mb-cards-list">
              {bookings.map((b) => {
                const st = getStatusBadge(b.trang_thai_don);
                const pst = getStatusBadge(b.trang_thai_thanh_toan);
                const isHourly = b.loai_dat_phong === 'THEO_GIO';
                const isCanceledOrRejected = ['DA_HUY', 'TU_CHOI'].includes(b.trang_thai_don);
                const canPay =
                  ['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(b.trang_thai_don) &&
                  b.trang_thai_thanh_toan !== 'DA_THANH_TOAN';
                const canCancel = ['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(b.trang_thai_don);
                const canIssueVat =
                  b.trang_thai_thanh_toan === 'DA_THANH_TOAN' && !isCanceledOrRejected;
                const canReview = Boolean(b.co_the_danh_gia && !b.da_danh_gia);

                const stayLabel = isHourly
                  ? `Theo giờ | ${b.gio_nhan_phong || '09:00'} - ${b.gio_tra_phong || '11:00'}, ${formatDayMonth(
                      b.ngay_nhan_phong
                    )}`
                  : `Qua đêm | ${formatDayMonth(b.ngay_nhan_phong)} → ${formatDayMonth(
                      b.ngay_tra_phong
                    )}`;

                return (
                  <article className="mb-card" key={b.id_dondat}>
                    {/* Hàng trên cùng: Mã đặt phòng + Trạng thái */}
                    <div className="mb-card-head">
                      <span className="mb-code-pill">Mã đặt phòng: #{b.id_dondat}</span>
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </div>

                    {/* Khối giữa nền xám nhạt: Ảnh + Thông tin lưu trú | Tổng tiền + Thanh toán + Chi tiết */}
                    <div className="mb-card-body">
                      <div className="mb-card-left">
                        <img
                          src={getHotelCover(b.id_khachsan)}
                          alt={b.ten_khachsan}
                          className="mb-thumb"
                        />
                        <div className="mb-info-lines">
                          <div className="mb-stay-line">
                            <Hourglass size={14} />
                            <span>{stayLabel}</span>
                          </div>
                          <div className="mb-room-line">
                            <BedDouble size={14} />
                            <span>
                              {b.ten_loaiphong || `${b.so_phong || 1} phòng lưu trú`}
                            </span>
                          </div>
                          <div className="mb-hotel-line">
                            <Building2 size={14} />
                            <span>{b.ten_khachsan}</span>
                          </div>
                        </div>
                      </div>

                      <div className="mb-card-right">
                        <div className="mb-price">{formatCurrency(b.tong_tien)}</div>
                        <div className="mb-pay-status">
                          {b.phuong_thuc_thanh_toan && (
                            <span className="mb-pay-method-pill">
                              {formatPaymentMethod(b.phuong_thuc_thanh_toan)}
                            </span>
                          )}
                          <span className={b.trang_thai_thanh_toan === 'DA_THANH_TOAN' ? 'mb-paid-txt' : 'mb-unpaid-txt'}>
                            {b.can_hoan_tien ? 'Chờ hoàn tiền' : pst.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="mb-details-link"
                          onClick={() => openBookingDetail(b)}
                        >
                          Chi tiết
                        </button>
                      </div>
                    </div>

                    {/* Hàng chân thẻ: Ghi chú trạng thái + Các nút thao tác */}
                    <div className="mb-card-foot">
                      <span className="mb-foot-note">{getFooterNote(b)}</span>
                      <div className="mb-foot-actions">
                        {canIssueVat && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openInvoiceModal(b)}
                          >
                            <FileText size={14} /> Hóa đơn VAT
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ color: '#dc2626', borderColor: '#fecaca' }}
                            onClick={() => handleCancel(b)}
                          >
                            <XCircle size={14} /> Hủy đơn
                          </button>
                        )}
                        {canPay && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => navigate(`/checkout?bookingId=${b.id_dondat}`)}
                          >
                            <CreditCard size={14} />{' '}
                            {b.phuong_thuc_thanh_toan === 'TIEN_MAT'
                              ? 'Thanh toán Online'
                              : 'Thanh toán'}
                          </button>
                        )}
                        {canReview && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ minWidth: 112 }}
                            onClick={() => setReviewModal(b)}
                          >
                            <Star size={14} /> Đánh giá
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
            </>
          )}
        </div>
      </div>

      {/* Modal Xuất Hóa đơn VAT */}
      {invoiceModal && (
        <div className="modal-backdrop" onClick={() => setInvoiceModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 14 }}>
              Xuất hóa đơn VAT (Đơn #{invoiceModal.bookingId})
            </h2>
            <form
              onSubmit={handleIssueInvoice}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div className="field">
                <label>Tên công ty / Đơn vị</label>
                <input
                  className="input"
                  required
                  value={invoiceForm.ten_cong_ty}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, ten_cong_ty: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Mã số thuế</label>
                <input
                  className="input"
                  required
                  value={invoiceForm.ma_so_thue}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, ma_so_thue: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Email nhận hóa đơn điện tử</label>
                <input
                  type="email"
                  className="input"
                  required
                  value={invoiceForm.email_nhan_hd}
                  onChange={(e) =>
                    setInvoiceForm({ ...invoiceForm, email_nhan_hd: e.target.value })
                  }
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setInvoiceModal(null)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Xuất hóa đơn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Đánh giá khách sạn 3 tiêu chí (giống Hình 1) */}
      <BookingReviewModal
        booking={reviewModal}
        submitting={submittingReview}
        onClose={() => setReviewModal(null)}
        onSubmit={handleSubmitReview}
      />
    </div>
  );
}

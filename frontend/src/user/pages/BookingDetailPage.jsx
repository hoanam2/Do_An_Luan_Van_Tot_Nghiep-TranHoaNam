import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { getErrorMessage } from '../../shared/api/client';
import { useAuth } from '../../shared/context/AuthContext';
import { useConfirm } from '../../shared/context/ConfirmContext';
import { formatCurrency } from '../../shared/utils/format';
import BookingDetailView from '../components/BookingDetailView';
import BookingReviewModal from '../components/BookingReviewModal';
import { validateVatInvoiceForm } from '../validators/booking.validator.js';
import {
  cancelMyBooking,
  createHotelReview,
  createVatInvoice,
  fetchBookingDetail,
  fetchBookingPayments,
} from '../services/booking.service.js';

export default function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const confirm = useConfirm();

  const [detailData, setDetailData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal hóa đơn VAT
  const [invoiceModal, setInvoiceModal] = useState(null);
  const [invoiceForm, setInvoiceForm] = useState({
    ma_so_thue: '',
    ten_cong_ty: '',
    email_nhan_hd: user?.email || '',
  });

  // Modal đánh giá khách sạn
  const [reviewModal, setReviewModal] = useState(null);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  useEffect(() => {
    if (location.state?.paymentSuccess) {
      toast.success(location.state.paymentSuccess);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchBookingDetail(id);
      setDetailData(data || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const normalizedBooking = detailData
    ? {
        ...detailData,
        id_khachsan: detailData.khach_san?.id_khachsan || detailData.id_khachsan,
        ten_khachsan: detailData.khach_san?.ten_khachsan || '',
        dia_chi: detailData.khach_san?.dia_chi || '',
        ten_loaiphong: detailData.phong?.[0]?.ten_loaiphong || '',
        so_phong: detailData.phong?.length || 1,
        co_the_danh_gia: detailData.trang_thai_don === 'HOAN_THANH' && !hasReviewed,
        da_danh_gia: hasReviewed,
      }
    : null;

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
    try {
      const res = await cancelMyBooking(booking.id_dondat);
      toast.success(res?.message || `Đã hủy đơn đặt phòng #${booking.id_dondat}.`);
      await loadDetail();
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
        toast.info(
          `Đơn #${booking.id_dondat} đã xuất hóa đơn VAT #${paid.hoa_don.id_hoadon} (${paid.hoa_don.ten_cong_ty} - MST: ${paid.hoa_don.ma_so_thue}).`
        );
        return;
      }
      setInvoiceForm((prev) => ({
        ...prev,
        email_nhan_hd: prev.email_nhan_hd || user?.email || '',
      }));
      setInvoiceModal({ bookingId: booking.id_dondat, paymentId: paid.id_thanhtoan });
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleIssueInvoice = async (e) => {
    e.preventDefault();
    setError('');
    const check = validateVatInvoiceForm(invoiceForm);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    try {
      const res = await createVatInvoice(invoiceModal.paymentId, invoiceForm);
      setInvoiceModal(null);
      setInvoiceForm({ ma_so_thue: '', ten_cong_ty: '', email_nhan_hd: user?.email || '' });
      toast.success(`Đã xuất hóa đơn VAT #${res?.data?.id_hoadon} thành công!`);
      await loadDetail();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSubmitReview = async ({ so_sao, noi_dung }) => {
    if (!reviewModal) return;
    setError('');
    setSubmittingReview(true);
    try {
      await createHotelReview({
        id_khachsan: reviewModal.id_khachsan,
        so_sao: Number(so_sao),
        noi_dung,
      });
      const reviewedName = reviewModal.ten_khachsan;
      setReviewModal(null);
      setHasReviewed(true);
      toast.success(`Cảm ơn bạn đã gửi đánh giá cho "${reviewedName}"!`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="checkout-page-wrap">
      <div className="container" style={{ maxWidth: 820 }}>
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="card" style={{ padding: 28, color: 'var(--text-muted)' }}>
            Đang tải chi tiết đơn đặt phòng #{id}...
          </div>
        ) : !normalizedBooking ? (
          <div className="card" style={{ padding: 32, textAlign: 'center' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
              Không tìm thấy thông tin đơn đặt phòng #{id}.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <Link to="/" className="btn btn-outline btn-sm">
                <ArrowLeft size={15} /> Về trang chủ
              </Link>
              <Link to="/my-bookings" className="btn btn-primary btn-sm">
                Đơn đặt phòng của tôi
              </Link>
            </div>
          </div>
        ) : (
          <BookingDetailView
            booking={normalizedBooking}
            detailData={detailData}
            loadingDetail={false}
            user={user}
            onBack={() => navigate('/my-bookings')}
            onOpenReview={(b) => setReviewModal(b)}
            onOpenInvoice={(b) => openInvoiceModal(b)}
            onCancel={handleCancel}
            onPayNow={(b) => navigate(`/checkout?bookingId=${b.id_dondat}`)}
          />
        )}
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

      {/* Modal Đánh giá khách sạn */}
      <BookingReviewModal
        booking={reviewModal}
        submitting={submittingReview}
        onClose={() => setReviewModal(null)}
        onSubmit={handleSubmitReview}
      />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Home, Receipt, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { formatCurrency } from '../../shared/utils/format';

/**
 * Trang tiếp nhận kết quả trả về từ cổng thanh toán VNPAY Sandbox (/payment/vnpay-return).
 * - Gửi toàn bộ tham số vnp_* về Backend để xác thực chữ ký HMAC-SHA512.
 * - Thành công (00) -> hiển thị xác nhận & tự xuất hóa đơn VAT (nếu khách có yêu cầu).
 * - Hủy / Hết hạn 15 phút / Thất bại -> thông báo & chuyển sang trang Chi tiết đặt phòng đã hủy.
 */
export default function VnpayReturnPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState(null);
  const [vatIssued, setVatIssued] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const verifyReturn = async () => {
      if (!location.search || !location.search.includes('vnp_')) {
        setError('Thiếu thông tin giao dịch trả về từ cổng thanh toán VNPAY.');
        setLoading(false);
        return;
      }

      try {
        const res = await apiClient.get(`/payments/vnpay/return${location.search}`);
        if (!active) return;

        const data = res.data?.data || {};
        setResult(data);

        if (data.paid) {
          sessionStorage.removeItem('smartstay_copied_voucher');

          // Tự động xuất hóa đơn VAT nếu trước khi chuyển sang VNPAY khách có tick yêu cầu VAT
          const rawVat = sessionStorage.getItem('smartstay_pending_vat_invoice');
          if (rawVat && data.id_thanhtoan) {
            try {
              const vat = JSON.parse(rawVat);
              if (Number(vat.bookingId) === Number(data.id_dondat)) {
                await apiClient.post(`/payments/${data.id_thanhtoan}/invoice`, {
                  ten_cong_ty: vat.ten_cong_ty,
                  ma_so_thue: vat.ma_so_thue,
                  email_nhan_hd: vat.email_nhan_hd,
                });
                if (active) setVatIssued(true);
              }
            } catch {
              // Không chặn luồng thành công nếu hóa đơn VAT gặp lỗi phụ
            } finally {
              sessionStorage.removeItem('smartstay_pending_vat_invoice');
            }
          }
          toast.success(data.message || `Thanh toán VNPAY thành công cho đơn #${data.id_dondat}!`);
        } else {
          sessionStorage.removeItem('smartstay_pending_vat_invoice');
          toast.warning(
            data.message ||
              `Giao dịch VNPAY chưa hoàn tất — đơn #${data.id_dondat || ''} đã tự động hủy.`
          );
          if (data.id_dondat) {
            navigate(`/bookings/${data.id_dondat}`, { replace: true });
          }
        }
      } catch (err) {
        if (!active) return;
        setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };

    verifyReturn();
    return () => {
      active = false;
    };
  }, [location.search, navigate]);

  return (
    <div className="container section" style={{ maxWidth: 560, paddingTop: 48, paddingBottom: 64 }}>
      <div className="card" style={{ textAlign: 'center', padding: '32px 28px' }}>
        {loading ? (
          <>
            <div style={{ display: 'inline-flex', padding: 14, borderRadius: 999, background: '#eff6ff', color: 'var(--primary)', marginBottom: 14 }}>
              <ShieldCheck size={34} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>
              Đang xác thực giao dịch VNPAY...
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>
              Hệ thống đang kiểm tra chữ ký bảo mật HMAC-SHA512 từ cổng thanh toán VNPAY Sandbox.
            </p>
          </>
        ) : error ? (
          <>
            <div style={{ display: 'inline-flex', padding: 14, borderRadius: 999, background: '#fef2f2', color: '#dc2626', marginBottom: 14 }}>
              <AlertTriangle size={34} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8, color: '#dc2626' }}>
              Không thể xác thực giao dịch
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20 }}>{error}</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/" className="btn btn-outline">
                <Home size={15} /> Về trang chủ
              </Link>
              <Link to="/my-bookings" className="btn btn-primary">
                <Receipt size={15} /> Đơn đặt phòng của tôi
              </Link>
            </div>
          </>
        ) : result?.paid ? (
          <>
            <div className="co-success-icon" style={{ margin: '0 auto 14px' }}>
              <CheckCircle2 size={36} />
            </div>
            <h2 className="co-success-title">Thanh toán VNPAY thành công!</h2>
            <p className="co-success-sub">
              Đơn đặt phòng <strong>#{result.id_dondat}</strong> đã được xác thực qua VNPAY Sandbox
              và giữ phòng ngay lập tức.
              {vatIssued ? ' Hóa đơn VAT đã được xuất và gửi về email của bạn.' : ''}
            </p>

            <div className="co-success-summary" style={{ textAlign: 'left' }}>
              <div className="co-success-row">
                <span>Mã đơn đặt phòng</span>
                <strong>#{result.id_dondat}</strong>
              </div>
              <div className="co-success-row">
                <span>Khách sạn</span>
                <strong>{result.hotel_name || 'Khách sạn'}</strong>
              </div>
              <div className="co-success-row">
                <span>Mã tham chiếu</span>
                <code>{result.ma_giao_dich}</code>
              </div>
              {result.vnp_transaction_no && (
                <div className="co-success-row">
                  <span>Mã giao dịch VNPAY</span>
                  <code>{result.vnp_transaction_no}</code>
                </div>
              )}
              <div className="co-success-row co-success-row-total">
                <span>Số tiền đã thanh toán</span>
                <strong>{formatCurrency(result.amount || 0)}</strong>
              </div>
            </div>

            <div className="co-success-actions">
              <button type="button" className="btn btn-outline" onClick={() => navigate('/')}>
                Quay về trang chủ
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate(`/bookings/${result.id_dondat}`)}
              >
                Xem chi tiết đơn
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'inline-flex', padding: 14, borderRadius: 999, background: '#fffbeb', color: '#d97706', marginBottom: 14 }}>
              <AlertTriangle size={34} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>
              Giao dịch chưa hoàn tất
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20 }}>
              {result?.message || 'Đơn đặt phòng đã được tự động hủy.'}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/" className="btn btn-outline">
                Quay về trang chủ
              </Link>
              {result?.id_dondat && (
                <Link to={`/bookings/${result.id_dondat}`} className="btn btn-primary">
                  Xem chi tiết đơn
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

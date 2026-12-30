import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatCurrency } from '../../shared/utils/format';

const PAYMENT_TIMEOUT_SECONDS = 15 * 60; // 15 phút

const formatCountdown = (totalSeconds) => {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

/**
 * Popup phiên thanh toán trực tuyến có hiệu lực 15 phút.
 * - Với VNPAY Sandbox: chuyển hướng sang cổng thanh toán VNPAY thật (xác thực HMAC-SHA512 khi quay về).
 * - Hết 15 phút hoặc bấm Quay lại / Thoát ra -> hủy đơn đặt phòng & chuyển sang trang Chi tiết đặt phòng.
 */
export default function OnlinePaymentModal({
  session,
  processing,
  onConfirmPaid,
  onCancelExit,
  onTimeoutCancel,
}) {
  const [remaining, setRemaining] = useState(PAYMENT_TIMEOUT_SECONDS);
  const [copiedText, setCopiedText] = useState('');
  const settledRef = useRef(false);

  useEffect(() => {
    if (!session) return undefined;
    settledRef.current = false;
    setRemaining(PAYMENT_TIMEOUT_SECONDS);

    const timer = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session?.bookingId, session?.paymentId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!session || remaining > 0 || settledRef.current) return;
    settledRef.current = true;
    onTimeoutCancel?.(session);
  }, [remaining, session, onTimeoutCancel]);

  useEffect(() => {
    if (!session) return undefined;
    const handleBeforeUnload = (e) => {
      if (!settledRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (!settledRef.current) {
        settledRef.current = true;
        onCancelExit?.(session, { silentRedirect: true });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.bookingId]);

  if (!session) return null;

  const isUrgent = remaining <= 180;
  const isVnpayRedirect = Boolean(session.vnpayUrl);
  const showQr = !isVnpayRedirect && ['CHUYEN_KHOAN', 'MOMO'].includes(session.payMethod);

  const handleCopy = (val) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedText(val);
    setTimeout(() => setCopiedText(''), 1600);
  };

  const handleExitClick = () => {
    if (processing || settledRef.current) return;
    settledRef.current = true;
    onCancelExit?.(session);
  };

  const handleGoVnpay = () => {
    if (!session.vnpayUrl || settledRef.current) return;
    settledRef.current = true; // Không hủy đơn khi chuyển hướng hợp lệ sang VNPAY
    window.location.href = session.vnpayUrl;
  };

  const handlePaidClick = async () => {
    if (processing || settledRef.current) return;
    settledRef.current = true;
    const ok = await onConfirmPaid?.(session);
    if (!ok) {
      settledRef.current = false;
    }
  };

  return (
    <div className="modal-backdrop" onClick={handleExitClick} style={{ zIndex: 1300 }}>
      <div
        className="modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 480, width: '92%', padding: '22px 24px' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} color="var(--primary)" />
            <h3 style={{ fontSize: 17.5, fontWeight: 800, margin: 0, color: '#0f172a' }}>
              {isVnpayRedirect ? 'Thanh toán qua cổng VNPAY Sandbox' : 'Hoàn tất thanh toán online'}
            </h3>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleExitClick}
            disabled={processing}
            title="Thoát ra sẽ hủy đơn đặt phòng này"
          >
            <X size={15} />
          </button>
        </div>

        {/* Đồng hồ đếm ngược 15 phút */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: 12,
            background: isUrgent ? '#fef2f2' : '#eff6ff',
            border: `1.5px solid ${isUrgent ? '#fca5a5' : '#bfdbfe'}`,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 13,
              fontWeight: 700,
              color: isUrgent ? '#b91c1c' : '#1d4ed8',
            }}
          >
            <Clock size={16} />
            <span>Thời gian thanh toán còn lại</span>
          </div>
          <strong
            style={{
              fontSize: 18,
              fontWeight: 800,
              fontVariantNumeric: 'tabular-nums',
              color: isUrgent ? '#dc2626' : '#1d4ed8',
            }}
          >
            {formatCountdown(remaining)}
          </strong>
        </div>

        {/* Thông báo quy định 15 phút & quay lại/thoát sẽ hủy đơn */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            padding: '10px 12px',
            borderRadius: 10,
            background: '#fffbeb',
            border: '1px solid #fcd34d',
            color: '#92400e',
            fontSize: 12.5,
            lineHeight: 1.55,
            marginBottom: 14,
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2, color: '#d97706' }} />
          <span>
            Phiên thanh toán có tác dụng trong <strong>15 phút</strong>. Sau 15 phút đơn sẽ{' '}
            <strong>tự động hủy</strong>. Nếu bạn bấm <strong>Quay lại</strong> hoặc{' '}
            <strong>Thoát ra</strong>, hệ thống cũng sẽ tính là <strong>hủy đơn</strong>.
          </span>
        </div>

        {/* Tóm tắt thông tin thanh toán */}
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            padding: '12px 14px',
            fontSize: 13,
            display: 'grid',
            gap: 6,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: '#64748b' }}>Mã đơn đặt phòng</span>
            <strong>#{session.bookingId}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: '#64748b' }}>Phương thức</span>
            <strong>{session.payMethodLabel}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ color: '#64748b' }}>Số tiền cần thanh toán</span>
            <strong style={{ color: 'var(--primary)', fontSize: 15 }}>
              {formatCurrency(session.total)}
            </strong>
          </div>
        </div>

        {/* Thẻ test NCB cho VNPAY Sandbox */}
        {isVnpayRedirect && (
          <div
            style={{
              background: '#f0f9ff',
              border: '1px solid #bae6fd',
              borderRadius: 10,
              padding: '10px 12px',
              fontSize: 12,
              color: '#0c4a6e',
              lineHeight: 1.6,
              marginBottom: 16,
            }}
          >
            <div style={{ fontWeight: 800, marginBottom: 4 }}>
              Thẻ test VNPAY Sandbox (Ngân hàng NCB — miễn phí):
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span>
                Số thẻ: <code>9704198526191432198</code>
              </span>
              <button
                type="button"
                className="co-copy-mini"
                onClick={() => handleCopy('9704198526191432198')}
                title="Sao chép số thẻ test"
              >
                {copiedText === '9704198526191432198' ? <Check size={11} /> : <Copy size={11} />}
              </button>
            </div>
            <div>
              Chủ thẻ: <code>NGUYEN VAN A</code> · Ngày phát hành: <code>07/15</code> · OTP:{' '}
              <code>123456</code>
            </div>
          </div>
        )}

        {/* Mã QR gọn cho các phương thức khác */}
        {showQr && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: 12,
              borderRadius: 12,
              border: '1px dashed #cbd5e1',
              background: '#ffffff',
              marginBottom: 16,
            }}
          >
            <img
              src="/payment-qr.png"
              alt="Mã QR thanh toán"
              style={{
                width: 96,
                height: 96,
                objectFit: 'contain',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                flexShrink: 0,
              }}
            />
            <div style={{ fontSize: 12.5, display: 'grid', gap: 4, minWidth: 0 }}>
              <div style={{ fontWeight: 700, color: '#0f172a' }}>Sacombank · TRAN HOA NAM</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>
                  STK: <code>060259439178</code>
                </span>
                <button
                  type="button"
                  className="co-copy-mini"
                  onClick={() => handleCopy('060259439178')}
                  title="Sao chép STK"
                >
                  {copiedText === '060259439178' ? <Check size={11} /> : <Copy size={11} />}
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span>
                  ND: <code>STAYWITHUS DON{session.bookingId}</code>
                </span>
                <button
                  type="button"
                  className="co-copy-mini"
                  onClick={() => handleCopy(`STAYWITHUS DON${session.bookingId}`)}
                  title="Sao chép nội dung"
                >
                  {copiedText === `STAYWITHUS DON${session.bookingId}` ? (
                    <Check size={11} />
                  ) : (
                    <Copy size={11} />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2 nút hành động */}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ borderColor: '#fca5a5', color: '#dc2626' }}
            disabled={processing}
            onClick={handleExitClick}
          >
            <ArrowLeft size={14} /> Quay lại (Hủy đơn)
          </button>

          {isVnpayRedirect ? (
            <button type="button" className="btn btn-primary" onClick={handleGoVnpay}>
              <ExternalLink size={15} /> Đi tới cổng VNPAY
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={processing}
              onClick={handlePaidClick}
            >
              <CheckCircle2 size={15} />{' '}
              {processing ? 'Đang xác nhận...' : 'Tôi đã thanh toán'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

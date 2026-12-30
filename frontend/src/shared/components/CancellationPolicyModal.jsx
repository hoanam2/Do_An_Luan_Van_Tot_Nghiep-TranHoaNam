import dayjs from 'dayjs';
import { Lightbulb, X } from 'lucide-react';

/**
 * Tính mốc thời gian hủy phòng miễn phí:
 * - Đặt theo giờ (THEO_GIO): trước 1 giờ so với giờ nhận phòng (VD: nhận 14:00 -> 13:00, DD/MM/YYYY).
 * - Đặt qua đêm (THEO_DEM): trước 20:00 ngày nhận phòng (VD: 20:00, DD/MM/YYYY).
 */
const formatFreeCancelDeadline = ({ bookingMode, checkInDate, startTime, policy }) => {
  const datePart = String(checkInDate || '').slice(0, 10);
  const baseDate = dayjs(datePart, 'YYYY-MM-DD');
  const safeDate = baseDate.isValid() ? baseDate : dayjs();

  if (bookingMode === 'THEO_GIO') {
    const cancelHours = Number.isFinite(Number(policy?.huy_theo_gio_truoc_gio))
      ? Number(policy.huy_theo_gio_truoc_gio)
      : 1;
    const [hh = '14', mm = '00'] = String(startTime || '14:00').split(':');
    const checkInDt = safeDate.hour(Number(hh) || 0).minute(Number(mm) || 0);
    return checkInDt.subtract(cancelHours, 'hour').format('HH:mm, DD/MM/YYYY');
  }

  const overnightTime = policy?.huy_qua_dem_truoc_gio || '20:00';
  return `${overnightTime}, ${safeDate.format('DD/MM/YYYY')}`;
};

export default function CancellationPolicyModal({
  open,
  onClose,
  bookingMode = 'THEO_DEM',
  checkInDate,
  startTime = '14:00',
  policy,
}) {
  if (!open) return null;

  const deadlineText = formatFreeCancelDeadline({ bookingMode, checkInDate, startTime, policy });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-box"
        style={{
          maxWidth: 560,
          width: '92%',
          padding: '24px 26px 20px',
          borderRadius: 18,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <h3 style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: 0 }}>
            Chính sách hủy phòng
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#334155',
              padding: 4,
              display: 'inline-flex',
              alignItems: 'center',
              borderRadius: 8,
            }}
          >
            <X size={20} />
          </button>
        </div>

        <p style={{ fontSize: 15, color: '#334155', lineHeight: 1.65, marginBottom: 14 }}>
          Hủy miễn phí trước <strong style={{ color: '#0f172a' }}>{deadlineText}</strong> đối với
          tất cả các phương thức thanh toán.
        </p>

        <p
          style={{
            fontSize: 14.5,
            color: '#475569',
            lineHeight: 1.6,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            marginBottom: 20,
          }}
        >
          <Lightbulb size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: 3 }} />
          <span>
            Gợi ý nhỏ: Hãy lựa chọn phương thức thanh toán để xem chi tiết chính sách nhé.
          </span>
        </p>

        <div
          style={{
            borderTop: '1px solid #e2e8f0',
            paddingTop: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            fontSize: 13,
            color: '#475569',
          }}
        >
          <span>
            Xem thêm{' '}
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: '#0f172a',
                fontWeight: 700,
                textDecoration: 'underline',
                cursor: 'pointer',
                fontSize: 'inherit',
              }}
            >
              Điều khoản và Chính sách
            </button>{' '}
            Đặt phòng
          </span>

          <span>
            Dịch vụ hỗ trợ khách hàng -{' '}
            <a
              href="mailto:hoanamtran68@gmail.com?subject=Hỗ trợ chính sách hủy phòng StayWithUs"
              style={{
                color: '#0f172a',
                fontWeight: 700,
                textDecoration: 'underline',
              }}
            >
              Liên hệ ngay
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}

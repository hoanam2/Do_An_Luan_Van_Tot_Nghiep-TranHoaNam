import { Calendar, X } from 'lucide-react';
import { formatDate } from '../utils/format';

/**
 * Popup nhỏ căn giữa nhắc khách kiểm tra / chọn lại ngày nhận – trả phòng
 * khi vào trang Chi tiết khách sạn mà chưa chọn ngày từ trang tìm kiếm.
 */
export default function DefaultDateNoticeModal({ open, checkIn, checkOut, nights, onClose }) {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.5)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 9999,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 430,
          background: '#ffffff',
          borderRadius: 22,
          padding: '26px 24px 22px',
          boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)',
          border: '1px solid #e2e8f0',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 30,
            height: 30,
            borderRadius: '50%',
            border: 'none',
            background: '#f1f5f9',
            color: '#64748b',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>

        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: '50%',
            margin: '0 auto 14px',
            display: 'grid',
            placeItems: 'center',
            background: '#eff6ff',
            color: '#2563eb',
          }}
        >
          <Calendar size={26} />
        </div>

        <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
          Lưu ý ngày lưu trú đang chọn
        </h3>

        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '12px 16px',
            marginBottom: 12,
            fontSize: 14,
            color: '#0f172a',
          }}
        >
          <div>
            Nhận phòng: <strong>{formatDate(checkIn)}</strong> · Trả phòng:{' '}
            <strong>{formatDate(checkOut)}</strong>
          </div>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 4 }}>
            Mặc định {nights} đêm (hôm nay → ngày mai)
          </div>
        </div>

        <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.55, marginBottom: 18 }}>
          Vì bạn chưa chọn ngày khi tìm kiếm, hệ thống đang tạm hiển thị phòng trống theo ngày mặc định trên. Vui lòng kiểm tra hoặc chọn lại ngày chính xác trên thanh phía trên trước khi bấm <strong>Đặt ngay</strong>.
        </p>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', borderRadius: 12, justifyContent: 'center' }}
          onClick={onClose}
        >
          OK, tôi đã hiểu
        </button>
      </div>
    </div>
  );
}

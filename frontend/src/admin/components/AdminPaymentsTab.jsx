import { useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { useConfirm } from '../../shared/context/ConfirmContext';
import { formatCurrency, formatPaymentMethod, getStatusBadge } from '../../shared/utils/format';
import { confirmAdminPayment } from '../services/admin.service.js';

const PAYMENT_METHOD_OPTIONS = [
  { value: '', label: 'Tất cả phương thức' },
  { value: 'VNPAY', label: 'VNPAY-QR' },
  { value: 'MOMO', label: 'Ví MoMo' },
  { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản' },
  { value: 'THE_TIN_DUNG', label: 'Thẻ tín dụng' },
  { value: 'TIEN_MAT', label: 'Tiền mặt' },
];

const PAYMENT_STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'CAN_HOAN_TIEN', label: '⚠ Chờ hoàn tiền (Đơn hủy/từ chối)' },
  { value: 'CHO_THANH_TOAN', label: 'Chờ thanh toán' },
  { value: 'DA_THANH_TOAN', label: 'Đã thanh toán' },
  { value: 'DA_HOAN_TIEN', label: 'Đã hoàn tiền' },
  { value: 'THAT_BAI', label: 'Đã hủy giao dịch' },
];

export default function AdminPaymentsTab({
  payments = [],
  initialStatusFilter = '',
  onUpdated,
  onError,
}) {
  const confirm = useConfirm();
  const [payStatusFilter, setPayStatusFilter] = useState(initialStatusFilter);
  const [payMethodFilter, setPayMethodFilter] = useState('');

  const pendingRefundCount = payments.filter((p) => p.can_hoan_tien).length;

  // Lọc và luôn ưu tiên đưa các giao dịch cần hoàn tiền lên đầu danh sách
  const filteredPayments = payments
    .filter((p) => {
      const okStatus =
        !payStatusFilter ||
        (payStatusFilter === 'CAN_HOAN_TIEN'
          ? p.can_hoan_tien
          : p.trang_thai_tt === payStatusFilter);
      const okMethod = !payMethodFilter || p.phuong_thuc === payMethodFilter;
      return okStatus && okMethod;
    })
    .sort((a, b) => {
      const aRefund = a.can_hoan_tien ? 1 : 0;
      const bRefund = b.can_hoan_tien ? 1 : 0;
      if (aRefund !== bRefund) return bRefund - aRefund;
      return Number(b.id_thanhtoan) - Number(a.id_thanhtoan);
    });

  const handleConfirmRefund = async (payment) => {
    const paymentId = payment.id_thanhtoan;
    const ok = await confirm({
      title: 'Xác nhận hoàn tiền cho khách',
      message: `Bạn có chắc chắn đã hoàn tiền ${formatCurrency(payment.so_tien)} cho khách "${payment.khach_hang?.ho_ten}" (Đơn #${payment.id_dondat}) không? Hệ thống sẽ gửi email thông báo hoàn tiền cho khách.`,
      confirmText: 'Có, đã hoàn tiền',
    });
    if (!ok) return;

    onError?.('');
    try {
      const res = await confirmAdminPayment(paymentId, 'DA_HOAN_TIEN');
      toast.success(
        res?.message || `Đã xác nhận hoàn tiền cho giao dịch #${paymentId}.`
      );
      await onUpdated?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  return (
    <div className="card">
      <div className="section-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 2 }}>
            Quản lý giao dịch thanh toán ({filteredPayments.length})
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            Thanh toán online được xác thực tự động qua cổng thanh toán (tự hủy sau 15 phút nếu chưa
            hoàn tất). Các giao dịch <strong>chờ hoàn tiền</strong> luôn được ưu tiên hiển thị trên
            cùng.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <RoundedSelect
            maxWidth={190}
            value={payMethodFilter}
            options={PAYMENT_METHOD_OPTIONS}
            onChange={(nextVal) => setPayMethodFilter(nextVal)}
          />
          <RoundedSelect
            maxWidth={250}
            value={payStatusFilter}
            options={PAYMENT_STATUS_OPTIONS}
            onChange={(nextVal) => setPayStatusFilter(nextVal)}
          />
        </div>
      </div>

      {pendingRefundCount > 0 && payStatusFilter !== 'CAN_HOAN_TIEN' && (
        <div
          className="alert"
          style={{
            background: '#fffbeb',
            border: '1px solid #fcd34d',
            color: '#92400e',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={17} style={{ flexShrink: 0, color: '#d97706' }} />
            <span>
              Đang có <strong>{pendingRefundCount}</strong> giao dịch cần hoàn tiền đã được đưa lên
              đầu bảng.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ borderColor: '#d97706', color: '#92400e', background: '#ffffff' }}
            onClick={() => setPayStatusFilter('CAN_HOAN_TIEN')}
          >
            Chỉ xem đơn chờ hoàn tiền
          </button>
        </div>
      )}

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Mã GD</th>
              <th>Đơn / Khách sạn</th>
              <th>Khách hàng</th>
              <th>Phương thức</th>
              <th>Số tiền / Hoa hồng</th>
              <th>Trạng thái</th>
              <th>Hoàn tiền</th>
            </tr>
          </thead>
          <tbody>
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  Không có giao dịch thanh toán nào khớp bộ lọc.
                </td>
              </tr>
            ) : (
              filteredPayments.map((p) => {
                const st = getStatusBadge(p.trang_thai_tt);
                const isBookingCanceledOrRejected = ['DA_HUY', 'TU_CHOI'].includes(
                  String(p.trang_thai_don || '').toUpperCase()
                );
                const hideCommission =
                  isBookingCanceledOrRejected ||
                  ['THAT_BAI', 'DA_HOAN_TIEN'].includes(String(p.trang_thai_tt || '').toUpperCase());

                return (
                  <tr
                    key={p.id_thanhtoan}
                    style={p.can_hoan_tien ? { background: '#fffbeb' } : undefined}
                  >
                    <td style={{ whiteSpace: 'nowrap' }} title={p.ma_giao_dich || ''}>
                      <strong>#{p.id_thanhtoan}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Đơn #{p.id_dondat}</div>
                      <div
                        title={p.ten_khachsan}
                        style={{
                          fontSize: 12,
                          color: 'var(--text-muted)',
                          maxWidth: 230,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {p.ten_khachsan}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }} title={p.khach_hang?.email || ''}>
                      {p.khach_hang?.ho_ten || '—'}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="badge badge-info">{formatPaymentMethod(p.phuong_thuc)}</span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div
                        style={{
                          fontWeight: 700,
                          color: hideCommission ? '#94a3b8' : 'inherit',
                          textDecoration: hideCommission ? 'line-through' : 'none',
                        }}
                      >
                        {formatCurrency(p.so_tien)}
                      </div>
                      {!hideCommission && (
                        <div style={{ fontSize: 11.5, color: '#52525b' }}>
                          Hoa hồng: {formatCurrency(p.phi_hoa_hong)}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="status-stack">
                        <span className={`badge ${st.cls}`}>{st.label}</span>
                        {p.can_hoan_tien && <span className="badge badge-warn">Chờ hoàn tiền</span>}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {p.can_hoan_tien ? (
                        <button
                          className="btn btn-outline btn-sm"
                          style={{ borderColor: '#d97706', color: '#92400e', background: '#ffffff' }}
                          onClick={() => handleConfirmRefund(p)}
                        >
                          <RotateCcw size={13} /> Hoàn tiền
                        </button>
                      ) : (
                        <span style={{ color: '#a1a1aa' }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

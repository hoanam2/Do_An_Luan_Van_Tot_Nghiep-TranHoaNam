import { useState } from 'react';
import { Eye, Lock, Unlock } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../shared/api/client';
import { useConfirm } from '../../shared/context/ConfirmContext';
import {
  formatCurrency,
  formatDate,
  formatPaymentMethod,
  getStatusBadge,
} from '../../shared/utils/format';
import { fetchCustomerHistory, updateUserAccountStatus } from '../services/admin.service.js';

export default function AdminCustomersTab({ customers = [], onUpdated, onError }) {
  const confirm = useConfirm();
  const [customerKeyword, setCustomerKeyword] = useState('');
  const [historyModal, setHistoryModal] = useState(null);

  const filteredCustomers = customers.filter((c) => {
    const q = customerKeyword.trim().toLowerCase();
    if (!q) return true;
    return (
      String(c.ho_ten || '').toLowerCase().includes(q) ||
      String(c.email || '').toLowerCase().includes(q) ||
      String(c.sdt || '').toLowerCase().includes(q)
    );
  });

  const openCustomerHistory = async (customerId) => {
    onError?.('');
    try {
      const data = await fetchCustomerHistory(customerId);
      setHistoryModal(data);
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleToggleUserLock = async (customer) => {
    const nextStatus = customer.trang_thai_tk === 'BI_KHOA' ? 'HOAT_DONG' : 'BI_KHOA';
    const isLock = nextStatus === 'BI_KHOA';
    const ok = await confirm({
      title: isLock ? 'Xác nhận khóa tài khoản' : 'Xác nhận mở khóa tài khoản',
      message: `Bạn có chắc chắn muốn ${isLock ? 'KHÓA' : 'MỞ KHÓA'} tài khoản "${customer.email}" không?`,
      confirmText: isLock ? 'Có, khóa tài khoản' : 'Có, mở khóa',
      danger: isLock,
    });
    if (!ok) return;
    onError?.('');
    try {
      await updateUserAccountStatus(customer.id_nguoidung, nextStatus);
      toast.success(
        `Đã cập nhật trạng thái tài khoản ${customer.email} thành ${getStatusBadge(nextStatus).label}.`
      );
      await onUpdated?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  return (
    <>
      <div className="card">
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>
            Danh sách Khách hàng &amp; Lịch sử ({filteredCustomers.length})
          </h2>
          <input
            className="input"
            style={{ maxWidth: 300 }}
            placeholder="Tìm tên, email hoặc SĐT khách hàng..."
            value={customerKeyword}
            onChange={(e) => setCustomerKeyword(e.target.value)}
          />
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Khách hàng</th>
                <th>SĐT</th>
                <th>Số đơn</th>
                <th>Tổng chi tiêu</th>
                <th>Đánh giá</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((c) => {
                const isLocked = c.trang_thai_tk === 'BI_KHOA';
                return (
                  <tr key={c.id_nguoidung}>
                    <td>#{c.id_nguoidung}</td>
                    <td>
                      <strong>{c.ho_ten}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.email}</div>
                    </td>
                    <td>{c.sdt || '—'}</td>
                    <td>{c.tong_so_don}</td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {formatCurrency(c.tong_chi_tieu)}
                    </td>
                    <td>{c.so_danh_gia}</td>
                    <td>
                      <span className={`badge ${getStatusBadge(c.trang_thai_tk).cls}`}>
                        {getStatusBadge(c.trang_thai_tk).label}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => openCustomerHistory(c.id_nguoidung)}
                        >
                          <Eye size={13} /> Lịch sử
                        </button>
                        <button
                          className={`btn btn-sm ${isLocked ? 'btn-primary' : 'btn-danger'}`}
                          onClick={() => handleToggleUserLock(c)}
                        >
                          {isLocked ? (
                            <>
                              <Unlock size={13} /> Mở
                            </>
                          ) : (
                            <>
                              <Lock size={13} /> Khóa
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {historyModal && (
        <div className="modal-backdrop" onClick={() => setHistoryModal(null)}>
          <div className="modal-box" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>
              Lịch sử khách hàng: {historyModal.khach_hang?.ho_ten}
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
              {historyModal.khach_hang?.email} · SĐT: {historyModal.khach_hang?.sdt || '—'}
            </p>

            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
              Lịch sử đặt phòng ({historyModal.lich_su_dat_phong?.length || 0})
            </h3>
            {historyModal.lich_su_dat_phong?.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Chưa có đơn đặt phòng nào.</p>
            ) : (
              <div className="table-wrap" style={{ marginBottom: 14 }}>
                <table className="table" style={{ fontSize: 12.5 }}>
                  <thead>
                    <tr>
                      <th>Đơn</th>
                      <th>Khách sạn</th>
                      <th>Lưu trú</th>
                      <th>Tổng tiền</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyModal.lich_su_dat_phong.map((b) => (
                      <tr key={b.id_dondat}>
                        <td style={{ whiteSpace: 'nowrap' }}>#{b.id_dondat}</td>
                        <td>{b.ten_khachsan}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {formatDate(b.ngay_nhan_phong)} → {formatDate(b.ngay_tra_phong)}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>{formatCurrency(b.tong_tien)}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span className={`badge ${getStatusBadge(b.trang_thai_don).cls}`}>
                            {getStatusBadge(b.trang_thai_don).label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>
              Lịch sử thanh toán ({historyModal.lich_su_thanh_toan?.length || 0})
            </h3>
            {historyModal.lich_su_thanh_toan?.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Chưa có giao dịch thanh toán nào.
              </p>
            ) : (
              <div className="table-wrap" style={{ marginBottom: 14 }}>
                <table className="table" style={{ fontSize: 12.5 }}>
                  <thead>
                    <tr>
                      <th>Mã GD</th>
                      <th>Phương thức</th>
                      <th>Số tiền</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyModal.lich_su_thanh_toan.map((p) => (
                      <tr key={p.id_thanhtoan}>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {p.ma_giao_dich || `#${p.id_thanhtoan}`}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {formatPaymentMethod(p.phuong_thuc)}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>{formatCurrency(p.so_tien)}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span className={`badge ${getStatusBadge(p.trang_thai_tt).cls}`}>
                            {getStatusBadge(p.trang_thai_tt).label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setHistoryModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

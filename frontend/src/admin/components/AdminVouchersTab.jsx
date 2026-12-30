import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { useConfirm } from '../../shared/context/ConfirmContext';
import {
  formatCurrency,
  formatDate,
  formatNumberWithCommas,
  parseNumberInput,
} from '../../shared/utils/format';
import { validateVoucherForm } from '../validators/admin.validator.js';
import { createPlatformVoucher, deleteVoucherById } from '../services/admin.service.js';

export default function AdminVouchersTab({ vouchers = [], onUpdated, onError }) {
  const confirm = useConfirm();
  const [voucherModal, setVoucherModal] = useState(false);
  const [voucherForm, setVoucherForm] = useState({
    ma_voucher: '',
    loai_giamgia: 'PHAN_TRAM',
    gia_tri_giam: 10,
    ngay_batdau: '2026-01-01',
    ngay_ketthuc: '2026-12-31',
  });

  const handleCreatePlatformVoucher = async (e) => {
    e.preventDefault();
    onError?.('');
    const check = validateVoucherForm(voucherForm);
    if (!check.valid) {
      onError?.(check.error);
      return;
    }
    try {
      await createPlatformVoucher({
        id_khachsan: null,
        ma_voucher: voucherForm.ma_voucher.trim().toUpperCase(),
        loai_giamgia: voucherForm.loai_giamgia,
        gia_tri_giam: Number(voucherForm.gia_tri_giam),
        ngay_batdau: `${voucherForm.ngay_batdau}T00:00:00Z`,
        ngay_ketthuc: `${voucherForm.ngay_ketthuc}T23:59:59Z`,
      });
      setVoucherModal(false);
      setVoucherForm((prev) => ({ ...prev, ma_voucher: '' }));
      toast.success('Đã tạo voucher toàn sàn StayWithUs thành công!');
      await onUpdated?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleDeleteVoucher = async (id, code) => {
    const ok = await confirm({
      title: 'Xác nhận xóa voucher toàn sàn',
      message: `Bạn có chắc chắn muốn xóa voucher "${code}" không?`,
      confirmText: 'Có, xóa ngay',
      danger: true,
    });
    if (!ok) return;
    onError?.('');
    try {
      await deleteVoucherById(id);
      toast.success(`Đã xóa voucher "${code}".`);
      await onUpdated?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  return (
    <>
      <div className="card">
        <div className="section-header" style={{ marginBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>
              Voucher toàn sàn StayWithUs ({vouchers.length})
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              Các mã giảm giá do website phát hành — áp dụng được cho tất cả khách sạn trên sàn.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setVoucherModal(true)}>
            <Plus size={15} /> Thêm voucher website
          </button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Mã Voucher</th>
                <th>Loại giảm</th>
                <th>Giá trị giảm</th>
                <th>Thời gian áp dụng</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Chưa có mã voucher toàn sàn nào.
                  </td>
                </tr>
              ) : (
                vouchers.map((v) => (
                  <tr key={v.id_khuyenmai}>
                    <td>
                      <span className="qr-code-pill">{v.ma_voucher}</span>
                    </td>
                    <td>
                      {v.loai_giamgia === 'PHAN_TRAM' ? 'Theo phần trăm (%)' : 'Trừ tiền trực tiếp'}
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {v.loai_giamgia === 'PHAN_TRAM'
                        ? `Giảm ${v.gia_tri_giam}%`
                        : `Giảm ${formatCurrency(v.gia_tri_giam)}`}
                    </td>
                    <td>
                      {formatDate(v.ngay_batdau)} → {formatDate(v.ngay_ketthuc)}
                    </td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteVoucher(v.id_khuyenmai, v.ma_voucher)}
                      >
                        <Trash2 size={13} /> Xóa
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {voucherModal && (
        <div className="modal-backdrop" onClick={() => setVoucherModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 14 }}>
              Thêm Voucher toàn sàn StayWithUs
            </h2>
            <form
              onSubmit={handleCreatePlatformVoucher}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div className="field">
                <label>Mã Voucher</label>
                <input
                  className="input"
                  required
                  value={voucherForm.ma_voucher}
                  onChange={(e) =>
                    setVoucherForm({ ...voucherForm, ma_voucher: e.target.value.toUpperCase() })
                  }
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Loại giảm giá</label>
                  <RoundedSelect
                    value={voucherForm.loai_giamgia}
                    options={[
                      { value: 'PHAN_TRAM', label: 'Phần trăm (%)' },
                      { value: 'SO_TIEN', label: 'Số tiền (VNĐ)' },
                    ]}
                    onChange={(nextVal) =>
                      setVoucherForm({ ...voucherForm, loai_giamgia: nextVal })
                    }
                  />
                </div>
                <div className="field">
                  <label>Giá trị giảm</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="input"
                    required
                    value={formatNumberWithCommas(voucherForm.gia_tri_giam)}
                    onChange={(e) =>
                      setVoucherForm({
                        ...voucherForm,
                        gia_tri_giam: parseNumberInput(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Ngày bắt đầu</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={voucherForm.ngay_batdau}
                    onChange={(e) =>
                      setVoucherForm({ ...voucherForm, ngay_batdau: e.target.value })
                    }
                  />
                </div>
                <div className="field">
                  <label>Ngày kết thúc</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={voucherForm.ngay_ketthuc}
                    onChange={(e) =>
                      setVoucherForm({ ...voucherForm, ngay_ketthuc: e.target.value })
                    }
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setVoucherModal(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Phát hành Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

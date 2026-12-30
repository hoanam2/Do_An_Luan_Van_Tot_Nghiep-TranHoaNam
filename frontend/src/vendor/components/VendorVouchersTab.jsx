import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { useConfirm } from '../../shared/context/ConfirmContext';
import {
  formatCurrency,
  formatDate,
  formatNumberWithCommas,
  parseNumberInput,
} from '../../shared/utils/format';

export default function VendorVouchersTab({
  hotels = [],
  vouchers = [],
  selectedHotelId,
  onReload,
  onError,
}) {
  const confirm = useConfirm();
  const [voucherModal, setVoucherModal] = useState(false);
  const [voucherForm, setVoucherForm] = useState({
    id_khachsan: '',
    ma_voucher: '',
    loai_giamgia: 'PHAN_TRAM',
    gia_tri_giam: 10,
    ngay_batdau: '2026-01-01',
    ngay_ketthuc: '2026-12-31',
  });

  const handleCreateVoucher = async (e) => {
    e.preventDefault();
    onError?.('');
    try {
      await apiClient.post('/vouchers', {
        id_khachsan: Number(voucherForm.id_khachsan || selectedHotelId),
        ma_voucher: voucherForm.ma_voucher.trim().toUpperCase(),
        loai_giamgia: voucherForm.loai_giamgia,
        gia_tri_giam: Number(voucherForm.gia_tri_giam),
        ngay_batdau: `${voucherForm.ngay_batdau}T00:00:00Z`,
        ngay_ketthuc: `${voucherForm.ngay_ketthuc}T23:59:59Z`,
      });
      setVoucherModal(false);
      setVoucherForm((prev) => ({ ...prev, ma_voucher: '' }));
      toast.success('Tạo mã voucher cho khách sạn thành công!');
      await onReload?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleDeleteVoucher = async (voucherId, code) => {
    const ok = await confirm({
      title: 'Xác nhận xóa voucher',
      message: `Bạn có chắc chắn muốn xóa mã voucher "${code}" không?`,
      confirmText: 'Có, xóa ngay',
      danger: true,
    });
    if (!ok) return;
    onError?.('');
    try {
      await apiClient.delete(`/vouchers/${voucherId}`);
      toast.success(`Đã xóa mã voucher "${code}".`);
      await onReload?.();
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
              Voucher riêng của khách sạn ({vouchers.length})
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              Tạo mã giảm giá áp dụng riêng cho các khách sạn bạn quản lý trên StayWithUs.
            </p>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setVoucherForm((prev) => ({
                ...prev,
                id_khachsan: selectedHotelId || hotels[0]?.id_khachsan || '',
              }));
              setVoucherModal(true);
            }}
          >
            <Plus size={15} /> Tạo voucher mới
          </button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Mã Voucher</th>
                <th>Áp dụng cho khách sạn</th>
                <th>Mức giảm</th>
                <th>Hiệu lực</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Bạn chưa tạo mã voucher riêng nào cho khách sạn. Bấm{' '}
                    <strong>+ Tạo voucher mới</strong> để bắt đầu!
                  </td>
                </tr>
              ) : (
                vouchers.map((v) => (
                  <tr key={v.id_khuyenmai}>
                    <td>
                      <span className="qr-code-pill">{v.ma_voucher}</span>
                    </td>
                    <td>
                      <strong>{v.ten_khachsan || `Khách sạn #${v.id_khachsan}`}</strong>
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
              Tạo mã Voucher cho khách sạn
            </h2>
            <form
              onSubmit={handleCreateVoucher}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div className="field">
                <label>Áp dụng cho khách sạn</label>
                <RoundedSelect
                  value={String(voucherForm.id_khachsan)}
                  options={hotels.map((h) => ({
                    value: String(h.id_khachsan),
                    label: h.ten_khachsan,
                  }))}
                  onChange={(nextVal) =>
                    setVoucherForm({ ...voucherForm, id_khachsan: nextVal })
                  }
                />
              </div>
              <div className="field">
                <label>Mã Voucher (in hoa, viết liền)</label>
                <input
                  className="input"
                  required
                  placeholder="VD: OCEAN15"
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
                  Tạo mã Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

import { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { useConfirm } from '../../shared/context/ConfirmContext';
import {
  formatCurrency,
  formatNumberWithCommas,
  parseNumberInput,
} from '../../shared/utils/format';

export default function VendorServicesTab({
  selectedHotelId,
  services = [],
  renderHotelSelector,
  onReloadHotel,
  onError,
}) {
  const confirm = useConfirm();
  const [svcModal, setSvcModal] = useState(null);
  const [svcForm, setSvcForm] = useState({
    ten_dichvu: '',
    gia_dichvu: 200000,
    don_vi_tinh: 'Lượt',
  });

  const handleSaveService = async (e) => {
    e.preventDefault();
    onError?.('');
    try {
      const payload = {
        ten_dichvu: svcForm.ten_dichvu.trim(),
        gia_dichvu: Number(svcForm.gia_dichvu),
        don_vi_tinh: svcForm.don_vi_tinh.trim(),
      };
      if (svcModal.mode === 'create') {
        await apiClient.post(`/hotels/${selectedHotelId}/services`, payload);
        toast.success('Thêm dịch vụ thành công!');
      } else {
        await apiClient.put(`/rooms/services/${svcModal.id}`, payload);
        toast.success('Cập nhật dịch vụ thành công!');
      }
      setSvcModal(null);
      await onReloadHotel?.(selectedHotelId);
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleDeleteService = async (svcId) => {
    const ok = await confirm({
      title: 'Xác nhận xóa dịch vụ',
      message: 'Bạn có chắc chắn muốn xóa dịch vụ này không?',
      confirmText: 'Có, xóa ngay',
      danger: true,
    });
    if (!ok) return;
    onError?.('');
    try {
      await apiClient.delete(`/rooms/services/${svcId}`);
      toast.success('Đã xóa dịch vụ.');
      await onReloadHotel?.(selectedHotelId);
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  return (
    <>
      <div className="card">
        <div className="section-header" style={{ marginBottom: 16 }}>
          {renderHotelSelector?.()}
          {selectedHotelId && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setSvcForm({ ten_dichvu: '', gia_dichvu: 200000, don_vi_tinh: 'Lượt' });
                setSvcModal({ mode: 'create' });
              }}
            >
              <Plus size={15} /> Thêm dịch vụ
            </button>
          )}
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên dịch vụ</th>
                <th>Giá dịch vụ</th>
                <th>Đơn vị tính</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {services.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Khách sạn chưa có dịch vụ đi kèm nào.
                  </td>
                </tr>
              ) : (
                services.map((s) => (
                  <tr key={s.id_dichvu}>
                    <td>#{s.id_dichvu}</td>
                    <td>
                      <strong>{s.ten_dichvu}</strong>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--primary)' }}>
                      {formatCurrency(s.gia_dichvu)}
                    </td>
                    <td>{s.don_vi_tinh}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setSvcForm({
                              ten_dichvu: s.ten_dichvu,
                              gia_dichvu: s.gia_dichvu,
                              don_vi_tinh: s.don_vi_tinh,
                            });
                            setSvcModal({ mode: 'edit', id: s.id_dichvu });
                          }}
                        >
                          <Edit3 size={13} /> Sửa
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteService(s.id_dichvu)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {svcModal && (
        <div className="modal-backdrop" onClick={() => setSvcModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 14 }}>
              {svcModal.mode === 'create' ? 'Thêm dịch vụ mới' : 'Chỉnh sửa dịch vụ'}
            </h2>
            <form
              onSubmit={handleSaveService}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div className="field">
                <label>Tên dịch vụ</label>
                <input
                  className="input"
                  required
                  placeholder="Đưa đón sân bay / Buffet sáng"
                  value={svcForm.ten_dichvu}
                  onChange={(e) => setSvcForm({ ...svcForm, ten_dichvu: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Giá dịch vụ (VNĐ)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  className="input"
                  required
                  value={formatNumberWithCommas(svcForm.gia_dichvu)}
                  onChange={(e) =>
                    setSvcForm({ ...svcForm, gia_dichvu: parseNumberInput(e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label>Đơn vị tính</label>
                <input
                  className="input"
                  required
                  placeholder="Lượt / Suất / Khách / Ngày"
                  value={svcForm.don_vi_tinh}
                  onChange={(e) => setSvcForm({ ...svcForm, don_vi_tinh: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setSvcModal(null)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Lưu dịch vụ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

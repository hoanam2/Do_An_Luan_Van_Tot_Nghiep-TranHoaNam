import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { useConfirm } from '../../shared/context/ConfirmContext';
import { formatDate, formatEventAudience } from '../../shared/utils/format';
import { validateEventForm } from '../validators/admin.validator.js';
import {
  createPrivilegeEvent,
  deleteEventById,
  updateEventStatus,
} from '../services/admin.service.js';

export default function AdminEventsTab({ events = [], onUpdated, onError }) {
  const confirm = useConfirm();
  const [eventModal, setEventModal] = useState(false);
  const [eventForm, setEventForm] = useState({
    tieu_de: '',
    mo_ta: '',
    doi_tuong: 'THANH_VIEN',
    dac_quyen: '',
    ma_voucher_kem: '',
    ngay_batdau: '2026-01-01',
    ngay_ketthuc: '2026-12-31',
  });

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    onError?.('');
    const check = validateEventForm(eventForm);
    if (!check.valid) {
      onError?.(check.error);
      return;
    }
    try {
      await createPrivilegeEvent({
        ...eventForm,
        ngay_batdau: `${eventForm.ngay_batdau}T00:00:00Z`,
        ngay_ketthuc: `${eventForm.ngay_ketthuc}T23:59:59Z`,
      });
      setEventModal(false);
      setEventForm((prev) => ({
        ...prev,
        tieu_de: '',
        mo_ta: '',
        dac_quyen: '',
        ma_voucher_kem: '',
      }));
      toast.success('Đã tạo sự kiện đặc quyền cho khách hàng!');
      await onUpdated?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleToggleEventStatus = async (ev) => {
    const nextStatus = ev.trang_thai === 'DANG_DIEN_RA' ? 'TAM_DUNG' : 'DANG_DIEN_RA';
    const nextLabel = nextStatus === 'DANG_DIEN_RA' ? 'Đang diễn ra' : 'Tạm dừng';
    onError?.('');
    try {
      await updateEventStatus(ev.id_sukien, nextStatus);
      toast.success(`Đã chuyển trạng thái sự kiện "${ev.tieu_de}" sang "${nextLabel}".`);
      await onUpdated?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleDeleteEvent = async (id, title) => {
    const ok = await confirm({
      title: 'Xác nhận xóa sự kiện',
      message: `Bạn có chắc chắn muốn xóa sự kiện "${title}" không?`,
      confirmText: 'Có, xóa ngay',
      danger: true,
    });
    if (!ok) return;
    onError?.('');
    try {
      await deleteEventById(id);
      toast.success(`Đã xóa sự kiện "${title}".`);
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
              Sự kiện &amp; Đặc quyền Khách hàng ({events.length})
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              Tạo các chương trình đặc quyền cho thành viên — tự động hiển thị tại trang Ưu đãi của
              website.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setEventModal(true)}>
            <Plus size={15} /> Tạo sự kiện đặc quyền
          </button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Sự kiện</th>
                <th>Đối tượng</th>
                <th>Đặc quyền</th>
                <th>Mã kèm</th>
                <th>Thời gian</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => (
                <tr key={ev.id_sukien}>
                  <td>
                    <strong>{ev.tieu_de}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 260 }}>
                      {ev.mo_ta}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-info">{formatEventAudience(ev.doi_tuong)}</span>
                  </td>
                  <td style={{ fontSize: 13 }}>{ev.dac_quyen}</td>
                  <td>
                    {ev.ma_voucher_kem ? (
                      <span className="qr-code-pill">{ev.ma_voucher_kem}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td style={{ fontSize: 12.5 }}>
                    {formatDate(ev.ngay_batdau)} → {formatDate(ev.ngay_ketthuc)}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        ev.trang_thai === 'DANG_DIEN_RA' ? 'badge-success' : 'badge-muted'
                      }`}
                    >
                      {ev.trang_thai === 'DANG_DIEN_RA' ? 'Đang diễn ra' : 'Tạm dừng'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleToggleEventStatus(ev)}
                      >
                        {ev.trang_thai === 'DANG_DIEN_RA' ? 'Tạm dừng' : 'Kích hoạt'}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteEvent(ev.id_sukien, ev.tieu_de)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {eventModal && (
        <div className="modal-backdrop" onClick={() => setEventModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 14 }}>
              Tạo Sự kiện Đặc quyền Khách hàng
            </h2>
            <form
              onSubmit={handleCreateEvent}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div className="field">
                <label>Tên sự kiện</label>
                <input
                  className="input"
                  required
                  value={eventForm.tieu_de}
                  onChange={(e) => setEventForm({ ...eventForm, tieu_de: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Mô tả ngắn</label>
                <textarea
                  rows={2}
                  className="textarea"
                  required
                  value={eventForm.mo_ta}
                  onChange={(e) => setEventForm({ ...eventForm, mo_ta: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Đặc quyền dành cho khách hàng</label>
                <input
                  className="input"
                  required
                  value={eventForm.dac_quyen}
                  onChange={(e) => setEventForm({ ...eventForm, dac_quyen: e.target.value })}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Đối tượng áp dụng</label>
                  <RoundedSelect
                    value={eventForm.doi_tuong}
                    options={[
                      { value: 'TAT_CA', label: 'Tất cả khách hàng' },
                      { value: 'THANH_VIEN', label: 'Thành viên đăng nhập' },
                      { value: 'KHACH_MOI', label: 'Khách hàng mới' },
                      { value: 'KHACH_VIP', label: 'Khách hàng VIP' },
                    ]}
                    onChange={(nextVal) => setEventForm({ ...eventForm, doi_tuong: nextVal })}
                  />
                </div>
                <div className="field">
                  <label>Mã voucher đính kèm (tùy chọn)</label>
                  <input
                    className="input"
                    value={eventForm.ma_voucher_kem}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, ma_voucher_kem: e.target.value.toUpperCase() })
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
                    value={eventForm.ngay_batdau}
                    onChange={(e) => setEventForm({ ...eventForm, ngay_batdau: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Ngày kết thúc</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={eventForm.ngay_ketthuc}
                    onChange={(e) => setEventForm({ ...eventForm, ngay_ketthuc: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setEventModal(false)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Tạo sự kiện
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { useConfirm } from '../../shared/context/ConfirmContext';
import {
  createAdminAmenity,
  createAdminLocation,
  deleteAdminAmenity,
  deleteAdminLocation,
} from '../services/admin.service';

const AMENITY_GROUPS = [
  { value: 'CO_BAN', label: 'Cơ bản' },
  { value: 'GIAI_TRI', label: 'Giải trí & Thư giãn' },
  { value: 'AM_THUC', label: 'Ẩm thực' },
  { value: 'DI_CHUYEN', label: 'Di chuyển' },
  { value: 'KHONG_GIAN', label: 'Không gian & View' },
  { value: 'CONG_TAC', label: 'Công tác' },
  { value: 'TIEN_NGHI', label: 'Tiện nghi khác' },
];

const formatAmenityGroup = (code) => {
  const key = String(code || '').trim().toUpperCase();
  const found = AMENITY_GROUPS.find((g) => g.value === key);
  return found ? found.label : 'Tiện nghi khác';
};

/**
 * Tab Quản lý Danh mục Nền tảng (Địa điểm & Tiện ích chuẩn) cho Quản trị viên (Admin).
 */
export default function AdminCategoriesTab({
  locations = [],
  amenities = [],
  onUpdated,
}) {
  const confirm = useConfirm();
  const [locForm, setLocForm] = useState({ tinh_thanh: '', quan_huyen: '' });
  const [amForm, setAmForm] = useState({ ten_tienich: '', loai_tienich: 'CO_BAN' });
  const [savingLoc, setSavingLoc] = useState(false);
  const [savingAm, setSavingAm] = useState(false);

  const handleAddLocation = async (e) => {
    e.preventDefault();
    if (!locForm.tinh_thanh.trim() || !locForm.quan_huyen.trim()) {
      toast.error('Vui lòng nhập đầy đủ Tỉnh/Thành phố và Quận/Huyện.');
      return;
    }
    setSavingLoc(true);
    try {
      await createAdminLocation({
        tinh_thanh: locForm.tinh_thanh.trim(),
        quan_huyen: locForm.quan_huyen.trim(),
      });
      toast.success(`Đã thêm địa điểm "${locForm.quan_huyen.trim()}, ${locForm.tinh_thanh.trim()}"!`);
      setLocForm({ tinh_thanh: '', quan_huyen: '' });
      if (onUpdated) await onUpdated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingLoc(false);
    }
  };

  const handleDeleteLocation = async (loc) => {
    const ok = await confirm({
      title: 'Xác nhận xóa địa điểm',
      message: `Bạn có chắc muốn xóa "${loc.quan_huyen}, ${loc.tinh_thanh}" không? (Chỉ xóa được nếu chưa có khách sạn nào thuộc địa điểm này.)`,
      confirmText: 'Xóa địa điểm',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteAdminLocation(loc.id_diadiem);
      toast.success(`Đã xóa địa điểm "${loc.quan_huyen}, ${loc.tinh_thanh}".`);
      if (onUpdated) await onUpdated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleAddAmenity = async (e) => {
    e.preventDefault();
    if (!amForm.ten_tienich.trim()) {
      toast.error('Vui lòng nhập tên tiện ích.');
      return;
    }
    setSavingAm(true);
    try {
      await createAdminAmenity({
        ten_tienich: amForm.ten_tienich.trim(),
        loai_tienich: amForm.loai_tienich,
      });
      toast.success(`Đã thêm tiện ích "${amForm.ten_tienich.trim()}"!`);
      setAmForm({ ten_tienich: '', loai_tienich: 'CO_BAN' });
      if (onUpdated) await onUpdated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingAm(false);
    }
  };

  const handleDeleteAmenity = async (am) => {
    const ok = await confirm({
      title: 'Xác nhận xóa tiện ích',
      message: `Bạn có chắc muốn xóa tiện ích "${am.ten_tienich}" khỏi danh mục hệ thống không?`,
      confirmText: 'Xóa tiện ích',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteAdminAmenity(am.id_tienich);
      toast.success(`Đã xóa tiện ích "${am.ten_tienich}".`);
      if (onUpdated) await onUpdated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      {/* KHỐI 1: QUẢN LÝ ĐỊA ĐIỂM (TỈNH/THÀNH - QUẬN/HUYỆN) */}
      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
           Danh mục Địa điểm ({locations.length})
        </h2>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
          Quản lý danh sách Tỉnh/Thành phố và Quận/Huyện hiển thị khi Nhà cung cấp đăng khách sạn &amp; Khách hàng lọc tìm kiếm.
        </p>

        <form
          onSubmit={handleAddLocation}
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(180px, 1fr) minmax(180px, 1fr) auto',
            gap: 10,
            marginBottom: 18,
            alignItems: 'end',
          }}
        >
          <div className="field">
            <label>Tỉnh / Thành phố</label>
            <input
              className="input"
              required
              placeholder="VD: TP. Hồ Chí Minh, Đà Nẵng..."
              value={locForm.tinh_thanh}
              onChange={(e) => setLocForm({ ...locForm, tinh_thanh: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Quận / Huyện / Thành phố trực thuộc</label>
            <input
              className="input"
              required
              placeholder="VD: Quận 1, TP. Đà Lạt..."
              value={locForm.quan_huyen}
              onChange={(e) => setLocForm({ ...locForm, quan_huyen: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingLoc} style={{ height: 42 }}>
            <Plus size={15} /> {savingLoc ? 'Đang thêm...' : 'Thêm địa điểm'}
          </button>
        </form>

        <div className="table-wrap" style={{ maxHeight: 340, overflowY: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tỉnh / Thành phố</th>
                <th>Quận / Huyện</th>
                <th>Số khách sạn</th>
                <th style={{ textAlign: 'center' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => (
                <tr key={loc.id_diadiem}>
                  <td style={{ whiteSpace: 'nowrap' }}>#{loc.id_diadiem}</td>
                  <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{loc.tinh_thanh}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{loc.quan_huyen}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className="badge badge-info">{loc.so_khach_san || 0} khách sạn</span>
                  </td>
                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={(loc.so_khach_san || 0) > 0}
                      title={
                        (loc.so_khach_san || 0) > 0
                          ? 'Không thể xóa địa điểm đang có khách sạn hoạt động'
                          : 'Xóa địa điểm'
                      }
                      onClick={() => handleDeleteLocation(loc)}
                    >
                      <Trash2 size={13} /> Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* KHỐI 2: QUẢN LÝ TIỆN ÍCH CHUẨN CỦA SÀN */}
      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
           Danh mục Tiện ích chuẩn ({amenities.length})
        </h2>
        <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
          Các tiện ích chuẩn để Nhà cung cấp gắn cho khách sạn và phục vụ bộ lọc / tìm kiếm thông minh AI.
        </p>

        <form
          onSubmit={handleAddAmenity}
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(200px, 1.3fr) minmax(180px, 0.9fr) auto',
            gap: 10,
            marginBottom: 18,
            alignItems: 'end',
          }}
        >
          <div className="field">
            <label>Tên tiện ích</label>
            <input
              className="input"
              required
              placeholder="VD: Bể bơi nước ấm, Bãi biển riêng..."
              value={amForm.ten_tienich}
              onChange={(e) => setAmForm({ ...amForm, ten_tienich: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Nhóm tiện ích</label>
            <RoundedSelect
              value={amForm.loai_tienich}
              options={AMENITY_GROUPS}
              onChange={(nextVal) => setAmForm({ ...amForm, loai_tienich: nextVal })}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={savingAm} style={{ height: 42 }}>
            <Plus size={15} /> {savingAm ? 'Đang thêm...' : 'Thêm tiện ích'}
          </button>
        </form>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tên tiện ích</th>
                <th>Nhóm tiện ích</th>
                <th style={{ textAlign: 'center' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {amenities.map((am) => (
                <tr key={am.id_tienich}>
                  <td style={{ whiteSpace: 'nowrap' }}>#{am.id_tienich}</td>
                  <td style={{ fontWeight: 700 }}>{am.ten_tienich}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span className="badge badge-muted">{formatAmenityGroup(am.loai_tienich)}</span>
                  </td>
                  <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteAmenity(am)}
                    >
                      <Trash2 size={13} /> Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

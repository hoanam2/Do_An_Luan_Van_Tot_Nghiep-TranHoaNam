import { Link } from 'react-router-dom';
import { BedDouble, Edit3, Eye, Plus, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { useConfirm } from '../../shared/context/ConfirmContext';
import { getStatusBadge } from '../../shared/utils/format';

export default function VendorHotelsTab({
  hotels = [],
  onOpenRooms,
  onReload,
  onError,
}) {
  const confirm = useConfirm();

  const handleDeleteHotel = async (hotelId, name) => {
    const ok = await confirm({
      title: 'Xác nhận xóa khách sạn',
      message: `Bạn có chắc chắn muốn xóa khách sạn "${name}"? Hành động này không thể hoàn tác.`,
      confirmText: 'Có, xóa khách sạn',
      danger: true,
    });
    if (!ok) return;
    onError?.('');
    try {
      await apiClient.delete(`/hotels/${hotelId}`);
      toast.success(`Đã xóa khách sạn "${name}".`);
      await onReload?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleSyncHotelAi = async (hotelId) => {
    onError?.('');
    try {
      await apiClient.post(`/ai/embeddings/hotel/${hotelId}`);
      toast.success(`Đã đồng bộ vector AI cho khách sạn #${hotelId}!`);
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  return (
    <div className="card table-wrap">
      <div className="section-header" style={{ marginBottom: 14 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>
          Danh sách khách sạn của tôi ({hotels.length})
        </h2>
        <Link to="/vendor/hotels/new" className="btn btn-primary btn-sm">
          <Plus size={15} /> Thêm khách sạn mới
        </Link>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Khách sạn</th>
            <th>Địa điểm</th>
            <th>Đánh giá</th>
            <th>Quy mô</th>
            <th>Trạng thái</th>
            <th>Quản lý</th>
          </tr>
        </thead>
        <tbody>
          {hotels.map((h) => {
            const st = getStatusBadge(h.trang_thai_duyet);
            return (
              <tr key={h.id_khachsan}>
                <td style={{ whiteSpace: 'nowrap' }}>#{h.id_khachsan}</td>
                <td>
                  <strong>{h.ten_khachsan}</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{h.dia_chi}</div>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {h.quan_huyen}, {h.tinh_thanh}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {h.so_luot_danh_gia > 0 ? (
                    <span style={{ fontWeight: 700, color: '#b45309' }}>
                      {Number(h.diem_danh_gia).toFixed(1)} ★{' '}
                      <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 12 }}>
                        ({h.so_luot_danh_gia})
                      </span>
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>Chưa có</span>
                  )}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {h.so_loai_phong} loại / {h.tong_so_phong} phòng
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <span className={`badge ${st.cls}`}>{st.label}</span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <Link
                      to={`/hotels/${h.id_khachsan}`}
                      className="btn btn-outline btn-sm"
                      title="Xem trang hiển thị khách sạn trên website"
                    >
                      <Eye size={13} /> Xem trang KS
                    </Link>
                    <Link
                      to={`/vendor/hotels/${h.id_khachsan}/edit`}
                      className="btn btn-outline btn-sm"
                    >
                      <Edit3 size={13} /> Sửa &amp; Tiện ích
                    </Link>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => onOpenRooms?.(String(h.id_khachsan))}
                    >
                      <BedDouble size={13} /> Phòng
                    </button>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => handleSyncHotelAi(h.id_khachsan)}
                      title="Cập nhật vector tìm kiếm Gemini AI"
                    >
                      <Sparkles size={13} /> Sync AI
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteHotel(h.id_khachsan, h.ten_khachsan)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

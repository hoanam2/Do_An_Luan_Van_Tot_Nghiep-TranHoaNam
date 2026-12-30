import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { useConfirm } from '../../shared/context/ConfirmContext';
import { formatCurrency } from '../../shared/utils/format';
import { generateNextRoomNumbers } from '../services/vendorHotel.service';

const ROOM_STATUS_OPTIONS = [
  { value: 'TRONG', label: 'Trống', cls: 'room-st-free' },
  { value: 'DANG_SU_DUNG', label: 'Đang sử dụng', cls: 'room-st-busy' },
  { value: 'BAO_TRI', label: 'Bảo trì', cls: 'room-st-maint' },
  { value: 'TAM_NGUNG', label: 'Tạm ngưng', cls: 'room-st-off' },
];

export default function VendorRoomsTab({
  hotels = [],
  selectedHotelId,
  roomTypes = [],
  roomsByType = {},
  renderHotelSelector,
  onOpenBookingDetail,
  onReloadCore,
  onReloadHotel,
  onError,
}) {
  const confirm = useConfirm();
  const [roomLiveFilter, setRoomLiveFilter] = useState('ALL');
  const [addRoomModal, setAddRoomModal] = useState(null);
  const [addRoomForm, setAddRoomForm] = useState({
    so_luong: 1,
    so_phong_list: '',
    tang: 1,
    ghi_chu: '',
  });

  const allHotelRooms = roomTypes.flatMap((rt) => roomsByType[rt.id_loaiphong] || []);

  const openAddRoomModal = (rt) => {
    const typeRooms = roomsByType[rt.id_loaiphong] || [];
    const lastRoom = typeRooms[typeRooms.length - 1] || allHotelRooms[allHotelRooms.length - 1];
    const defaultFloor = Number(lastRoom?.tang) > 0 ? Number(lastRoom.tang) : 1;
    const defaultCount = 1;
    setAddRoomForm({
      so_luong: defaultCount,
      tang: defaultFloor,
      so_phong_list: generateNextRoomNumbers(allHotelRooms, defaultFloor, defaultCount),
      ghi_chu: '',
    });
    setAddRoomModal(rt);
  };

  const handleAddRoomCountOrFloorChange = (nextCount, nextFloor) => {
    const safeCount = Math.max(1, Math.min(30, Number(nextCount) || 1));
    const safeFloor = Math.max(1, Math.min(50, Number(nextFloor) || 1));
    setAddRoomForm((prev) => ({
      ...prev,
      so_luong: safeCount,
      tang: safeFloor,
      so_phong_list: generateNextRoomNumbers(allHotelRooms, safeFloor, safeCount),
    }));
  };

  const handleTransferRoomType = async (roomId, currentRoomTypeId, targetRoomTypeId) => {
    if (!targetRoomTypeId || String(targetRoomTypeId) === String(currentRoomTypeId)) return;
    onError?.('');
    try {
      const res = await apiClient.put(`/rooms/${roomId}`, {
        id_loaiphong: Number(targetRoomTypeId),
      });
      toast.success(res.data?.message || 'Đã chuyển loại phòng thành công!');
      await onReloadHotel?.(selectedHotelId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDeleteRoomType = async (rtId) => {
    const ok = await confirm({
      title: 'Xác nhận xóa loại phòng',
      message: 'Bạn có chắc chắn muốn xóa loại phòng này không?',
      confirmText: 'Có, xóa ngay',
      danger: true,
    });
    if (!ok) return;
    onError?.('');
    try {
      await apiClient.delete(`/rooms/types/${rtId}`);
      toast.success('Đã xóa loại phòng.');
      await onReloadHotel?.(selectedHotelId);
      await onReloadCore?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleCreateRooms = async (e) => {
    e.preventDefault();
    if (!addRoomModal) return;
    onError?.('');
    const roomNumbers = addRoomForm.so_phong_list
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (roomNumbers.length === 0) {
      onError?.('Vui lòng nhập ít nhất 1 số phòng (VD: 401, 402, 403).');
      return;
    }
    try {
      await apiClient.post(`/rooms/types/${addRoomModal.id_loaiphong}/rooms`, {
        rooms: roomNumbers.map((so_phong) => ({
          so_phong,
          tang: addRoomForm.tang ? Number(addRoomForm.tang) : null,
          ghi_chu: addRoomForm.ghi_chu || null,
        })),
      });
      setAddRoomModal(null);
      setAddRoomForm({ so_luong: 1, so_phong_list: '', tang: 1, ghi_chu: '' });
      toast.success(`Đã thêm ${roomNumbers.length} phòng mới!`);
      await onReloadHotel?.(selectedHotelId);
      await onReloadCore?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleRoomStatusChange = async (roomId, nextStatus) => {
    onError?.('');
    const nextLabel =
      ROOM_STATUS_OPTIONS.find((o) => o.value === nextStatus)?.label || 'Trạng thái mới';
    try {
      await apiClient.patch(`/rooms/${roomId}/status`, { trang_thai_phong: nextStatus });
      toast.success(`Đã đổi tình trạng phòng #${roomId} sang "${nextLabel}".`);
      await onReloadHotel?.(selectedHotelId);
      await onReloadCore?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleDeleteRoom = async (roomId, roomNo) => {
    const ok = await confirm({
      title: 'Xác nhận xóa phòng',
      message: `Bạn có chắc chắn muốn xóa phòng ${roomNo} không?`,
      confirmText: 'Có, xóa phòng',
      danger: true,
    });
    if (!ok) return;
    onError?.('');
    try {
      await apiClient.delete(`/rooms/${roomId}`);
      toast.success(`Đã xóa phòng ${roomNo}.`);
      await onReloadHotel?.(selectedHotelId);
      await onReloadCore?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const freeCount = allHotelRooms.filter(
    (r) => (r.tinh_trang_thuc_te || r.trang_thai_phong) === 'TRONG'
  ).length;
  const checkinCount = allHotelRooms.filter(
    (r) =>
      (r.tinh_trang_thuc_te || r.trang_thai_phong) === 'DANG_CHECKIN' ||
      r.trang_thai_phong === 'DANG_SU_DUNG'
  ).length;
  const overdueCount = allHotelRooms.filter(
    (r) => r.tinh_trang_thuc_te === 'QUA_HAN_TRA_PHONG' || r.qua_han_checkout
  ).length;

  const selectedHotel = hotels.find((h) => String(h.id_khachsan) === String(selectedHotelId));

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          className="card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          {renderHotelSelector?.()}
          {selectedHotelId && (
            <Link
              to={`/vendor/hotels/${selectedHotelId}/room-types/new`}
              state={{ hotel: selectedHotel }}
              className="btn btn-primary btn-sm"
            >
              <Plus size={15} /> Thêm loại phòng
            </Link>
          )}
        </div>

        {/* Thanh thống kê & lọc nhanh trạng thái thực tế của phòng */}
        {allHotelRooms.length > 0 && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              {
                id: 'ALL',
                label: `Tất cả phòng (${allHotelRooms.length})`,
                color: '#334155',
                bg: '#ffffff',
                border: '#cbd5e1',
              },
              {
                id: 'TRONG',
                label: `Đang trống (${freeCount})`,
                color: '#15803d',
                bg: '#f0fdf4',
                border: '#86efac',
              },
              {
                id: 'DANG_CHECKIN',
                label: `Đang Check-in (${checkinCount})`,
                color: '#1d4ed8',
                bg: '#eff6ff',
                border: '#93c5fd',
              },
              {
                id: 'QUA_HAN_TRA_PHONG',
                label: `Quá hạn trả phòng (${overdueCount})`,
                color: '#b91c1c',
                bg: '#fef2f2',
                border: '#fca5a5',
              },
            ].map((pill) => {
              const isActive = roomLiveFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setRoomLiveFilter(pill.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    color: isActive ? '#ffffff' : pill.color,
                    background: isActive ? pill.color : pill.bg,
                    border: `1.5px solid ${pill.border}`,
                  }}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        )}

        {roomTypes.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 36 }}>
            Khách sạn này chưa có loại phòng nào. Bấm <strong>+ Thêm loại phòng</strong> để tạo.
          </div>
        ) : (
          roomTypes.map((rt) => {
            const allTypeRooms = roomsByType[rt.id_loaiphong] || [];
            const rooms = allTypeRooms.filter((rm) => {
              const liveSt =
                rm.tinh_trang_thuc_te ||
                (rm.trang_thai_phong === 'DANG_SU_DUNG' ? 'DANG_CHECKIN' : rm.trang_thai_phong);
              if (roomLiveFilter === 'ALL') return true;
              return liveSt === roomLiveFilter;
            });
            return (
              <div className="card" key={rt.id_loaiphong}>
                <div className="section-header" style={{ marginBottom: 14 }}>
                  <div>
                    <h3 style={{ fontSize: 17, fontWeight: 800 }}>
                      {rt.ten_loaiphong}{' '}
                      <span style={{ color: 'var(--primary)' }}>
                        · {formatCurrency(rt.gia_moi_dem)}/đêm
                      </span>
                    </h3>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      Sức chứa {rt.suc_chua} người {rt.dien_tich ? `· ${rt.dien_tich} m²` : ''} ·
                      Tổng <strong>{allTypeRooms.length}</strong> phòng ({rt.so_phong_trong} trống)
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => openAddRoomModal(rt)}
                    >
                      <Plus size={14} /> Thêm phòng
                    </button>
                    <Link
                      to={`/vendor/room-types/${rt.id_loaiphong}/edit`}
                      state={{ roomType: rt, hotel: selectedHotel }}
                      className="btn btn-outline btn-sm"
                    >
                      <Edit3 size={14} /> Sửa loại
                    </Link>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteRoomType(rt.id_loaiphong)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {rooms.length === 0 ? (
                  <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                    {allTypeRooms.length === 0
                      ? 'Chưa có phòng cụ thể nào thuộc loại phòng này.'
                      : 'Không có phòng nào khớp bộ lọc trạng thái đang chọn.'}
                  </p>
                ) : (
                  <div className="room-status-grid">
                    {rooms.map((rm) => {
                      const stOpt =
                        ROOM_STATUS_OPTIONS.find((o) => o.value === rm.trang_thai_phong) ||
                        ROOM_STATUS_OPTIONS[0];
                      const liveSt =
                        rm.tinh_trang_thuc_te ||
                        (rm.trang_thai_phong === 'DANG_SU_DUNG'
                          ? 'DANG_CHECKIN'
                          : rm.trang_thai_phong);
                      const isOverdue = liveSt === 'QUA_HAN_TRA_PHONG' || rm.qua_han_checkout;
                      const isCheckin = liveSt === 'DANG_CHECKIN';
                      const isFree = liveSt === 'TRONG';

                      return (
                        <div
                          key={rm.id_phong}
                          className={`room-tile ${stOpt.cls}`}
                          style={
                            isOverdue
                              ? { border: '2px solid #ef4444', background: '#fef2f2' }
                              : isCheckin
                                ? { border: '2px solid #3b82f6', background: '#eff6ff' }
                                : undefined
                          }
                        >
                          <div className="room-tile-top">
                            <strong>Phòng {rm.so_phong}</strong>
                            <button
                              type="button"
                              className="room-del-btn"
                              onClick={() => handleDeleteRoom(rm.id_phong, rm.so_phong)}
                              title="Xóa phòng"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <div
                            style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}
                          >
                            {rm.tang ? `Tầng ${rm.tang}` : 'Chưa ghi tầng'}
                          </div>

                          <div style={{ marginBottom: 6 }}>
                            {isOverdue ? (
                              <span className="badge badge-danger" style={{ fontSize: 11 }}>
                                ⚠ Quá hạn trả phòng
                                {rm.so_ngay_qua_han > 0 ? ` (+${rm.so_ngay_qua_han} ngày)` : ''}
                              </span>
                            ) : isCheckin ? (
                              <span className="badge badge-info" style={{ fontSize: 11 }}>
                                ● Đang Check-in
                              </span>
                            ) : isFree ? (
                              <span className="badge badge-success" style={{ fontSize: 11 }}>
                                ✓ Đang trống
                              </span>
                            ) : null}
                          </div>

                          {rm.active_booking && (
                            <div
                              style={{
                                fontSize: 11.5,
                                color: isOverdue ? '#991b1b' : '#1e3a8a',
                                background: 'rgba(255,255,255,0.75)',
                                padding: '5px 7px',
                                borderRadius: 8,
                                marginBottom: 6,
                              }}
                            >
                              <div style={{ fontWeight: 700 }}>
                                Đơn #{rm.active_booking.id_dondat} · {rm.active_booking.khach_ho_ten}
                              </div>
                              <button
                                type="button"
                                style={{
                                  marginTop: 3,
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  color: isOverdue ? '#dc2626' : '#2563eb',
                                  fontWeight: 700,
                                  fontSize: 11.5,
                                  cursor: 'pointer',
                                  textDecoration: 'underline',
                                }}
                                onClick={() => onOpenBookingDetail?.(rm.active_booking.id_dondat)}
                              >
                                {isOverdue ? 'Xem & xử lý trả phòng' : 'Xem chi tiết đơn'}
                              </button>
                            </div>
                          )}

                          <div style={{ marginTop: 6 }}>
                            <RoundedSelect
                              compact
                              value={rm.trang_thai_phong}
                              options={ROOM_STATUS_OPTIONS}
                              onChange={(nextVal) => handleRoomStatusChange(rm.id_phong, nextVal)}
                            />
                          </div>

                          {roomTypes.length > 1 && (
                            <div
                              style={{ marginTop: 6 }}
                              title={
                                isCheckin || isOverdue
                                  ? 'Hoàn thành trả phòng trước khi chuyển loại phòng'
                                  : 'Chuyển phòng sang loại phòng khác'
                              }
                            >
                              <RoundedSelect
                                compact
                                disabled={isCheckin || isOverdue}
                                value={String(rt.id_loaiphong)}
                                options={roomTypes.map((optRt) => ({
                                  value: String(optRt.id_loaiphong),
                                  label:
                                    String(optRt.id_loaiphong) === String(rt.id_loaiphong)
                                      ? `Loại: ${optRt.ten_loaiphong}`
                                      : `→ Đổi sang: ${optRt.ten_loaiphong}`,
                                }))}
                                onChange={(nextVal) =>
                                  handleTransferRoomType(rm.id_phong, rt.id_loaiphong, nextVal)
                                }
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* MODAL THÊM PHÒNG HÀNG LOẠT */}
      {addRoomModal && (
        <div className="modal-backdrop" onClick={() => setAddRoomModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>
              Thêm phòng cho &ldquo;{addRoomModal.ten_loaiphong}&rdquo;
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
              Chọn số lượng phòng cần thêm và tầng — số phòng sẽ tự động tăng nối tiếp theo các
              phòng hiện có.
            </p>
            <form
              onSubmit={handleCreateRooms}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="field">
                  <label>Số lượng phòng thêm</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    className="input"
                    required
                    value={addRoomForm.so_luong}
                    onChange={(e) =>
                      handleAddRoomCountOrFloorChange(e.target.value, addRoomForm.tang)
                    }
                  />
                </div>
                <div className="field">
                  <label>Tầng</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    className="input"
                    required
                    value={addRoomForm.tang}
                    onChange={(e) =>
                      handleAddRoomCountOrFloorChange(addRoomForm.so_luong, e.target.value)
                    }
                  />
                </div>
              </div>
              <div className="field">
                <label>Danh sách số phòng (tự động tăng — có thể chỉnh sửa)</label>
                <input
                  className="input"
                  required
                  placeholder="VD: 104, 105, 106"
                  value={addRoomForm.so_phong_list}
                  onChange={(e) =>
                    setAddRoomForm({ ...addRoomForm, so_phong_list: e.target.value })
                  }
                />
              </div>
              <div className="field">
                <label>Ghi chú</label>
                <input
                  className="input"
                  placeholder="Ban công hướng biển..."
                  value={addRoomForm.ghi_chu}
                  onChange={(e) => setAddRoomForm({ ...addRoomForm, ghi_chu: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setAddRoomModal(null)}
                >
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Tạo phòng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BedDouble, Check, Plus, Save, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { ROOM_FEATURE_OPTIONS } from '../../shared/utils/roomFeatures';
import { formatNumberWithCommas, parseNumberInput } from '../../shared/utils/format';
import { validateEditRoomTypeForm } from '../validators/vendorHotel.validator.js';
import {
  createVendorRoomTypeWithRooms,
  generateNextRoomNumbers,
} from '../services/vendorHotel.service.js';

/**
 * Trang riêng Thêm Loại phòng mới (/vendor/hotels/:hotelId/room-types/new)
 * thuộc cụm Nhà cung cấp (vendor/pages/).
 * Hỗ trợ nhập đầy đủ thông tin loại phòng, tiện nghi phòng và tự động sinh số phòng nối tiếp.
 */
export default function VendorAddRoomTypePage() {
  const { hotelId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [hotelInfo, setHotelInfo] = useState(location.state?.hotel || null);
  const [existingRooms, setExistingRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    ten_loaiphong: '',
    suc_chua: '2',
    dien_tich: '28',
    gia_moi_dem: '',
    gia_theo_gio: '',
    tien_ich_phong: ['Máy lạnh', 'Smart TV / Netflix'],
    mo_ta_them: '',
    tang: 1,
    so_luong_phong: 3,
    danh_sach_phong: '',
    ghi_chu_phong: '',
  });

  useEffect(() => {
    const loadHotelContext = async () => {
      setLoading(true);
      try {
        const [hotelRes, rtRes] = await Promise.all([
          apiClient.get(`/hotels/${hotelId}`),
          apiClient.get(`/hotels/${hotelId}/room-types`).catch(() => ({ data: { data: [] } })),
        ]);
        const h = hotelRes.data?.data || null;
        if (h) setHotelInfo(h);

        const roomTypes = rtRes.data?.data || [];
        const roomLists = await Promise.all(
          roomTypes.map((rt) =>
            apiClient
              .get(`/rooms/types/${rt.id_loaiphong}/rooms`)
              .then((r) => r.data?.data || [])
              .catch(() => [])
          )
        );
        const flatRooms = roomLists.flat();
        setExistingRooms(flatRooms);

        const maxFloor = flatRooms.reduce((mx, r) => Math.max(mx, Number(r.tang) || 1), 1);
        const suggestedFloor = flatRooms.length > 0 ? maxFloor : 1;
        setForm((prev) => ({
          ...prev,
          tang: suggestedFloor,
          danh_sach_phong: generateNextRoomNumbers(flatRooms, suggestedFloor, prev.so_luong_phong),
        }));
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadHotelContext();
  }, [hotelId]);

  const toggleFeature = (feature) => {
    setForm((prev) => ({
      ...prev,
      tien_ich_phong: prev.tien_ich_phong.includes(feature)
        ? prev.tien_ich_phong.filter((item) => item !== feature)
        : [...prev.tien_ich_phong, feature],
    }));
  };

  const handleFloorOrCountChange = (nextFloor, nextCount) => {
    const safeFloor = Math.max(1, Math.min(50, Number(nextFloor) || 1));
    const safeCount = Math.max(0, Math.min(30, Number(nextCount) || 0));
    setForm((prev) => ({
      ...prev,
      tang: safeFloor,
      so_luong_phong: safeCount,
      danh_sach_phong:
        safeCount > 0 ? generateNextRoomNumbers(existingRooms, safeFloor, safeCount) : '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const check = validateEditRoomTypeForm(form);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      const { createdRoomsCount } = await createVendorRoomTypeWithRooms(hotelId, form);
      const okMsg =
        createdRoomsCount > 0
          ? `Đã tạo loại phòng "${form.ten_loaiphong.trim()}" cùng ${createdRoomsCount} phòng mới!`
          : `Đã tạo loại phòng "${form.ten_loaiphong.trim()}" thành công!`;
      toast.success(okMsg);
      navigate('/vendor', {
        state: {
          activeTab: 'rooms',
          selectedHotelId: String(hotelId),
        },
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 140px)', padding: '24px 0 56px' }}>
      <div className="container">
        <div style={{ marginBottom: 20 }}>
          <Link
            to="/vendor"
            state={{ activeTab: 'rooms', selectedHotelId: String(hotelId) }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 13.5,
              fontWeight: 600,
              color: '#475569',
              marginBottom: 6,
            }}
          >
            <ArrowLeft size={16} /> Quay về Phòng &amp; Tình trạng
          </Link>
          <h1 className="section-title" style={{ marginBottom: 4 }}>
            Thêm loại phòng mới
          </h1>
          {hotelInfo && (
            <p style={{ fontSize: 14, color: '#64748b' }}>
              Khách sạn: <strong>{hotelInfo.ten_khachsan}</strong>
              {existingRooms.length > 0 ? ` · Hiện có ${existingRooms.length} phòng` : ''}
            </p>
          )}
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="card" style={{ padding: 36, textAlign: 'center', color: '#64748b' }}>
            Đang tải thông tin khách sạn...
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.4fr) minmax(300px, 0.95fr)',
                gap: 22,
                alignItems: 'start',
              }}
            >
              {/* CỘT TRÁI: THÔNG TIN LOẠI PHÒNG & TIỆN NGHI */}
              <div style={{ display: 'grid', gap: 20 }}>
                <div className="card" style={{ padding: 24 }}>
                  <h2
                    style={{
                      fontSize: 17,
                      fontWeight: 800,
                      marginBottom: 16,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <BedDouble size={18} color="#2563eb" /> Thông tin loại phòng
                  </h2>

                  <div style={{ display: 'grid', gap: 14 }}>
                    <div className="form-group">
                      <label className="label">Tên loại phòng *</label>
                      <input
                        className="input"
                        required
                        placeholder="VD: Deluxe Ocean View, Studio Ban Công..."
                        value={form.ten_loaiphong}
                        onChange={(e) => setForm({ ...form, ten_loaiphong: e.target.value })}
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: 14,
                      }}
                    >
                      <div className="form-group">
                        <label className="label">Sức chứa (người) *</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          className="input"
                          required
                          value={form.suc_chua}
                          onChange={(e) => setForm({ ...form, suc_chua: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="label">Diện tích (m²)</label>
                        <input
                          type="number"
                          min={5}
                          max={500}
                          className="input"
                          value={form.dien_tich}
                          onChange={(e) => setForm({ ...form, dien_tich: e.target.value })}
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: 14,
                      }}
                    >
                      <div className="form-group">
                        <label className="label">Giá mỗi đêm (VNĐ) *</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input"
                          required
                          placeholder="VD: 850,000"
                          value={formatNumberWithCommas(form.gia_moi_dem)}
                          onChange={(e) =>
                            setForm({ ...form, gia_moi_dem: parseNumberInput(e.target.value) })
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label className="label">Giá theo giờ (VNĐ/giờ — tùy chọn)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="input"
                          placeholder="Để trống: tự tính ~25% giá đêm"
                          value={formatNumberWithCommas(form.gia_theo_gio)}
                          onChange={(e) =>
                            setForm({ ...form, gia_theo_gio: parseNumberInput(e.target.value) })
                          }
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="label">Mô tả bổ sung về loại phòng</label>
                      <textarea
                        className="textarea"
                        rows={3}
                        placeholder="View thành phố, giường King size, phòng cách âm..."
                        value={form.mo_ta_them}
                        onChange={(e) => setForm({ ...form, mo_ta_them: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* TIỆN NGHI PHÒNG */}
                <div className="card" style={{ padding: 24 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <h2
                      style={{
                        fontSize: 17,
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                      }}
                    >
                      <Sparkles size={17} color="#2563eb" /> Tiện nghi trong phòng
                    </h2>
                    <span className="badge badge-info">
                      Đã chọn {form.tien_ich_phong.length}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {ROOM_FEATURE_OPTIONS.map((feat) => {
                      const checked = form.tien_ich_phong.includes(feat);
                      return (
                        <button
                          key={feat}
                          type="button"
                          onClick={() => toggleFeature(feat)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 9,
                            padding: '9px 12px',
                            borderRadius: 12,
                            border: checked ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                            background: checked ? '#eff6ff' : '#ffffff',
                            color: checked ? '#1d4ed8' : '#334155',
                            fontWeight: checked ? 700 : 500,
                            fontSize: 13.5,
                            cursor: 'pointer',
                            textAlign: 'left',
                          }}
                        >
                          <span
                            style={{
                              width: 19,
                              height: 19,
                              borderRadius: 6,
                              display: 'grid',
                              placeItems: 'center',
                              flexShrink: 0,
                              background: checked ? '#2563eb' : '#f1f5f9',
                              color: '#ffffff',
                            }}
                          >
                            {checked && <Check size={12} strokeWidth={3} />}
                          </span>
                          <span>{feat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI: KHỞI TẠO PHÒNG TỰ ĐỘNG TĂNG SỐ & LƯU */}
              <div style={{ display: 'grid', gap: 18, position: 'sticky', top: 88 }}>
                <div className="card" style={{ padding: 20 }}>
                  <h3
                    style={{
                      fontSize: 16,
                      fontWeight: 800,
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <Plus size={17} color="#2563eb" /> Khởi tạo phòng tự động
                  </h3>
                  <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 14 }}>
                    Có thể chọn bất kỳ tầng nào (VD: 101–103 loại 1, 104 loại 2; 201–203 loại 1, 204 loại 2) — số phòng tự động tăng nối tiếp không trùng.
                  </p>

                  <div style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="form-group">
                        <label className="label">Số lượng phòng</label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          className="input"
                          value={form.so_luong_phong}
                          onChange={(e) => handleFloorOrCountChange(form.tang, e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label className="label">Tầng</label>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          className="input"
                          value={form.tang}
                          onChange={(e) =>
                            handleFloorOrCountChange(e.target.value, form.so_luong_phong)
                          }
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="label">Danh sách số phòng (tự động sinh)</label>
                      <input
                        className="input"
                        placeholder="VD: 104, 105, 106"
                        value={form.danh_sach_phong}
                        onChange={(e) => setForm({ ...form, danh_sach_phong: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label className="label">Ghi chú phòng (tùy chọn)</label>
                      <input
                        className="input"
                        placeholder="VD: Ban công thoáng mát..."
                        value={form.ghi_chu_phong}
                        onChange={(e) => setForm({ ...form, ghi_chu_phong: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="card" style={{ padding: 20, display: 'grid', gap: 10 }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting}
                    style={{ width: '100%', height: 44 }}
                  >
                    <Save size={16} /> {submitting ? 'Đang tạo loại phòng...' : 'Lưu loại phòng mới'}
                  </button>
                  <Link
                    to="/vendor"
                    state={{ activeTab: 'rooms', selectedHotelId: String(hotelId) }}
                    className="btn btn-outline"
                    style={{ width: '100%' }}
                  >
                    Hủy &amp; Quay lại
                  </Link>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

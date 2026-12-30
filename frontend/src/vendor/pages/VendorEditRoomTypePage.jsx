import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BedDouble, Check, ChevronLeft, Save, Sparkles, X } from 'lucide-react';
import { getErrorMessage } from '../../shared/api/client';
import { ROOM_FEATURE_OPTIONS, parseRoomDescription } from '../../shared/utils/roomFeatures';
import { formatNumberWithCommas, parseNumberInput } from '../../shared/utils/format';
import { validateEditRoomTypeForm } from '../validators/vendorHotel.validator.js';
import { fetchVendorRoomTypeById, updateVendorRoomType } from '../services/vendorHotel.service.js';

export default function VendorEditRoomTypePage() {
  const { roomTypeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const stateRoomType = location.state?.roomType || null;
  const stateHotel = location.state?.hotel || null;

  const [loading, setLoading] = useState(!stateRoomType);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [hotelInfo, setHotelInfo] = useState(stateHotel);

  const [form, setForm] = useState(() => {
    if (!stateRoomType) {
      return {
        ten_loaiphong: '',
        suc_chua: '2',
        gia_moi_dem: '',
        gia_theo_gio: '',
        tien_ich_phong: [],
        mo_ta_them: '',
      };
    }
    const parsed = parseRoomDescription(stateRoomType.mo_ta_lp);
    return {
      ten_loaiphong: stateRoomType.ten_loaiphong || '',
      suc_chua: String(stateRoomType.suc_chua || 2),
      gia_moi_dem: stateRoomType.gia_moi_dem ?? '',
      gia_theo_gio: stateRoomType.gia_theo_gio ?? '',
      tien_ich_phong: parsed.selectedFeatures,
      mo_ta_them: parsed.extraNote,
    };
  });

  useEffect(() => {
    if (stateRoomType) return;

    const loadRoomType = async () => {
      setLoading(true);
      setError('');
      try {
        const { roomType, hotel } = await fetchVendorRoomTypeById(roomTypeId);
        if (!roomType) {
          setError('Không tìm thấy loại phòng này hoặc bạn không có quyền chỉnh sửa.');
          return;
        }
        const parsed = parseRoomDescription(roomType.mo_ta_lp);
        setHotelInfo(hotel);
        setForm({
          ten_loaiphong: roomType.ten_loaiphong || '',
          suc_chua: String(roomType.suc_chua || 2),
          gia_moi_dem: roomType.gia_moi_dem ?? '',
          gia_theo_gio: roomType.gia_theo_gio ?? '',
          tien_ich_phong: parsed.selectedFeatures,
          mo_ta_them: parsed.extraNote,
        });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    loadRoomType();
  }, [roomTypeId, stateRoomType]);

  const toggleFeature = (feature) => {
    setForm((prev) => ({
      ...prev,
      tien_ich_phong: prev.tien_ich_phong.includes(feature)
        ? prev.tien_ich_phong.filter((item) => item !== feature)
        : [...prev.tien_ich_phong, feature],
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
      await updateVendorRoomType(roomTypeId, form);
      const okMsg = `Đã cập nhật loại phòng "${form.ten_loaiphong.trim()}" thành công.`;
      toast.success(okMsg);
      navigate('/vendor', {
        state: {
          activeTab: 'rooms',
          selectedHotelId: hotelInfo?.id_khachsan ? String(hotelInfo.id_khachsan) : undefined,
          vendorSuccess: okMsg,
        },
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const backState = {
    activeTab: 'rooms',
    selectedHotelId: hotelInfo?.id_khachsan ? String(hotelInfo.id_khachsan) : undefined,
  };

  return (
    <div className="container section" style={{ maxWidth: 880 }}>
      <div style={{ marginBottom: 18 }}>
        <Link
          to="/vendor"
          state={backState}
          className="mbd-back-btn"
          style={{ marginBottom: 8, display: 'inline-flex' }}
        >
          <ChevronLeft size={17} /> Quay lại Quản lý Loại phòng &amp; Phòng
        </Link>
        <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BedDouble size={24} color="var(--primary)" /> Chỉnh sửa loại phòng
        </h1>
        {hotelInfo?.ten_khachsan && (
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>
            Thuộc khách sạn: <strong style={{ color: 'var(--text)' }}>{hotelInfo.ten_khachsan}</strong>
          </p>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Đang tải thông tin loại phòng...</div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Thông tin loại phòng</h2>

            <div className="acc-grid-2">
              <div className="field">
                <label>Tên loại phòng *</label>
                <input
                  className="input"
                  required
                  placeholder="Ví dụ: Phòng Tiêu Chuẩn / VIP Ban Công"
                  value={form.ten_loaiphong}
                  onChange={(e) => setForm({ ...form, ten_loaiphong: e.target.value })}
                />
              </div>

              <div className="field">
                <label>Sức chứa · người *</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  className="input"
                  required
                  value={form.suc_chua}
                  onChange={(e) => setForm({ ...form, suc_chua: e.target.value })}
                />
              </div>
            </div>

            <div className="acc-grid-2">
              <div className="field">
                <label>Giá mỗi đêm · VNĐ *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  className="input"
                  required
                  placeholder="Ví dụ: 350,000"
                  value={formatNumberWithCommas(form.gia_moi_dem)}
                  onChange={(e) =>
                    setForm({ ...form, gia_moi_dem: parseNumberInput(e.target.value) })
                  }
                />
              </div>

              <div className="field">
                <label>Giá theo giờ · VNĐ</label>
                <input
                  type="text"
                  inputMode="numeric"
                  className="input"
                  placeholder="Để trống nếu không cho đặt theo giờ"
                  value={formatNumberWithCommas(form.gia_theo_gio)}
                  onChange={(e) =>
                    setForm({ ...form, gia_theo_gio: parseNumberInput(e.target.value) })
                  }
                />
              </div>
            </div>
          </section>

          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 17, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} color="var(--primary)" /> Tiện ích &amp; đặc điểm phòng
              </h2>
              <span
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: 'var(--primary)',
                  background: 'var(--primary-soft)',
                  padding: '4px 12px',
                  borderRadius: 999,
                }}
              >
                Đang có {form.tien_ich_phong.length}/{ROOM_FEATURE_OPTIONS.length} tiện ích
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 10,
              }}
            >
              {ROOM_FEATURE_OPTIONS.map((feature) => {
                const active = form.tien_ich_phong.includes(feature);
                return (
                  <button
                    key={feature}
                    type="button"
                    onClick={() => toggleFeature(feature)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: active ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                      background: active ? '#eff6ff' : '#ffffff',
                      color: active ? 'var(--primary-hover)' : 'var(--text)',
                      fontWeight: 600,
                      fontSize: 13.5,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <span>{feature}</span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 999,
                        background: active ? 'var(--primary)' : '#f1f5f9',
                        color: active ? '#ffffff' : '#64748b',
                      }}
                    >
                      {active ? <Check size={12} /> : <X size={12} />}
                      {active ? 'Có' : 'Không'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Mô tả thêm</h2>
            <textarea
              rows={3}
              className="textarea"
              placeholder="Ví dụ: Giường Queen êm ái, đón nắng sáng, không gian yên tĩnh..."
              value={form.mo_ta_them}
              onChange={(e) => setForm({ ...form, mo_ta_them: e.target.value })}
            />
          </section>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Link to="/vendor" state={backState} className="btn btn-outline">
              Hủy
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Save size={15} /> {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

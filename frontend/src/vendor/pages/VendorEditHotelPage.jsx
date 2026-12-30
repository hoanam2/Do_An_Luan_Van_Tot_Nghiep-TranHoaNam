import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Building2,
  Check,
  Clock,
  ConciergeBell,
  Eye,
  Image as ImageIcon,
  Save,
  Sparkles,
  Ticket,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import {
  getCustomHotelImages,
  getHotelCover,
  getStatusBadge,
  PROPERTY_TYPE_OPTIONS,
  saveCustomHotelImages,
} from '../../shared/utils/format';
import { compressImageFile, fetchHotelMeta } from '../services/vendorHotel.service';

/**
 * Trang riêng Chỉnh sửa Khách sạn & Tiện ích (/vendor/hotels/:hotelId/edit)
 * thuộc cụm Nhà cung cấp (vendor/pages/).
 */
export default function VendorEditHotelPage() {
  const { hotelId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [syncingAi, setSyncingAi] = useState(false);
  const [error, setError] = useState('');

  const [locations, setLocations] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [hotelMeta, setHotelMeta] = useState(null);

  const [form, setForm] = useState({
    ten_khachsan: '',
    id_diadiem: '',
    dia_chi: '',
    loai_hinh: 'KHACH_SAN',
    cho_phep_dat_theo_gio: false,
    mo_ta: '',
    tien_ich_ids: [],
  });

  const [coverImage, setCoverImage] = useState('');
  const [coverUrlInput, setCoverUrlInput] = useState('');
  const [existingRoomImages, setExistingRoomImages] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [meta, hotelRes] = await Promise.all([
          fetchHotelMeta(),
          apiClient.get(`/hotels/${hotelId}`),
        ]);
        const h = hotelRes.data?.data;
        if (!h) {
          setError('Không tìm thấy thông tin khách sạn.');
          return;
        }
        setLocations(meta.locations);
        setAmenities(meta.amenities);
        setHotelMeta(h);

        setForm({
          ten_khachsan: h.ten_khachsan || '',
          id_diadiem: String(h.id_diadiem || meta.defaultLocationId || ''),
          dia_chi: h.dia_chi || '',
          loai_hinh: h.loai_hinh || 'KHACH_SAN',
          cho_phep_dat_theo_gio: Boolean(h.cho_phep_dat_theo_gio),
          mo_ta: h.mo_ta || '',
          tien_ich_ids: (h.tien_ich || []).map((t) => Number(t.id_tienich)),
        });

        const custom = getCustomHotelImages(h.id_khachsan);
        setCoverImage(custom.cover || '');
        setCoverUrlInput(custom.cover && custom.cover.startsWith('http') ? custom.cover : '');
        setExistingRoomImages(custom.roomImages || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [hotelId]);

  const toggleAmenity = (amId) => {
    setForm((prev) => {
      const exists = prev.tien_ich_ids.includes(amId);
      return {
        ...prev,
        tien_ich_ids: exists
          ? prev.tien_ich_ids.filter((id) => id !== amId)
          : [...prev.tien_ich_ids, amId],
      };
    });
  };

  const handleUploadCover = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setCoverImage(dataUrl);
      setCoverUrlInput('');
      toast.success('Đã tải ảnh bìa mới.');
    } catch {
      toast.error('Không thể xử lý ảnh. Vui lòng thử ảnh khác.');
    } finally {
      e.target.value = '';
    }
  };

  const handleApplyCoverUrl = () => {
    const url = coverUrlInput.trim();
    if (!url) return;
    setCoverImage(url);
    toast.success('Đã cập nhật đường dẫn ảnh bìa.');
  };

  const handleSyncAi = async () => {
    setSyncingAi(true);
    try {
      await apiClient.post(`/ai/embeddings/hotel/${hotelId}`);
      toast.success('Đã đồng bộ vector tìm kiếm AI cho khách sạn!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncingAi(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.ten_khachsan.trim() || !form.dia_chi.trim() || !form.id_diadiem) {
      setError('Vui lòng nhập đầy đủ Tên khách sạn, Địa điểm và Địa chỉ.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.put(`/hotels/${hotelId}`, {
        ten_khachsan: form.ten_khachsan.trim(),
        id_diadiem: Number(form.id_diadiem),
        dia_chi: form.dia_chi.trim(),
        loai_hinh: form.loai_hinh,
        cho_phep_dat_theo_gio: Boolean(form.cho_phep_dat_theo_gio),
        mo_ta: form.mo_ta.trim(),
        tien_ich_ids: form.tien_ich_ids,
      });

      if (coverImage || existingRoomImages.length > 0) {
        saveCustomHotelImages(hotelId, {
          cover: coverImage,
          roomImages: existingRoomImages,
        });
      }

      navigate('/vendor', {
        state: {
          activeTab: 'hotels',
          vendorSuccess: `Đã cập nhật thông tin & tiện ích cho "${form.ten_khachsan.trim()}" thành công!`,
        },
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const previewCover = coverImage || (hotelMeta ? getHotelCover(hotelMeta.id_khachsan, hotelMeta) : '');
  const statusBadge = hotelMeta ? getStatusBadge(hotelMeta.trang_thai_duyet) : null;

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 140px)', padding: '24px 0 56px' }}>
      <div className="container">
        {/* Thanh tiêu đề & lối tắt quay về Kênh NCC */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div>
            <Link
              to="/vendor"
              state={{ activeTab: 'hotels' }}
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
              <ArrowLeft size={16} /> Quay về Danh sách khách sạn
            </Link>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 className="section-title" style={{ marginBottom: 0 }}>
                Chỉnh sửa khách sạn &amp; Tiện ích
              </h1>
              {statusBadge && <span className={`badge ${statusBadge.cls}`}>{statusBadge.label}</span>}
            </div>
          </div>

          {/* Lối tắt nhanh sang các mục liên quan của khách sạn */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link to={`/hotels/${hotelId}`} className="btn btn-outline btn-sm">
              <Eye size={14} /> Xem trang KS
            </Link>
            <Link
              to="/vendor"
              state={{ activeTab: 'rooms', selectedHotelId: String(hotelId) }}
              className="btn btn-outline btn-sm"
            >
              <BedDouble size={14} /> Quản lý Phòng
            </Link>
            <Link
              to="/vendor"
              state={{ activeTab: 'services', selectedHotelId: String(hotelId) }}
              className="btn btn-outline btn-sm"
            >
              <ConciergeBell size={14} /> Dịch vụ
            </Link>
            <Link
              to="/vendor"
              state={{ activeTab: 'vouchers', selectedHotelId: String(hotelId) }}
              className="btn btn-outline btn-sm"
            >
              <Ticket size={14} /> Voucher
            </Link>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleSyncAi}
              disabled={syncingAi}
            >
              <Sparkles size={14} /> {syncingAi ? 'Đang đồng bộ...' : 'Đồng bộ AI'}
            </button>
          </div>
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
                gridTemplateColumns: 'minmax(0, 1.45fr) minmax(300px, 0.95fr)',
                gap: 22,
                alignItems: 'start',
              }}
            >
              {/* CỘT TRÁI: THÔNG TIN CƠ BẢN + TIỆN ÍCH */}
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
                    <Building2 size={18} color="#2563eb" /> Thông tin cơ bản
                  </h2>

                  <div style={{ display: 'grid', gap: 14 }}>
                    <div className="form-group">
                      <label className="label">Tên khách sạn *</label>
                      <input
                        className="input"
                        required
                        value={form.ten_khachsan}
                        onChange={(e) => setForm({ ...form, ten_khachsan: e.target.value })}
                        placeholder="VD: Maison Indochine Boutique Quận 3"
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: 14,
                      }}
                    >
                      <div className="form-group">
                        <label className="label">Khu vực / Địa điểm *</label>
                        <RoundedSelect
                          value={String(form.id_diadiem)}
                          options={[
                            { value: '', label: '-- Chọn địa điểm --' },
                            ...locations.map((loc) => ({
                              value: String(loc.id_diadiem),
                              label: `${loc.quan_huyen}, ${loc.tinh_thanh}`,
                            })),
                          ]}
                          onChange={(nextVal) => setForm({ ...form, id_diadiem: nextVal })}
                        />
                      </div>

                      <div className="form-group">
                        <label className="label">Loại hình lưu trú</label>
                        <RoundedSelect
                          value={form.loai_hinh}
                          options={PROPERTY_TYPE_OPTIONS}
                          onChange={(nextVal) => setForm({ ...form, loai_hinh: nextVal })}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="label">Địa chỉ chi tiết *</label>
                      <input
                        className="input"
                        required
                        value={form.dia_chi}
                        onChange={(e) => setForm({ ...form, dia_chi: e.target.value })}
                        placeholder="Số nhà, tên đường, phường/xã..."
                      />
                    </div>

                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: '#f0f9ff',
                        border: '1px solid #bae6fd',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Clock size={18} color="#0284c7" />
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
                            Cho phép đặt phòng theo giờ
                          </div>
                          <div style={{ fontSize: 12.5, color: '#475569' }}>
                            Hỗ trợ khung giờ linh hoạt 09:00 – 22:00 (kèm 30 phút vệ sinh phòng)
                          </div>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={form.cho_phep_dat_theo_gio}
                        onChange={(e) =>
                          setForm({ ...form, cho_phep_dat_theo_gio: e.target.checked })
                        }
                        style={{ width: 20, height: 20, cursor: 'pointer' }}
                      />
                    </div>

                    <div className="form-group">
                      <label className="label">Mô tả khách sạn (giúp AI gợi ý chính xác hơn)</label>
                      <textarea
                        className="textarea"
                        rows={4}
                        value={form.mo_ta}
                        onChange={(e) => setForm({ ...form, mo_ta: e.target.value })}
                        placeholder="Giới thiệu không gian, vị trí, điểm nổi bật của khách sạn..."
                      />
                    </div>
                  </div>
                </div>

                {/* KHỐI TIỆN ÍCH KHÁCH SẠN */}
                <div className="card" style={{ padding: 24 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <h2 style={{ fontSize: 17, fontWeight: 800 }}>
                      Tiện ích khách sạn
                    </h2>
                    <span className="badge badge-info">
                      Đã chọn {form.tien_ich_ids.length}/{amenities.length} tiện ích
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                      gap: 10,
                    }}
                  >
                    {amenities.map((am) => {
                      const amId = Number(am.id_tienich);
                      const checked = form.tien_ich_ids.includes(amId);
                      return (
                        <button
                          key={amId}
                          type="button"
                          onClick={() => toggleAmenity(amId)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 12px',
                            borderRadius: 12,
                            border: checked ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                            background: checked ? '#eff6ff' : '#ffffff',
                            color: checked ? '#1d4ed8' : '#334155',
                            fontWeight: checked ? 700 : 500,
                            fontSize: 13.5,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <span
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 6,
                              display: 'grid',
                              placeItems: 'center',
                              flexShrink: 0,
                              background: checked ? '#2563eb' : '#f1f5f9',
                              color: '#ffffff',
                            }}
                          >
                            {checked && <Check size={13} strokeWidth={3} />}
                          </span>
                          <span>{am.ten_tienich}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* CỘT PHẢI: ẢNH BÌA & LƯU THAY ĐỔI */}
              <div style={{ display: 'grid', gap: 18, position: 'sticky', top: 88 }}>
                <div className="card" style={{ padding: 20 }}>
                  <h3
                    style={{
                      fontSize: 16,
                      fontWeight: 800,
                      marginBottom: 12,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <ImageIcon size={17} color="#2563eb" /> Ảnh bìa khách sạn
                  </h3>

                  <div
                    style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      height: 200,
                      background: '#e2e8f0',
                      marginBottom: 14,
                    }}
                  >
                    {previewCover && (
                      <img
                        src={previewCover}
                        alt={form.ten_khachsan || 'Ảnh bìa khách sạn'}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                  </div>

                  <div style={{ display: 'grid', gap: 10 }}>
                    <label
                      className="btn btn-outline btn-sm"
                      style={{ width: '100%', cursor: 'pointer', justifyContent: 'center' }}
                    >
                      <Upload size={14} /> Tải ảnh mới từ máy
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleUploadCover}
                      />
                    </label>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        className="input"
                        style={{ fontSize: 13 }}
                        placeholder="Hoặc dán URL ảnh (https://...)"
                        value={coverUrlInput}
                        onChange={(e) => setCoverUrlInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={handleApplyCoverUrl}
                      >
                        Áp dụng
                      </button>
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
                    <Save size={16} /> {submitting ? 'Đang lưu thay đổi...' : 'Lưu thông tin & tiện ích'}
                  </button>
                  <Link
                    to="/vendor"
                    state={{ activeTab: 'hotels' }}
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

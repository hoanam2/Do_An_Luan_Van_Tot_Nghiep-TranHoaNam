import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  BedDouble,
  Building2,
  Check,
  ChevronLeft,
  Image as ImageIcon,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import VendorRoomTypeCard from '../components/VendorRoomTypeCard';
import { PROPERTY_TYPE_OPTIONS } from '../../shared/utils/format';
import {
  MAX_ROOM_IMAGES,
  clampFloor,
  clampRoomCount,
  validateCreateHotelForm,
  validateImageUrl,
} from '../validators/vendorHotel.validator.js';
import {
  compressImageFile,
  createEmptyRoomType,
  createHotelWithRooms,
  fetchHotelMeta,
  generateRoomNumbers,
} from '../services/vendorHotel.service.js';

export default function VendorAddHotelPage() {
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    ten_khachsan: '',
    id_diadiem: '',
    dia_chi: '',
    loai_hinh: 'KHACH_SAN',
    cho_phep_dat_theo_gio: false,
    mo_ta: '',
    tien_ich_ids: [],
  });

  const [roomTypes, setRoomTypes] = useState([createEmptyRoomType()]);
  const [coverImage, setCoverImage] = useState('');
  const [coverUrlInput, setCoverUrlInput] = useState('');

  useEffect(() => {
    const loadMeta = async () => {
      setLoadingMeta(true);
      try {
        const meta = await fetchHotelMeta();
        setLocations(meta.locations);
        setAmenities(meta.amenities);
        if (meta.defaultLocationId) {
          setForm((prev) => ({ ...prev, id_diadiem: meta.defaultLocationId }));
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoadingMeta(false);
      }
    };
    loadMeta();
  }, []);

  const toggleAmenity = (id) => {
    const numId = Number(id);
    setForm((prev) => ({
      ...prev,
      tien_ich_ids: prev.tien_ich_ids.includes(numId)
        ? prev.tien_ich_ids.filter((x) => x !== numId)
        : [...prev.tien_ich_ids, numId],
    }));
  };

  const updateRoomType = (idx, field, value) => {
    setRoomTypes((prev) =>
      prev.map((rt, i) => (i === idx ? { ...rt, [field]: value } : rt))
    );
  };

  const updateRoomFloorAndCount = (idx, nextFloor, nextCount) => {
    const safeFloor = clampFloor(nextFloor);
    const safeCount = clampRoomCount(nextCount);
    setRoomTypes((prev) =>
      prev.map((rt, i) =>
        i === idx
          ? {
              ...rt,
              tang: String(safeFloor),
              so_luong_phong: safeCount,
              danh_sach_phong: generateRoomNumbers(safeFloor, safeCount),
            }
          : rt
      )
    );
  };

  const toggleRoomFeature = (idx, feature) => {
    setRoomTypes((prev) =>
      prev.map((rt, i) => {
        if (i !== idx) return rt;
        const current = rt.tien_ich_phong || [];
        return {
          ...rt,
          tien_ich_phong: current.includes(feature)
            ? current.filter((item) => item !== feature)
            : [...current, feature],
        };
      })
    );
  };

  const addRoomTypeRow = () => {
    setRoomTypes((prev) => [...prev, createEmptyRoomType(prev.length + 1, 2)]);
  };

  const removeRoomTypeRow = (idx) => {
    setRoomTypes((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleCoverFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      setCoverImage(await compressImageFile(file));
    } catch {
      setError('Không thể đọc tệp ảnh bìa. Vui lòng chọn ảnh định dạng JPG, PNG hoặc WEBP.');
    }
    e.target.value = '';
  };

  const handleSetCoverUrl = () => {
    const check = validateImageUrl(coverUrlInput, 'ảnh bìa');
    if (!check.valid) {
      if (check.error) setError(check.error);
      return;
    }
    setError('');
    setCoverImage(check.url);
    setCoverUrlInput('');
  };

  const handleRoomTypeFilesUpload = async (idx, e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError('');
    try {
      const remaining = Math.max(0, MAX_ROOM_IMAGES - (roomTypes[idx]?.images?.length || 0));
      if (remaining === 0) {
        e.target.value = '';
        return;
      }
      const compressed = await Promise.all(files.slice(0, remaining).map(compressImageFile));
      setRoomTypes((prev) =>
        prev.map((rt, i) => {
          if (i !== idx) return rt;
          const label = rt.imageLabelInput || 'Phòng ngủ';
          return {
            ...rt,
            images: [...(rt.images || []), ...compressed.map((url) => ({ url, label }))].slice(
              0,
              MAX_ROOM_IMAGES
            ),
          };
        })
      );
    } catch {
      setError('Không thể đọc tệp ảnh phòng. Vui lòng chọn ảnh định dạng JPG, PNG hoặc WEBP.');
    }
    e.target.value = '';
  };

  const handleAddRoomTypeUrl = (idx) => {
    const check = validateImageUrl(roomTypes[idx]?.imageUrlInput, 'ảnh phòng');
    if (!check.valid) {
      if (check.error) setError(check.error);
      return;
    }
    setError('');
    setRoomTypes((prev) =>
      prev.map((rt, i) => {
        if (i !== idx) return rt;
        const label = rt.imageLabelInput || 'Phòng ngủ';
        return {
          ...rt,
          images: [...(rt.images || []), { url: check.url, label }].slice(0, MAX_ROOM_IMAGES),
          imageUrlInput: '',
        };
      })
    );
  };

  const updateRoomTypeImageLabel = (idx, imgIdx, nextLabel) => {
    setRoomTypes((prev) =>
      prev.map((rt, i) =>
        i === idx
          ? {
              ...rt,
              images: (rt.images || []).map((item, j) =>
                j === imgIdx ? { ...item, label: nextLabel } : item
              ),
            }
          : rt
      )
    );
  };

  const removeRoomTypeImage = (idx, imgIdx) => {
    setRoomTypes((prev) =>
      prev.map((rt, i) =>
        i === idx
          ? { ...rt, images: (rt.images || []).filter((_, j) => j !== imgIdx) }
          : rt
      )
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validation = validateCreateHotelForm(form, roomTypes);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setSubmitting(true);
    try {
      const { totalCreatedTypes, totalCreatedRooms } = await createHotelWithRooms({
        form,
        validRoomTypes: validation.validRoomTypes,
        roomTypes,
        coverImage,
      });

      const extraMsg =
        totalCreatedTypes > 0
          ? ` kèm ${totalCreatedTypes} loại phòng và ${totalCreatedRooms} phòng`
          : '';

      const okMsg = `Đã tạo khách sạn "${form.ten_khachsan.trim()}"${extraMsg} thành công và gửi Quản trị viên phê duyệt.`;
      toast.success(okMsg);
      navigate('/vendor', {
        state: {
          vendorSuccess: okMsg,
        },
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const locationOptions = locations.map((loc) => ({
    value: String(loc.id_diadiem),
    label: `${loc.quan_huyen}, ${loc.tinh_thanh}`,
  }));

  return (
    <div className="container section" style={{ maxWidth: 920 }}>
      <div style={{ marginBottom: 18 }}>
        <Link
          to="/vendor"
          className="mbd-back-btn"
          style={{ marginBottom: 8, display: 'inline-flex' }}
        >
          <ChevronLeft size={17} /> Quay lại Kênh quản lý Nhà cung cấp
        </Link>
        <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Building2 size={24} color="var(--primary)" /> Thêm khách sạn mới
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 4 }}>
          Nhập thông tin cơ sở lưu trú, loại phòng, tên phòng, hình ảnh và các tiện ích nổi bật.
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loadingMeta ? (
        <div className="card">Đang tải danh mục địa điểm và tiện ích...</div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 1. Thông tin cơ bản */}
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Thông tin cơ bản</h2>

            <div className="field">
              <label>Tên khách sạn *</label>
              <input
                className="input"
                required
                placeholder="Ví dụ: Saigon Skyline Boutique Hotel"
                value={form.ten_khachsan}
                onChange={(e) => setForm({ ...form, ten_khachsan: e.target.value })}
              />
            </div>

            <div className="acc-grid-2">
              <div className="field">
                <label>Khu vực / Quận *</label>
                <RoundedSelect
                  value={form.id_diadiem}
                  options={locationOptions}
                  onChange={(val) => setForm({ ...form, id_diadiem: val })}
                />
              </div>

              <div className="field">
                <label>Loại hình lưu trú *</label>
                <RoundedSelect
                  value={form.loai_hinh}
                  options={PROPERTY_TYPE_OPTIONS}
                  onChange={(val) => setForm({ ...form, loai_hinh: val })}
                />
              </div>
            </div>

            <div className="field">
              <label>Địa chỉ chi tiết *</label>
              <input
                className="input"
                required
                placeholder="Số nhà, tên đường, phường..."
                value={form.dia_chi}
                onChange={(e) => setForm({ ...form, dia_chi: e.target.value })}
              />
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: 14,
                fontWeight: 600,
                cursor: 'pointer',
                padding: '10px 12px',
                borderRadius: 10,
                background: 'var(--primary-soft)',
              }}
            >
              <input
                type="checkbox"
                style={{ width: 17, height: 17, accentColor: 'var(--primary)' }}
                checked={form.cho_phep_dat_theo_gio}
                onChange={(e) => setForm({ ...form, cho_phep_dat_theo_gio: e.target.checked })}
              />
              <span>Hỗ trợ đặt phòng theo giờ</span>
            </label>

            <div className="field">
              <label>Mô tả khách sạn</label>
              <textarea
                rows={3}
                className="textarea"
                placeholder="Giới thiệu không gian phòng, vị trí thuận tiện, điểm nổi bật của khách sạn..."
                value={form.mo_ta}
                onChange={(e) => setForm({ ...form, mo_ta: e.target.value })}
              />
            </div>
          </section>

          {/* 2. Loại phòng, Tên phòng & Ảnh từng loại phòng */}
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 17, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <BedDouble size={19} color="var(--primary)" /> Loại phòng &amp; Tên phòng
              </h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={addRoomTypeRow}>
                <Plus size={14} /> Thêm loại phòng
              </button>
            </div>

            {roomTypes.map((rt, idx) => (
              <VendorRoomTypeCard
                key={`rt-${idx}`}
                index={idx}
                roomType={rt}
                canRemove={roomTypes.length > 1}
                allowHourly={form.cho_phep_dat_theo_gio}
                onRemove={() => removeRoomTypeRow(idx)}
                onChangeField={(field, val) => updateRoomType(idx, field, val)}
                onChangeFloorAndCount={(fl, cnt) => updateRoomFloorAndCount(idx, fl, cnt)}
                onToggleFeature={(feat) => toggleRoomFeature(idx, feat)}
                onUploadImages={(e) => handleRoomTypeFilesUpload(idx, e)}
                onAddImageUrl={() => handleAddRoomTypeUrl(idx)}
                onChangeImageLabel={(imgIdx, label) => updateRoomTypeImageLabel(idx, imgIdx, label)}
                onRemoveImage={(imgIdx) => removeRoomTypeImage(idx, imgIdx)}
              />
            ))}
          </section>

          {/* 3. Ảnh bìa khách sạn */}
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 17, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ImageIcon size={19} color="var(--primary)" /> Ảnh bìa khách sạn
              </h2>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Hiển thị ngoài trang danh sách và làm ảnh lớn trên trang chi tiết
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> {coverImage ? 'Đổi ảnh bìa từ máy' : 'Tải ảnh bìa từ máy'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverFileUpload}
                  style={{ display: 'none' }}
                />
              </label>

              <div style={{ display: 'flex', flex: 1, minWidth: 220, gap: 8 }}>
                <input
                  className="input"
                  placeholder="Hoặc dán link URL ảnh bìa https://..."
                  value={coverUrlInput}
                  onChange={(e) => setCoverUrlInput(e.target.value)}
                />
                <button type="button" className="btn btn-outline btn-sm" onClick={handleSetCoverUrl}>
                  <Link2 size={14} /> Dùng ảnh này
                </button>
              </div>
            </div>

            {coverImage ? (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: 380,
                  aspectRatio: '16 / 10',
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '2px solid var(--primary)',
                  background: '#e2e8f0',
                }}
              >
                <img
                  src={coverImage}
                  alt="Ảnh bìa khách sạn"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    left: 8,
                    background: 'var(--primary)',
                    color: '#fff',
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 6,
                  }}
                >
                  Ảnh bìa chính
                </span>
                <button
                  type="button"
                  onClick={() => setCoverImage('')}
                  aria-label="Xóa ảnh bìa"
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'rgba(220, 38, 38, 0.9)',
                    color: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ) : (
              <div
                style={{
                  border: '1.5px dashed #cbd5e1',
                  borderRadius: 10,
                  padding: '18px 14px',
                  textAlign: 'center',
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  background: '#f8fafc',
                }}
              >
                Chưa chọn ảnh bìa. Bạn có thể tải ảnh mặt tiền hoặc ảnh sảnh đẹp nhất của khách sạn.
              </div>
            )}
          </section>

          {/* 4. Tiện ích khách sạn */}
          <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800 }}>Tiện ích khách sạn</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {amenities.map((am) => {
                const active = form.tien_ich_ids.includes(Number(am.id_tienich));
                return (
                  <button
                    key={am.id_tienich}
                    type="button"
                    onClick={() => toggleAmenity(am.id_tienich)}
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                    style={{ borderRadius: 999 }}
                  >
                    {active && <Check size={13} />} {am.ten_tienich}
                  </button>
                );
              })}
            </div>
          </section>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Link to="/vendor" className="btn btn-outline">
              Hủy
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Đang lưu khách sạn & phòng...' : 'Lưu & Gửi duyệt khách sạn'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

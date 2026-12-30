import {
  Check,
  ImagePlus,
  Link2,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { ROOM_FEATURE_OPTIONS } from '../../shared/utils/roomFeatures';
import { formatNumberWithCommas, parseNumberInput } from '../../shared/utils/format';
import { MAX_ROOM_IMAGES, parseRoomNumbersInput } from '../validators/vendorHotel.validator.js';

const ROOM_IMAGE_LABELS = [
  { value: 'Phòng ngủ', label: 'Phòng ngủ' },
  { value: 'Phòng tắm', label: 'Phòng tắm' },
  { value: 'Ban công / View', label: 'Ban công / View' },
  { value: 'Sảnh lễ tân', label: 'Sảnh lễ tân' },
  { value: 'Tiện ích chung', label: 'Tiện ích chung' },
];

/**
 * Component giao diện thuần (UI Layer) cho một thẻ Loại phòng trong trang Thêm khách sạn.
 */
export default function VendorRoomTypeCard({
  index,
  roomType,
  canRemove,
  allowHourly,
  onRemove,
  onChangeField,
  onChangeFloorAndCount,
  onToggleFeature,
  onUploadImages,
  onAddImageUrl,
  onChangeImageLabel,
  onRemoveImage,
}) {
  const images = roomType.images || [];
  const roomPreviewList = parseRoomNumbersInput(roomType.danh_sach_phong);

  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 16,
        background: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 14.5, color: 'var(--primary)' }}>
          Loại phòng #{index + 1}
        </strong>
        {canRemove && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={onRemove}
          >
            <Trash2 size={13} /> Xóa
          </button>
        )}
      </div>

      <div className="acc-grid-2">
        <div className="field">
          <label>Tên loại phòng *</label>
          <input
            className="input"
            placeholder="Ví dụ: Phòng Tiêu Chuẩn / VIP Ban Công"
            value={roomType.ten_loaiphong}
            onChange={(e) => onChangeField('ten_loaiphong', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Giá mỗi đêm · VNĐ *</label>
          <input
            type="text"
            inputMode="numeric"
            className="input"
            placeholder="Ví dụ: 350,000"
            value={formatNumberWithCommas(roomType.gia_moi_dem)}
            onChange={(e) => onChangeField('gia_moi_dem', parseNumberInput(e.target.value))}
          />
        </div>
      </div>

      {allowHourly && (
        <div className="field" style={{ maxWidth: 360 }}>
          <label>Giá theo giờ · VNĐ</label>
          <input
            type="text"
            inputMode="numeric"
            className="input"
            placeholder="Ví dụ: 80,000"
            value={formatNumberWithCommas(roomType.gia_theo_gio)}
            onChange={(e) => onChangeField('gia_theo_gio', parseNumberInput(e.target.value))}
          />
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
        }}
      >
        <div className="field">
          <label>Sức chứa · người</label>
          <input
            type="number"
            min={1}
            max={12}
            className="input"
            value={roomType.suc_chua}
            onChange={(e) => onChangeField('suc_chua', e.target.value)}
          />
        </div>

        <div className="field">
          <label>Tầng</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '8px 10px', borderRadius: 10 }}
              aria-label="Giảm tầng"
              onClick={() =>
                onChangeFloorAndCount(
                  Math.max(1, (Number(roomType.tang) || 1) - 1),
                  roomType.so_luong_phong
                )
              }
            >
              <Minus size={14} />
            </button>
            <input
              type="number"
              min={1}
              max={99}
              className="input"
              style={{ textAlign: 'center', fontWeight: 700 }}
              value={roomType.tang}
              onChange={(e) => onChangeFloorAndCount(e.target.value, roomType.so_luong_phong)}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '8px 10px', borderRadius: 10 }}
              aria-label="Tăng tầng"
              onClick={() =>
                onChangeFloorAndCount((Number(roomType.tang) || 1) + 1, roomType.so_luong_phong)
              }
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        <div className="field">
          <label>Số lượng phòng</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '8px 10px', borderRadius: 10 }}
              aria-label="Giảm số lượng phòng"
              onClick={() =>
                onChangeFloorAndCount(
                  roomType.tang,
                  Math.max(1, (Number(roomType.so_luong_phong) || 1) - 1)
                )
              }
            >
              <Minus size={14} />
            </button>
            <input
              type="number"
              min={1}
              max={50}
              className="input"
              style={{ textAlign: 'center', fontWeight: 700 }}
              value={roomType.so_luong_phong}
              onChange={(e) => onChangeFloorAndCount(roomType.tang, e.target.value)}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '8px 10px', borderRadius: 10 }}
              aria-label="Tăng số lượng phòng"
              onClick={() =>
                onChangeFloorAndCount(roomType.tang, (Number(roomType.so_luong_phong) || 1) + 1)
              }
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="field">
        <label>Danh sách số phòng tạo tự động theo tầng</label>
        <input
          className="input"
          placeholder="Ví dụ: 101, 102, 103"
          value={roomType.danh_sach_phong}
          onChange={(e) => onChangeField('danh_sach_phong', e.target.value)}
        />
        {roomPreviewList.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            {roomPreviewList.map((roomCode, rIdx) => (
              <span
                key={`${index}-${roomCode}-${rIdx}`}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: '#eff6ff',
                  color: 'var(--primary)',
                  border: '1px solid #bfdbfe',
                }}
              >
                Phòng {roomCode}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={14} color="var(--primary)" /> Tiện ích &amp; đặc điểm phòng
        </label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
          {ROOM_FEATURE_OPTIONS.map((feature) => {
            const active = (roomType.tien_ich_phong || []).includes(feature);
            return (
              <button
                key={feature}
                type="button"
                onClick={() => onToggleFeature(feature)}
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                style={{ borderRadius: 999, fontSize: 12.5, padding: '6px 12px' }}
              >
                {active && <Check size={13} />} {feature}
              </button>
            );
          })}
        </div>
      </div>

      <div className="field">
        <label>Mô tả thêm</label>
        <input
          className="input"
          placeholder="Giường Queen size, đón nắng sáng, góc sống ảo..."
          value={roomType.mo_ta_lp}
          onChange={(e) => onChangeField('mo_ta_lp', e.target.value)}
        />
      </div>

      <div
        style={{
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 14,
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ fontWeight: 700, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ImagePlus size={15} color="var(--primary)" /> Ảnh phòng &amp; không gian · {images.length}/{MAX_ROOM_IMAGES}
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Hiển thị trên trang chi tiết khách sạn
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <RoundedSelect
            compact
            maxWidth={160}
            value={roomType.imageLabelInput || 'Phòng ngủ'}
            options={ROOM_IMAGE_LABELS}
            onChange={(val) => onChangeField('imageLabelInput', val)}
          />

          <label
            className="btn btn-outline btn-sm"
            style={{ cursor: images.length >= MAX_ROOM_IMAGES ? 'not-allowed' : 'pointer' }}
          >
            <Upload size={14} /> Tải ảnh phòng từ máy
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={images.length >= MAX_ROOM_IMAGES}
              onChange={onUploadImages}
              style={{ display: 'none' }}
            />
          </label>

          <div style={{ display: 'flex', flex: 1, minWidth: 200, gap: 8 }}>
            <input
              className="input"
              placeholder="Hoặc dán link URL ảnh phòng https://..."
              value={roomType.imageUrlInput || ''}
              onChange={(e) => onChangeField('imageUrlInput', e.target.value)}
              disabled={images.length >= MAX_ROOM_IMAGES}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onAddImageUrl}
              disabled={images.length >= MAX_ROOM_IMAGES}
            >
              <Link2 size={14} /> Thêm
            </button>
          </div>
        </div>

        {images.length > 0 ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))',
              gap: 10,
            }}
          >
            {images.map((item, imgIdx) => (
              <div
                key={`${index}-${imgIdx}-${item.url.slice(0, 24)}`}
                style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    aspectRatio: '16 / 11',
                    background: '#e2e8f0',
                    borderRadius: '11px 11px 0 0',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={item.url}
                    alt={item.label}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveImage(imgIdx)}
                    aria-label="Xóa ảnh phòng"
                    style={{
                      position: 'absolute',
                      top: 6,
                      right: 6,
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      border: 'none',
                      background: 'rgba(220, 38, 38, 0.9)',
                      color: '#fff',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ padding: 6 }}>
                  <RoundedSelect
                    compact
                    value={item.label}
                    options={ROOM_IMAGE_LABELS}
                    onChange={(val) => onChangeImageLabel(imgIdx, val)}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              border: '1.5px dashed #cbd5e1',
              borderRadius: 10,
              padding: '14px 12px',
              textAlign: 'center',
              fontSize: 12.5,
              color: 'var(--text-muted)',
              background: '#f8fafc',
            }}
          >
            Chưa có ảnh cho loại phòng này. Thêm tối đa {MAX_ROOM_IMAGES} ảnh phòng ngủ, phòng tắm, ban công...
          </div>
        )}
      </div>
    </div>
  );
}

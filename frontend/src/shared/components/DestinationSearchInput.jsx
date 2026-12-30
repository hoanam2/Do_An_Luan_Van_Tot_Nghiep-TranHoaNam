import { useCallback, useMemo, useRef, useState } from 'react';
import { Building2, ChevronDown, MapPin, X } from 'lucide-react';
import useClickOutside from '../hooks/useClickOutside';

/**
 * Combobox Địa điểm & Tìm tên khách sạn (đồng bộ giao diện với RoundedSelect dạng 2 dòng):
 * - Cho phép bấm vào gõ trực tiếp tên khách sạn / quận / địa chỉ để tìm kiếm.
 * - Vẫn giữ nguyên danh sách địa điểm xổ xuống để người dùng chọn nhanh bằng 1 click.
 */
const normalizeSearchText = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();

export default function DestinationSearchInput({
  label = 'Địa điểm / Khách sạn',
  cityValue,
  keyword = '',
  placeholder = 'Nhập tên khách sạn hoặc địa điểm...',
  cityOptions = [],
  hotels = [],
  onSelectCity,
  onKeywordChange,
  onSelectHotel,
}) {
  const [open, setOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [hasExplicitCity, setHasExplicitCity] = useState(false);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setIsTyping(false);
  }, []);

  useClickOutside(wrapRef, closeMenu, open);

  const selectedCityOpt = cityOptions.find((o) => o.value === cityValue) || cityOptions[0];
  const displayValue =
    isTyping || keyword ? keyword : hasExplicitCity ? selectedCityOpt?.label || '' : '';

  const q = normalizeSearchText(keyword);

  const matchedCities = useMemo(() => {
    if (!isTyping || !q) return cityOptions;
    return cityOptions.filter(
      (c) =>
        normalizeSearchText(c.label).includes(q) ||
        normalizeSearchText(c.value).includes(q)
    );
  }, [cityOptions, isTyping, q]);

  const matchedHotels = useMemo(() => {
    if (!q) return [];
    return hotels
      .filter((h) => {
        const hay = normalizeSearchText(
          `${h.ten_khachsan || ''} ${h.quan_huyen || ''} ${h.tinh_thanh || ''} ${h.dia_chi || ''}`
        );
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [hotels, q]);

  const handleFocus = () => {
    setOpen(true);
    // Nếu đang hiển thị tên thành phố mặc định (chưa gõ từ khóa), chọn sẵn text để gõ tên KS ngay
    if (!keyword && inputRef.current) {
      requestAnimationFrame(() => inputRef.current?.select());
    }
  };

  const handleInputChange = (e) => {
    const nextVal = e.target.value;
    setIsTyping(true);
    setOpen(true);
    onKeywordChange?.(nextVal);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setIsTyping(false);
    setHasExplicitCity(false);
    onKeywordChange?.('');
    inputRef.current?.focus();
    setOpen(true);
  };

  return (
    <div className="btd-wrap" ref={wrapRef}>
      <div
        className={`btd-trigger ${open ? 'open' : ''}`}
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
        style={{ cursor: 'text' }}
      >
        <div className="btd-trigger-text" style={{ flex: 1, minWidth: 0 }}>
          <span className="btd-label">{label}</span>
          <input
            ref={inputRef}
            type="text"
            className="btd-value"
            value={displayValue}
            placeholder={placeholder}
            onFocus={handleFocus}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setOpen(false);
                setIsTyping(false);
              }
            }}
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              width: '100%',
              padding: 0,
              fontWeight: 700,
              color: 'inherit',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {(keyword || hasExplicitCity) && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Xóa từ khóa"
              style={{
                border: 'none',
                background: '#f1f5f9',
                color: '#64748b',
                width: 22,
                height: 22,
                borderRadius: 999,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={13} />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Mở danh sách địa điểm"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((v) => !v);
            }}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 2,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              color: 'inherit',
            }}
          >
            <ChevronDown size={16} className={`btd-chevron ${open ? 'rotated' : ''}`} />
          </button>
        </div>
      </div>

      {open && (
        <div className="btd-menu" role="listbox" style={{ maxHeight: 340, overflowY: 'auto' }}>
          {/* Gợi ý khách sạn khớp tên khi người dùng đang gõ */}
          {matchedHotels.length > 0 && (
            <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: 6, marginBottom: 6 }}>
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#64748b',
                  padding: '6px 14px 4px',
                  textTransform: 'uppercase',
                }}
              >
                Khách sạn gợi ý
              </div>
              {matchedHotels.map((h) => (
                <button
                  key={h.id_khachsan}
                  type="button"
                  className="btd-option"
                  style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}
                  onClick={() => {
                    setIsTyping(false);
                    setOpen(false);
                    onSelectHotel?.(h);
                  }}
                >
                  <Building2 size={15} color="#2563eb" style={{ flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 13.5,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {h.ten_khachsan}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {h.quan_huyen}, {h.tinh_thanh}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Danh sách địa điểm du lịch xổ xuống */}
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: '#64748b',
              padding: '4px 14px',
              textTransform: 'uppercase',
            }}
          >
            Địa điểm phổ biến
          </div>
          {(matchedCities.length > 0 ? matchedCities : cityOptions).map((opt) => {
            const active = !keyword && opt.value === cityValue;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                className={`btd-option ${active ? 'active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', gap: 8 }}
                onClick={() => {
                  setIsTyping(false);
                  setHasExplicitCity(true);
                  onSelectCity?.(opt.value);
                  setOpen(false);
                }}
              >
                <MapPin size={14} color={active ? '#2563eb' : '#64748b'} style={{ flexShrink: 0 }} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

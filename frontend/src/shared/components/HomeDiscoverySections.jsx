import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Flame, Star, Tag } from 'lucide-react';
import { formatCurrency, formatPropertyType, getHotelCover } from '../utils/format';

/**
 * Hình 1: Khu vực "Bạn đã xem gần đây" (thẻ ngang gọn: ảnh trái, tên + tag + giá phải).
 */
export function RecentlyViewedSection({ hotels = [] }) {
  const railRef = useRef(null);
  if (!Array.isArray(hotels) || hotels.length === 0) return null;

  const scrollRail = (dir) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir === 'left' ? -356 : 356, behavior: 'smooth' });
  };

  return (
    <section className="section section-tight" id="recently-viewed">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            Bạn đã xem gần đây
          </h2>
        </div>

        <div className="category-carousel-wrap">
          <button
            type="button"
            className="cat-arrow cat-arrow-left"
            onClick={() => scrollRail('left')}
            aria-label="Trượt sang trái"
          >
            <ChevronLeft size={20} />
          </button>

          <div className="discovery-rail-track" ref={railRef} style={{ gap: 16 }}>
          {hotels.map((hotel) => {
            const isHourly = Boolean(hotel.cho_phep_dat_theo_gio && hotel.gia_theo_gio_thap_nhat);
            const displayPrice = isHourly
              ? Number(hotel.gia_theo_gio_thap_nhat) * 2
              : Number(hotel.gia_thap_nhat) || 0;
            const fakeOriginal = displayPrice > 0 ? Math.round((displayPrice * 1.15) / 10000) * 10000 : 0;

            return (
              <Link
                key={hotel.id_khachsan}
                to={`/hotels/${hotel.id_khachsan}`}
                className="hotel-hover-card"
                style={{
                  flex: '0 0 320px',
                  display: 'flex',
                  background: '#ffffff',
                  borderRadius: 16,
                  border: '1px solid var(--border)',
                  overflow: 'hidden',
                  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)',
                }}
              >
                <div style={{ width: 118, height: 112, flexShrink: 0, overflow: 'hidden' }}>
                  <img
                    src={getHotelCover(hotel.id_khachsan, hotel)}
                    alt={hotel.ten_khachsan}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    className="hotel-hover-title"
                    style={{
                      fontWeight: 700,
                      fontSize: 14,
                      color: '#0f172a',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {hotel.ten_khachsan}
                  </div>

                  <div>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: '#ea580c',
                        background: '#fff7ed',
                        borderRadius: 6,
                        padding: '2px 7px',
                        marginBottom: 4,
                      }}
                    >
                      <Tag size={11} /> {isHourly ? 'Theo giờ' : formatPropertyType(hotel.loai_hinh)}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15, color: '#0f172a' }}>
                        {displayPrice > 0 ? formatCurrency(displayPrice) : 'Xem giá'}
                      </strong>
                      {fakeOriginal > displayPrice && (
                        <span
                          style={{
                            fontSize: 12,
                            color: '#94a3b8',
                            textDecoration: 'line-through',
                          }}
                        >
                          {formatCurrency(fakeOriginal)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
          </div>

          <button
            type="button"
            className="cat-arrow cat-arrow-right"
            onClick={() => scrollRail('right')}
            aria-label="Trượt sang phải"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * Hình 2: Thanh trượt 4 cột chuẩn Go2Joy dùng cho "StayWithUs gợi ý" và "Top được bình chọn".
 */
export function DiscoveryHotelRail({
  id,
  title,
  subtitle,
  hotels = [],
  onViewAll,
  highlightFirstBadge = 'Nổi bật',
}) {
  const railRef = useRef(null);

  if (!Array.isArray(hotels) || hotels.length === 0) return null;

  const scroll = (dir) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir === 'left' ? -340 : 340, behavior: 'smooth' });
  };

  return (
    <section className="section section-tight" id={id}>
      <div className="container">
        <div
          className="section-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 }}
        >
          <div>
            <h2 className="section-title" style={{ margin: 0 }}>
              {title}
            </h2>
            {subtitle && (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>{subtitle}</p>
            )}
          </div>
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              style={{
                background: 'none',
                border: 'none',
                color: '#0f172a',
                fontWeight: 700,
                fontSize: 14,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 2,
              }}
            >
              Xem tất cả <ChevronRight size={16} />
            </button>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            aria-label="Trượt sang trái"
            className="discovery-rail-arrow"
            onClick={() => scroll('left')}
            style={{
              position: 'absolute',
              left: -14,
              top: '38%',
              zIndex: 4,
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              boxShadow: '0 4px 12px rgba(15,23,42,0.12)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={18} />
          </button>

          <div ref={railRef} className="discovery-rail-track">
            {hotels.map((hotel, idx) => {
              const isHourly = Boolean(hotel.cho_phep_dat_theo_gio && hotel.gia_theo_gio_thap_nhat);
              const displayPrice = isHourly
                ? Number(hotel.gia_theo_gio_thap_nhat) * 2
                : Number(hotel.gia_thap_nhat) || 0;
              const unitLabel = isHourly ? '/ 2 giờ' : '/ đêm';
              const rating = Number(hotel.diem_danh_gia || 0);
              const reviews = Number(hotel.so_luot_danh_gia || 0);

              return (
                <Link
                  key={hotel.id_khachsan}
                  to={`/hotels/${hotel.id_khachsan}`}
                  className="hotel-hover-card"
                  style={{
                    flex: '0 0 268px',
                    background: '#ffffff',
                    borderRadius: 16,
                    border: '1px solid #f1f5f9',
                    overflow: 'hidden',
                    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ position: 'relative', height: 168, overflow: 'hidden' }}>
                    <img
                      src={getHotelCover(hotel.id_khachsan, hotel)}
                      alt={hotel.ten_khachsan}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    {idx < 2 && highlightFirstBadge && (
                      <span
                        style={{
                          position: 'absolute',
                          left: 10,
                          bottom: 10,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          background: '#ea580c',
                          color: '#ffffff',
                          fontSize: 11.5,
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 7,
                        }}
                      >
                        <Flame size={12} /> {highlightFirstBadge}
                      </span>
                    )}
                  </div>

                  <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <div
                      className="hotel-hover-title"
                      style={{
                        fontWeight: 700,
                        fontSize: 15,
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {hotel.ten_khachsan}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 12.5,
                        color: '#475569',
                      }}
                    >
                      <Star size={13} fill="#f59e0b" color="#f59e0b" />
                      <strong style={{ color: '#0f172a' }}>{rating > 0 ? rating.toFixed(1) : 'Mới'}</strong>
                      <span>({reviews})</span>
                      <span>·</span>
                      <span
                        style={{
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {hotel.quan_huyen || hotel.tinh_thanh}
                      </span>
                    </div>

                    <div>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11.5,
                          fontWeight: 700,
                          color: '#ea580c',
                          background: '#fff7ed',
                          borderRadius: 6,
                          padding: '2px 8px',
                        }}
                      >
                        <Tag size={11} /> {isHourly ? 'Theo giờ & Qua đêm' : formatPropertyType(hotel.loai_hinh)}
                      </span>
                    </div>

                    <div style={{ marginTop: 'auto', paddingTop: 6 }}>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>Chỉ từ</div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                        <strong style={{ fontSize: 16, color: '#0f172a' }}>
                          {displayPrice > 0 ? formatCurrency(displayPrice) : 'Xem chi tiết'}
                        </strong>
                        {displayPrice > 0 && (
                          <span style={{ fontSize: 12, color: '#64748b' }}>{unitLabel}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Trượt sang phải"
            className="discovery-rail-arrow"
            onClick={() => scroll('right')}
            style={{
              position: 'absolute',
              right: -14,
              top: '38%',
              zIndex: 4,
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              boxShadow: '0 4px 12px rgba(15,23,42,0.12)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}

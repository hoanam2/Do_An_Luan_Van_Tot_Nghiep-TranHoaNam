import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, Flame, Sparkles, Star, Tag } from 'lucide-react';
import { formatCurrency, getHotelCover } from '../utils/format';

export default function NewHotelsSection({
  hotels = [],
  hourlyDate,
  hourlyStart,
  checkIn,
  checkOut,
  onViewAll,
}) {
  const railRef = useRef(null);

  if (!hotels.length) return null;

  const scrollNext = () => {
    railRef.current?.scrollBy({ left: 360, behavior: 'smooth' });
  };

  return (
    <section className="section section-tight" id="new-hotels">
      <div className="container">
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 className="section-title">Khách sạn mới</h2>
          <button
            type="button"
            className="section-link"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
            onClick={onViewAll}
          >
            Xem tất cả <ChevronRight size={16} />
          </button>
        </div>

        <div className="deals-rail-wrap">
          <div className="new-hotel-rail" ref={railRef}>
            {hotels.map((hotel, idx) => {
              const isHourly = Boolean(hotel.cho_phep_dat_theo_gio && hotel.gia_theo_gio_thap_nhat);
              const displayPrice = isHourly
                ? Number(hotel.gia_theo_gio_thap_nhat) * 2
                : Number(hotel.gia_thap_nhat || 0);
              const ratingVal = Number(hotel.diem_danh_gia || 0);
              const reviewCount = Number(hotel.so_luot_danh_gia || 0);
              const detailUrl = isHourly
                ? `/hotels/${hotel.id_khachsan}?bookingMode=THEO_GIO&checkIn=${hourlyDate}&startTime=${encodeURIComponent(
                    hourlyStart
                  )}&hours=2`
                : `/hotels/${hotel.id_khachsan}?bookingMode=THEO_DEM&checkIn=${checkIn}&checkOut=${checkOut}`;

              return (
                <Link key={hotel.id_khachsan} to={detailUrl} className="new-hotel-card">
                  <div className="new-hotel-img-wrap">
                    <img src={getHotelCover(hotel.id_khachsan, hotel)} alt={hotel.ten_khachsan} />
                    <div className="new-hotel-badges">
                      {idx === 0 && (
                        <span className="nh-badge-hot">
                          <Flame size={11} /> Hot
                        </span>
                      )}
                      <span className="nh-badge-new">
                        <Sparkles size={11} /> Mới
                      </span>
                      {isHourly && (
                        <span className="nh-badge-hourly">
                          <Clock size={11} /> Theo giờ
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="new-hotel-body">
                    <div className="new-hotel-name">{hotel.ten_khachsan}</div>
                    <div className="new-hotel-meta">
                      {reviewCount > 0 ? (
                        <>
                          <Star size={12} fill="#f59e0b" color="#f59e0b" />
                          <strong style={{ color: 'var(--text)' }}>{ratingVal.toFixed(1)}</strong>
                          <span>({reviewCount}) ·</span>
                        </>
                      ) : null}
                      <span>{hotel.quan_huyen || hotel.tinh_thanh}</span>
                    </div>
                    {isHourly && (
                      <span className="new-hotel-deal-pill">
                        <Tag size={11} /> Thuê 2h / 3h & Qua đêm
                      </span>
                    )}
                    <div className="new-hotel-price-block">
                      {isHourly ? (
                        <>
                          <div className="new-hotel-from">Từ</div>
                          <div className="new-hotel-price" style={{ whiteSpace: 'nowrap' }}>
                            {formatCurrency(displayPrice)}{' '}
                            <span style={{ whiteSpace: 'nowrap' }}>/ 2 giờ</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="new-hotel-from">Theo ngày / Qua đêm</div>
                          <div className="new-hotel-price" style={{ fontSize: 14.5, color: '#0f766e' }}>
                            Xem giá chi tiết
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <button
            type="button"
            className="cat-arrow cat-arrow-right"
            onClick={scrollNext}
            aria-label="Xem thêm khách sạn mới"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </section>
  );
}

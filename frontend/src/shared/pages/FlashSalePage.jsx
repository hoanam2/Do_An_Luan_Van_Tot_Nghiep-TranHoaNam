import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock, Copy, Flame, MapPin, Star, Ticket, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../api/client';
import RoundedSelect from '../components/RoundedSelect';
import { useUserLocation } from '../context/LocationContext';
import {
  buildHotelDetailUrl,
  formatCurrency,
  formatPropertyType,
  getHotelCover,
} from '../utils/format';

const INITIAL_VISIBLE = 8;
const pad2 = (n) => String(n).padStart(2, '0');

const FLASH_VOUCHERS = [
  { code: 'FLASH50K', title: 'Giảm ngay 50K', desc: 'Áp dụng mọi đơn đặt phòng Flash Sale' },
  { code: 'STAY15', title: 'Giảm 15% toàn sàn', desc: 'Đặt phòng Theo giờ & Qua đêm' },
  { code: 'HOURLY30K', title: 'Theo giờ giảm 30K', desc: 'Khung giờ linh hoạt 09:00 – 22:00' },
];

const PRICE_FILTER_OPTIONS = [
  { value: 'all', label: 'Tất cả mức giá' },
  { value: 'under500k', label: 'Dưới 500.000₫' },
  { value: '500k_1m', label: '500.000₫ – 1.000.000₫' },
  { value: '1m_2m', label: '1.000.000₫ – 2.000.000₫' },
  { value: 'over2m', label: 'Trên 2.000.000₫' },
];

const BOOKING_MODE_OPTIONS = [
  { value: 'all', label: 'Tất cả hình thức đặt' },
  { value: 'hourly', label: 'Đặt theo giờ' },
  { value: 'overnight', label: 'Qua đêm / Theo ngày' },
];

const SORT_OPTIONS = [
  { value: 'discount_desc', label: 'Giảm sâu nhất' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' },
  { value: 'rating_desc', label: 'Đánh giá cao nhất' },
];

export default function FlashSalePage() {
  const { selectedCity } = useUserLocation();
  // State cục bộ: chọn xem Flash Sale ở thành phố khác KHÔNG làm thay đổi vị trí thực của user trên Navbar
  const [activeCity, setActiveCity] = useState(selectedCity || 'ALL');
  const [priceFilter, setPriceFilter] = useState('all');
  const [propertyFilter, setPropertyFilter] = useState('all');
  const [bookingModeFilter, setBookingModeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('discount_desc');
  const [showAll, setShowAll] = useState(false);

  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [countdownSec, setCountdownSec] = useState(2 * 3600 + 38 * 60 + 45);

  useEffect(() => {
    const t = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 3 * 3600));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        // API /hotels giới hạn tối đa 50 bản ghi/trang -> tải đủ tất cả các trang để bộ lọc có đủ dữ liệu mọi mức giá & loại hình
        const firstRes = await apiClient.get('/hotels', {
          params: { sort_by: 'price_asc', page: 1, limit: 50 },
        });
        const firstData = firstRes.data?.data || [];
        const totalPages = Number(firstRes.data?.pagination?.total_pages || 1);

        if (totalPages > 1) {
          const restReqs = [];
          for (let p = 2; p <= totalPages; p += 1) {
            restReqs.push(
              apiClient.get('/hotels', {
                params: { sort_by: 'price_asc', page: p, limit: 50 },
              })
            );
          }
          const restRes = await Promise.all(restReqs);
          const allHotels = [
            ...firstData,
            ...restRes.flatMap((r) => r.data?.data || []),
          ];
          setHotels(allHotels);
        } else {
          setHotels(firstData);
        }
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const cities = useMemo(() => {
    const set = new Set(hotels.map((h) => h.tinh_thanh).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [hotels]);

  const enrichedHotels = useMemo(
    () =>
      hotels.map((h, idx) => {
        const discountPct = [18, 15, 22, 14, 20, 16][idx % 6];
        const canHourly = Boolean(h.cho_phep_dat_theo_gio && h.gia_theo_gio_thap_nhat);
        const nightlyPrice = Number(h.gia_thap_nhat) || 950000;
        const hourly2hPrice = canHourly ? Number(h.gia_theo_gio_thap_nhat) * 2 : null;

        // Khi chọn lọc "Qua đêm / Theo ngày" thì hiển thị & lọc theo giá qua đêm;
        // khi chọn "Đặt theo giờ" (hoặc mặc định với cơ sở có đặt theo giờ) thì hiển thị theo giá 2 giờ.
        const showAsHourly =
          bookingModeFilter === 'hourly'
            ? canHourly
            : bookingModeFilter === 'overnight'
              ? false
              : canHourly;
        const salePrice = showAsHourly && hourly2hPrice ? hourly2hPrice : nightlyPrice;
        const originalPrice = Math.round(salePrice / (1 - discountPct / 100));
        const saved = Math.max(0, originalPrice - salePrice);
        return {
          ...h,
          canHourly,
          isHourly: showAsHourly,
          discountPct,
          salePrice,
          originalPrice,
          saved,
        };
      }),
    [hotels, bookingModeFilter]
  );

  const propertyTypeOptions = useMemo(() => {
    const types = Array.from(
      new Set(hotels.map((h) => h.loai_hinh).filter(Boolean))
    );
    return [
      { value: 'all', label: 'Tất cả loại hình' },
      ...types.map((t) => ({ value: t, label: formatPropertyType(t) })),
    ];
  }, [hotels]);

  const filteredDeals = useMemo(() => {
    const list = enrichedHotels.filter((h) => {
      if (activeCity !== 'ALL' && h.tinh_thanh !== activeCity) return false;
      if (propertyFilter !== 'all' && h.loai_hinh !== propertyFilter) return false;
      if (bookingModeFilter === 'hourly' && !h.canHourly) return false;
      if (priceFilter === 'under500k' && h.salePrice >= 500000) return false;
      if (priceFilter === '500k_1m' && (h.salePrice < 500000 || h.salePrice > 1000000)) return false;
      if (priceFilter === '1m_2m' && (h.salePrice <= 1000000 || h.salePrice > 2000000)) return false;
      if (priceFilter === 'over2m' && h.salePrice <= 2000000) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.salePrice - b.salePrice;
      if (sortBy === 'price_desc') return b.salePrice - a.salePrice;
      if (sortBy === 'rating_desc') {
        const ra = Number(a.diem_danh_gia) || 0;
        const rb = Number(b.diem_danh_gia) || 0;
        return rb - ra || (b.so_luot_danh_gia || 0) - (a.so_luot_danh_gia || 0);
      }
      return b.discountPct - a.discountPct || a.salePrice - b.salePrice;
    });
  }, [enrichedHotels, activeCity, priceFilter, propertyFilter, bookingModeFilter, sortBy]);

  const hasActiveFilter =
    activeCity !== 'ALL' ||
    priceFilter !== 'all' ||
    propertyFilter !== 'all' ||
    bookingModeFilter !== 'all' ||
    sortBy !== 'discount_desc';

  const handleResetFilters = () => {
    setActiveCity('ALL');
    setPriceFilter('all');
    setPropertyFilter('all');
    setBookingModeFilter('all');
    setSortBy('discount_desc');
    setShowAll(false);
  };

  const visibleDeals = showAll ? filteredDeals : filteredDeals.slice(0, INITIAL_VISIBLE);

  const handleSaveCode = (code) => {
    sessionStorage.setItem('smartstay_copied_voucher', code);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    toast.success(`Đã lưu mã ${code}! Mã sẽ tự động áp dụng khi bạn thanh toán.`);
  };

  const hours = Math.floor(countdownSec / 3600);
  const minutes = Math.floor((countdownSec % 3600) / 60);
  const seconds = countdownSec % 60;

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 140px)' }}>
      {/* Hero Flash Sale */}
      <section className="page-hero">
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 20,
          }}
        >
          <div>
            <span className="hero-eyebrow">
              <Flame size={14} /> Flash Sale khung giờ vàng · StayWithUs
            </span>
            <h1 className="page-hero-title">Deal nóng giảm sâu tại các thành phố du lịch</h1>
            <p className="page-hero-sub">
              Săn giá phòng giảm đến 22% so với giá niêm yết, áp dụng thêm mã voucher khi thanh toán.
            </p>
          </div>

          <div className="countdown-wrap" style={{ padding: '12px 20px' }}>
            <Clock size={17} color="#ea580c" />
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>Kết thúc sau</span>
            <div className="countdown-boxes">
              <span className="cd-box">{pad2(hours)}</span>:
              <span className="cd-box">{pad2(minutes)}</span>:
              <span className="cd-box">{pad2(seconds)}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {error && <div className="alert alert-error">{error}</div>}

          {/* Dải mã Voucher Flash Sale lưu nhanh */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 14,
              marginBottom: 28,
            }}
          >
            {FLASH_VOUCHERS.map((v) => (
              <div
                key={v.code}
                className="hotel-hover-card"
                style={{
                  background: 'linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)',
                  border: '1px solid #fed7aa',
                  borderRadius: 16,
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#c2410c', fontWeight: 800, fontSize: 14.5 }}>
                    <Ticket size={15} /> {v.title}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>{v.desc}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{
                    background: '#ea580c',
                    borderColor: '#ea580c',
                    borderRadius: 10,
                    whiteSpace: 'nowrap',
                  }}
                  onClick={() => handleSaveCode(v.code)}
                >
                  <Copy size={13} /> {v.code}
                </button>
              </div>
            ))}
          </div>

          {/* Thanh chọn thành phố + bộ lọc mức giá */}
          <div style={{ marginBottom: 22 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                gap: 8,
                marginBottom: 12,
              }}
            >
              <h2 className="section-title">Deal hot tại các thành phố phổ biến</h2>
              <span style={{ fontSize: 13.5, color: '#64748b' }}>
                {filteredDeals.length} khách sạn đang mở ưu đãi
              </span>
            </div>

            <div className="underline-tabs" style={{ marginBottom: 14 }}>
              {cities.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`underline-tab ${activeCity === c ? 'active' : ''}`}
                  onClick={() => {
                    setActiveCity(c);
                    setShowAll(false);
                  }}
                >
                  {c === 'ALL' ? 'Tất cả thành phố' : c}
                </button>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <RoundedSelect
                maxWidth={210}
                value={priceFilter}
                options={PRICE_FILTER_OPTIONS}
                onChange={(val) => {
                  setPriceFilter(val);
                  setShowAll(false);
                }}
              />
              <RoundedSelect
                maxWidth={210}
                value={propertyFilter}
                options={propertyTypeOptions}
                onChange={(val) => {
                  setPropertyFilter(val);
                  setShowAll(false);
                }}
              />
              <RoundedSelect
                maxWidth={220}
                value={bookingModeFilter}
                options={BOOKING_MODE_OPTIONS}
                onChange={(val) => {
                  setBookingModeFilter(val);
                  setShowAll(false);
                }}
              />
              <RoundedSelect
                maxWidth={200}
                value={sortBy}
                options={SORT_OPTIONS}
                onChange={(val) => {
                  setSortBy(val);
                  setShowAll(false);
                }}
              />
              {hasActiveFilter && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleResetFilters}
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          </div>

          {/* Lưới thẻ Flash Sale */}
          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 36 }}>
              Đang tải danh sách Flash Sale...
            </div>
          ) : filteredDeals.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>
              Chưa có deal phù hợp với bộ lọc hiện tại. Hãy thử chọn thành phố hoặc mức giá khác.
            </div>
          ) : (
            <>
              <div className="trivago-deals-grid">
                {visibleDeals.map((h) => (
                  <Link
                    key={h.id_khachsan}
                    to={buildHotelDetailUrl(h)}
                    className="trivago-card hotel-hover-card"
                  >
                    <div className="trivago-cover" style={{ position: 'relative' }}>
                      <img src={getHotelCover(h.id_khachsan, h)} alt={h.ten_khachsan} />
                      <span
                        style={{
                          position: 'absolute',
                          top: 10,
                          left: 10,
                          background: '#ea580c',
                          color: '#ffffff',
                          fontSize: 12,
                          fontWeight: 800,
                          padding: '3px 9px',
                          borderRadius: 999,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        ⚡ -{h.discountPct}%
                      </span>
                      <span
                        style={{
                          position: 'absolute',
                          top: 10,
                          right: 10,
                          background: 'rgba(15, 23, 42, 0.72)',
                          color: '#ffffff',
                          fontSize: 11,
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: 999,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatPropertyType(h.loai_hinh)}
                      </span>
                    </div>

                    <div className="trivago-body">
                      <h3 className="trivago-title hotel-hover-title">{h.ten_khachsan}</h3>
                      <div className="trivago-city">
                        <MapPin size={12} /> {h.quan_huyen}, {h.tinh_thanh}
                      </div>

                      <div className="trivago-rating">
                        <Star size={13} fill="#f59e0b" color="#f59e0b" />
                        <strong>{h.diem_danh_gia > 0 ? Number(h.diem_danh_gia).toFixed(1) : '4.8'}</strong>
                        <span style={{ color: 'var(--text-muted)' }}>
                          ({h.so_luot_danh_gia || 0} đánh giá)
                        </span>
                      </div>

                      <div className="deal-drop-badge">
                        <TrendingDown size={13} /> Tiết kiệm {formatCurrency(h.saved)}
                      </div>

                      <div className="trivago-footer">
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span className="price-strike">{formatCurrency(h.originalPrice)}</span>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 800,
                                color: '#c2410c',
                                background: '#ffedd5',
                                padding: '1px 6px',
                                borderRadius: 999,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              -{h.discountPct}%
                            </span>
                          </div>
                          <div className="trivago-price" style={{ whiteSpace: 'nowrap' }}>
                            {formatCurrency(h.salePrice)}{' '}
                            <span style={{ whiteSpace: 'nowrap' }}>
                              {h.isHourly ? '/ 2 giờ' : '/ đêm'}
                            </span>
                          </div>
                          <div className="trivago-perks">
                            {h.isHourly ? 'Theo giờ & Qua đêm · Xác nhận nhanh' : 'Qua đêm / Theo ngày · Miễn phí hủy'}
                          </div>
                        </div>
                        <span className="trivago-go-btn">
                          <ChevronRight size={18} />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {filteredDeals.length > INITIAL_VISIBLE && (
                <div style={{ textAlign: 'center', marginTop: 26 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ borderRadius: 999, padding: '9px 26px', fontWeight: 700 }}
                    onClick={() => setShowAll((prev) => !prev)}
                  >
                    {showAll
                      ? 'Thu gọn danh sách'
                      : `Xem thêm ${filteredDeals.length - INITIAL_VISIBLE} ưu đãi Flash Sale`}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

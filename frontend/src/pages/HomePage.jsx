import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Gift,
  MapPin,
  Percent,
  QrCode,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import BookingTimePicker from '../components/BookingTimePicker';
import BookingTypeDropdown from '../components/BookingTypeDropdown';
import HeroSaleBanner from '../components/HeroSaleBanner';
import NewHotelsSection from '../components/NewHotelsSection';
import { useAuth } from '../context/AuthContext';
import { useUserLocation } from '../context/LocationContext';
import {
  AI_PROMPTS,
  DAILY_DEALS,
  DESTINATION_PHOTOS,
  ONGOING_PROMO_CARDS,
  QUICK_CATEGORIES,
} from '../data/homeContent';
import {
  computeHourlyCheckoutTime,
  formatCurrency,
  formatPropertyType,
  getDefaultDates,
  getDefaultHourlySlot,
  getHotelCover,
  PROPERTY_TYPE_OPTIONS,
} from '../utils/format';

const pad2 = (n) => String(n).padStart(2, '0');

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedCity, selectCity } = useUserLocation();
  const defaultDates = getDefaultDates();
  const catRailRef = useRef(null);
  const dealsRailRef = useRef(null);
  const [mode, setMode] = useState('standard'); // 'standard' | 'ai'
  const [activeCat, setActiveCat] = useState('all');

  const scrollRail = (ref, direction, distance = 360) => {
    if (!ref.current) return;
    ref.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const [locations, setLocations] = useState([]);
  const [allHotels, setAllHotels] = useState([]);
  const [hotels, setHotels] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  // Bộ đếm ngược Flash Sale (2 giờ 45 phút)
  const [countdownSec, setCountdownSec] = useState(2 * 3600 + 45 * 60 + 18);

  const defaultHourly = getDefaultHourlySlot();
  const [stayPreset, setStayPreset] = useState('THEO_DEM'); // 'THEO_DEM' | '2' | '3' | '4' | '6'
  const [hourlyDate, setHourlyDate] = useState(defaultHourly.date);
  const [hourlyStart, setHourlyStart] = useState(defaultHourly.startTime);

  const [filters, setFilters] = useState({
    keyword: '',
    id_diadiem: '',
    loai_hinh: '',
    max_price: '',
    ngay_nhan_phong: defaultDates.checkIn,
    ngay_tra_phong: defaultDates.checkOut,
    so_khach: '2',
    sort_by: 'rating_desc',
  });

  const [aiQuery, setAiQuery] = useState('');
  const [aiMeta, setAiMeta] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 3 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = Math.floor(countdownSec / 3600);
  const minutes = Math.floor((countdownSec % 3600) / 60);
  const seconds = countdownSec % 60;

  const isVendor = user?.vai_tro === 'VENDOR';
  const isAdmin = user?.vai_tro === 'ADMIN';

  const loadInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const cityParam =
        !isVendor && selectedCity && selectedCity !== 'ALL'
          ? { tinh_thanh: selectedCity }
          : {};
      const [locRes, hotelRes] = await Promise.all([
        apiClient.get('/categories/locations').catch(() => ({ data: { data: [] } })),
        isVendor
          ? apiClient.get('/hotels/vendor/my-hotels')
          : apiClient.get('/hotels', { params: { sort_by: 'rating_desc', limit: 50, ...cityParam } }),
      ]);
      setLocations(locRes.data?.data || []);
      const list = hotelRes.data?.data || [];
      setAllHotels(list);
      setHotels(list);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.vai_tro, user?.ho_so_ncc?.id_ncc, selectedCity]);

  const fetchStandardHotels = async (customFilters = filters, presetOverride = stayPreset) => {
    const isHourlySearch = presetOverride !== 'THEO_DEM';
    setLoading(true);
    setError('');
    setAiMeta(null);
    try {
      if (isVendor) {
        const res = await apiClient.get('/hotels/vendor/my-hotels');
        const kw = String(customFilters.keyword || '').trim().toLowerCase();
        const own = (res.data?.data || []).filter((h) => {
          const matchKw =
            !kw ||
            h.ten_khachsan?.toLowerCase().includes(kw) ||
            h.tinh_thanh?.toLowerCase().includes(kw) ||
            h.dia_chi?.toLowerCase().includes(kw);
          const matchLoc = !customFilters.id_diadiem || Number(h.id_diadiem) === Number(customFilters.id_diadiem);
          const matchProp = !customFilters.loai_hinh || String(h.loai_hinh || 'KHACH_SAN') === customFilters.loai_hinh;
          const matchHourly = !isHourlySearch || Boolean(h.cho_phep_dat_theo_gio);
          return matchKw && matchLoc && matchProp && matchHourly;
        });
        setHotels(own);
        return;
      }
      const params = { limit: 50 };
      Object.entries(customFilters).forEach(([k, v]) => {
        if (isHourlySearch && (k === 'ngay_nhan_phong' || k === 'ngay_tra_phong')) return;
        if (v !== '' && v !== null && v !== undefined) params[k] = v;
      });
      if (!params.tinh_thanh && selectedCity && selectedCity !== 'ALL') {
        params.tinh_thanh = selectedCity;
      }
      if (isHourlySearch) {
        params.cho_phep_dat_theo_gio = 'true';
      }
      const res = await apiClient.get('/hotels', { params });
      setHotels(res.data?.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const runAiSearch = async (queryStr = aiQuery) => {
    const q = String(queryStr || '').trim();
    if (!q) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.post('/ai/search', {
        query: q,
        limit: 12,
        ngay_nhan_phong: filters.ngay_nhan_phong || null,
        ngay_tra_phong: filters.ngay_tra_phong || null,
      });
      let list = res.data?.data || [];
      if (isVendor) {
        list = list.filter((h) => Number(h.id_ncc) === Number(user?.ho_so_ncc?.id_ncc));
      } else if (selectedCity && selectedCity !== 'ALL') {
        list = list.filter((h) => String(h.tinh_thanh || '').toLowerCase() === selectedCity.toLowerCase());
      }
      setHotels(list);
      setAiMeta({
        mode: res.data?.mode,
        extracted_filters: res.data?.extracted_filters,
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCopyVoucher = (code) => {
    if (!code) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    sessionStorage.setItem('smartstay_copied_voucher', code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const handleCategoryClick = (cat) => {
    setActiveCat(cat.id);
    if (cat.type === 'reset') {
      const reset = {
        ...filters,
        keyword: '',
        id_diadiem: '',
        hang_sao: '',
        max_price: '',
      };
      setFilters(reset);
      setMode('standard');
      fetchStandardHotels(reset);
      return;
    }
    if (cat.type === 'filter') {
      const next = {
        ...filters,
        keyword: '',
        id_diadiem: '',
        hang_sao: '',
        max_price: '',
        ...cat.patch,
      };
      setFilters(next);
      setMode('standard');
      fetchStandardHotels(next);
      document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (cat.type === 'ai') {
      setMode('ai');
      setAiQuery(cat.query);
      runAiSearch(cat.query);
      document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDestinationClick = (tinhThanh) => {
    selectCity(tinhThanh);
    const next = {
      ...filters,
      keyword: '',
      id_diadiem: '',
      tinh_thanh: '',
      hang_sao: '',
      max_price: '',
    };
    setFilters(next);
    setMode('standard');
    setActiveCat('all');
    document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Nhóm địa điểm theo tỉnh thành cho khu vực Điểm đến nổi bật
  const groupedDestinations = Object.values(
    locations.reduce((acc, loc) => {
      const key = loc.tinh_thanh;
      if (!acc[key]) {
        acc[key] = { tinh_thanh: key, so_khach_san: 0 };
      }
      acc[key].so_khach_san += Number(loc.so_khach_san) || 0;
      return acc;
    }, {})
  ).slice(0, 6);

  // Top 4 khách sạn cho mục Flash Sale (tính giá gốc giả lập +18% để hiển thị mức giảm sinh động)
  const flashSaleHotels = allHotels.slice(0, 4);

  // Khu vực "Khách sạn mới" (Ảnh 2): ưu tiên khách sạn mới nhất (id_khachsan giảm dần)
  const newHotels = [...allHotels].sort((a, b) => Number(b.id_khachsan) - Number(a.id_khachsan)).slice(0, 8);

  return (
    <div>
      {/* 1. HERO SALE BANNER + FLOATING SEARCH BAR (CHUẨN ẢNH MẪU) */}
      <section className="hero-sale-wrap">
        <HeroSaleBanner
          onCopyDeal={(code) => handleCopyVoucher(code)}
          onSelectCard={(query) => {
            setMode('ai');
            setAiQuery(query);
            runAiSearch(query);
            document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
        <div className="container hero-search-float">
          <div className="search-box">
            <div className="search-tabs">
              <button
                className={`tab-btn ${mode === 'standard' ? 'active' : ''}`}
                onClick={() => setMode('standard')}
              >
                <SlidersHorizontal size={15} /> Đặt phòng theo ngày
              </button>
              <button
                className={`tab-btn ${mode === 'ai' ? 'active' : ''}`}
                onClick={() => setMode('ai')}
              >
                <Sparkles size={15} /> Tìm kiếm AI ngữ nghĩa
              </button>
            </div>

            {mode === 'standard' ? (
              <form
                className="home-search-bar"
                onSubmit={(e) => {
                  e.preventDefault();
                  fetchStandardHotels(filters, stayPreset);
                  document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <div className="hsb-cell hsb-dest">
                  <label>Điểm đến / Khách sạn</label>
                  <input
                    placeholder="Tìm khách sạn, quận, địa điểm..."
                    value={filters.keyword}
                    onChange={(e) =>
                      setFilters({ ...filters, keyword: e.target.value, tinh_thanh: '' })
                    }
                  />
                </div>

                <span className="hsb-sep" />

                <div className="hsb-type">
                  <BookingTypeDropdown
                    label="Loại đặt phòng"
                    value={stayPreset === 'THEO_DEM' ? 'QUA_DEM' : 'THEO_GIO'}
                    options={[
                      { value: 'THEO_GIO', label: 'Theo giờ' },
                      { value: 'QUA_DEM', label: 'Qua đêm' },
                      { value: 'THEO_NGAY', label: 'Theo ngày' },
                    ]}
                    onChange={(val) => {
                      const nextPreset = val === 'THEO_GIO' ? '2' : 'THEO_DEM';
                      setStayPreset(nextPreset);
                      fetchStandardHotels(filters, nextPreset);
                    }}
                  />
                </div>

                <span className="hsb-sep" />

                <div className="hsb-time">
                  <BookingTimePicker
                    bookingMode={stayPreset === 'THEO_DEM' ? 'THEO_DEM' : 'THEO_GIO'}
                    checkIn={filters.ngay_nhan_phong}
                    checkOut={filters.ngay_tra_phong}
                    hourlyDate={hourlyDate}
                    hourlyStart={hourlyStart}
                    hourlyHours={stayPreset === 'THEO_DEM' ? 2 : Number(stayPreset)}
                    align="right"
                    onApply={(vals) => {
                      if (vals.bookingMode === 'THEO_GIO') {
                        setHourlyDate(vals.hourlyDate);
                        setHourlyStart(vals.hourlyStart);
                        const nextPreset = String(vals.hourlyHours);
                        setStayPreset(nextPreset);
                        fetchStandardHotels(filters, nextPreset);
                      } else {
                        const nextFilters = {
                          ...filters,
                          ngay_nhan_phong: vals.checkIn,
                          ngay_tra_phong: vals.checkOut,
                        };
                        setFilters(nextFilters);
                        setStayPreset('THEO_DEM');
                        fetchStandardHotels(nextFilters, 'THEO_DEM');
                      }
                    }}
                  />
                </div>

                <button className="btn btn-primary hsb-submit" type="submit">
                  <Search size={16} /> Tìm phòng
                </button>
              </form>
            ) : (
              <div>
                <form
                  className="ai-search-row"
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAiSearch();
                    document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <input
                    className="ai-search-input"
                    placeholder="Mô tả kỳ nghỉ bạn mong muốn bằng tiếng Việt tự nhiên..."
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                  />
                  <button className="btn btn-primary" type="submit" disabled={loading}>
                    <Sparkles size={16} /> Tìm bằng AI
                  </button>
                </form>
                <div className="chip-row">
                  {AI_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="chip"
                      onClick={() => {
                        setAiQuery(p);
                        runAiSearch(p);
                        document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      ✨ {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. THÔNG BÁO CHẾ ĐỘ XEM CHO VENDOR / ADMIN */}
      {(isVendor || isAdmin) && (
        <div className="container" style={{ marginTop: 18 }}>
          {isVendor ? (
            <div
              className="alert alert-info"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 0,
              }}
            >
              <span>
                <strong>Chế độ Nhà cung cấp:</strong> Bạn chỉ xem các khách sạn của mình và không thực hiện đặt phòng.
              </span>
              <Link to="/vendor" className="btn btn-primary btn-sm">
                + Thêm / Quản lý khách sạn tại Kênh NCC
              </Link>
            </div>
          ) : (
            <div
              className="alert alert-info"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                marginBottom: 0,
              }}
            >
              <span>
                <strong>Chế độ xem Quản trị viên:</strong> Bạn đang xem giao diện website (tài khoản Admin không được đặt phòng).
              </span>
              <Link to="/admin" className="btn btn-outline btn-sm">
                Về Cổng Quản trị
              </Link>
            </div>
          )}
        </div>
      )}

      {/* 2. THANH DANH MỤC THẺ VUÔNG KIỂU GO2JOY (CÓ NÚT TRƯỢT TRÁI/PHẢI, ẨN SCROLLBAR) */}
      <section className="category-strip">
        <div className="container">
          <div className="category-carousel-wrap">
            <button
              type="button"
              className="cat-arrow cat-arrow-left"
              onClick={() => scrollRail(catRailRef, 'left')}
              aria-label="Trượt sang trái"
            >
              <ChevronLeft size={20} />
            </button>

            <div className="category-card-rail" ref={catRailRef}>
              {QUICK_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`cat-card ${activeCat === cat.id ? 'active' : ''}`}
                    onClick={() => handleCategoryClick(cat)}
                  >
                    <div className="cat-card-icon-wrap">
                      {cat.badge && <span className="cat-card-tag">{cat.badge}</span>}
                      <span className="cat-card-blob" />
                      <Icon size={28} strokeWidth={1.8} className="cat-card-svg" />
                    </div>
                    <span className="cat-card-label">{cat.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="cat-arrow cat-arrow-right"
              onClick={() => scrollRail(catRailRef, 'right')}
              aria-label="Trượt sang phải"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* 3. SĂN ƯU ĐÃI MỖI NGÀY (KIỂU GO2JOY "FIND GREAT DEALS EVERY DAY") */}
      <section className="section section-tight" id="special-offers">
        <div className="container">
          <div className="section-header" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Gift size={22} color="#0f766e" />
              <h2 className="section-title">Săn ưu đãi mỗi ngày</h2>
            </div>
          </div>

          <div className="deals-carousel-wrap">
            <button
              type="button"
              className="cat-arrow cat-arrow-left"
              onClick={() => scrollRail(dealsRailRef, 'left', 400)}
              aria-label="Ưu đãi trước"
            >
              <ChevronLeft size={20} />
            </button>

            <div className="deals-rail" ref={dealsRailRef}>
              {DAILY_DEALS.map((deal) => (
                <div
                  key={deal.id}
                  className={`deal-banner-card ${deal.theme}`}
                  onClick={() => {
                    if (deal.code) {
                      handleCopyVoucher(deal.code);
                    } else if (deal.action === 'ai') {
                      setMode('ai');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else if (deal.action === 'luxury') {
                      handleCategoryClick(QUICK_CATEGORIES[3]);
                    }
                  }}
                >
                  <img src={deal.image} alt={deal.headline} className="deal-bg-img" />
                  <div className="deal-overlay" />

                  {/* Brand mini góc trái trên */}
                  <div className="deal-brand-mini">
                    <Sparkles size={13} /> StayWithUs
                  </div>

                  {/* Nhãn ticket % góc phải trên giống ảnh mẫu */}
                  <div className="deal-corner-ticket">
                    <span className="deal-ticket-icon">
                      <Percent size={14} strokeWidth={2.6} />
                    </span>
                  </div>

                  <div className="deal-content">
                    <span className="deal-kicker">{deal.kicker}</span>
                    <h3 className="deal-headline">{deal.headline}</h3>
                    <p className="deal-sub">{deal.sub}</p>
                    <span className="deal-action-pill">
                      {deal.code && copiedCode === deal.code ? (
                        <>
                          <Check size={13} /> Đã sao chép {deal.code}
                        </>
                      ) : (
                        deal.pill
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="cat-arrow cat-arrow-right"
              onClick={() => scrollRail(dealsRailRef, 'right', 400)}
              aria-label="Ưu đãi tiếp"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* 4. CHƯƠNG TRÌNH KHUYẾN MÃI ĐANG DIỄN RA (KIỂU "ONGOING PROMOTIONS") */}
      <section className="section section-tight" id="ongoing-promotions">
        <div className="container">
          <div className="section-header" style={{ marginBottom: 14 }}>
            <h2 className="section-title">Chương trình khuyến mãi đang diễn ra</h2>
          </div>

          {/* Banner lớn toàn chiều rộng có QR & nút Xem ưu đãi */}
          <div className="mega-promo-banner">
            <img
              src="https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=1400&q=80"
              alt="Siêu khuyến mãi StayWithUs"
              className="mega-promo-bg"
            />
            <div className="mega-promo-overlay" />

            <div className="mega-promo-inner">
              <div className="mega-promo-badge-col">
                <div className="mega-sale-word">
                  <span>SUPER</span>
                  <span className="mega-sale-accent">SALE</span>
                </div>
                <span className="mega-date-pill">17 – 27.11 · STAYWITHUS</span>
              </div>

              <div className="mega-promo-text-col">
                <div className="mega-promo-title">
                  Nhận ưu đãi đặc biệt lên đến <strong>500K VNĐ</strong> tặng Bạn Mới
                </div>
                <div className="mega-promo-note">
                  Áp dụng đặt phòng trực tuyến · Nhập mã WELCOME10 hoặc GIAM200K · Điều khoản áp dụng
                </div>
              </div>

              <div className="mega-promo-qr-col">
                <div className="mega-qr-card">
                  <div className="mega-qr-top">DEAL TỐT MỖI NGÀY</div>
                  <div className="mega-qr-box">
                    <QrCode size={62} color="#0f172a" strokeWidth={1.7} />
                  </div>
                  <button
                    type="button"
                    className="mega-qr-btn"
                    onClick={() => {
                      if (user?.vai_tro === 'USER') navigate('/my-vouchers');
                      else navigate('/login');
                    }}
                  >
                    Xem ưu đãi
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Thẻ khuyến mãi đối tác bên dưới giống ảnh 2 */}
          <div className="ongoing-cards-grid">
            {ONGOING_PROMO_CARDS.map((card) => (
              <div
                key={card.id}
                className={`ongoing-card ${card.variant}`}
                onClick={() => {
                  if (card.code) {
                    handleCopyVoucher(card.code);
                    if (user?.vai_tro === 'USER') navigate('/my-vouchers');
                  } else if (card.action === 'luxury') {
                    handleCategoryClick(QUICK_CATEGORIES[3]);
                  }
                }}
              >
                {card.variant === 'promo-card-split' && (
                  <>
                    <div className="split-left">
                      <span className="ongoing-brand">{card.brand}</span>
                      <div className="ongoing-title">{card.title}</div>
                      <div className="ongoing-big">
                        <span>{card.highlightPrefix}</span>
                        <strong>{card.highlightValue}</strong>
                      </div>
                      <div className="ongoing-foot">
                        {copiedCode === card.code ? `✓ Đã sao chép ${card.code}` : card.note}
                      </div>
                    </div>
                    <div className="split-right">
                      <img src={card.image} alt={card.title} />
                    </div>
                  </>
                )}

                {card.variant === 'promo-card-curve' && (
                  <>
                    <img src={card.image} alt={card.title} className="curve-bg" />
                    <div className="curve-shape" />
                    <div className="curve-content">
                      <span className="ongoing-brand">{card.brand}</span>
                      <div className="ongoing-title" style={{ whiteSpace: 'pre-line' }}>
                        {card.title}
                      </div>
                      <div className="ongoing-big">
                        <span>{card.highlightPrefix}</span>
                        <strong>{card.highlightValue}</strong>
                      </div>
                      <div className="ongoing-foot">
                        {copiedCode === card.code ? `✓ Đã sao chép ${card.code}` : card.note}
                      </div>
                    </div>
                  </>
                )}

                {card.variant === 'promo-card-luxury' && (
                  <>
                    <img src={card.image} alt={card.title} className="luxury-bg" />
                    <div className="luxury-overlay" />
                    <div className="luxury-content">
                      <span className="luxury-badge">{card.brand}</span>
                      <div className="luxury-title">{card.title}</div>
                      <div className="luxury-pill">
                        {card.highlightPrefix} {card.highlightValue} MỖI NGÀY
                      </div>
                      <div className="ongoing-foot" style={{ color: '#e2e8f0' }}>
                        {card.note}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FLASH SALE VỚI BỘ ĐẾM NGƯỢC LIVE */}
      {flashSaleHotels.length > 0 && (
        <section className="section section-tight" id="flash-sale">
          <div className="container">
            <div className="flash-shell">
              <div className="flash-header">
                <div className="flash-title-wrap">
                  <span className="flash-icon-badge">
                    <Flame size={20} />
                  </span>
                  <div>
                    <h2 className="section-title" style={{ color: '#0f172a' }}>
                      Flash Sale — Giá sốc hôm nay
                    </h2>
                    <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                      Đặt nhanh trước khi hết suất ưu đãi trong khung giờ vàng
                    </p>
                  </div>
                </div>

                <div className="countdown-wrap">
                  <Clock size={15} color="#0f766e" />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>Kết thúc sau</span>
                  <div className="countdown-boxes">
                    <span className="cd-box">{pad2(hours)}</span>:
                    <span className="cd-box">{pad2(minutes)}</span>:
                    <span className="cd-box">{pad2(seconds)}</span>
                  </div>
                </div>
              </div>

              <div className="flash-grid">
                {flashSaleHotels.map((hotel, i) => {
                  const discountPct = [18, 15, 20, 12][i % 4];
                  const isHourly = Boolean(hotel.cho_phep_dat_theo_gio && hotel.gia_theo_gio_thap_nhat);
                  const salePrice = isHourly ? Number(hotel.gia_theo_gio_thap_nhat) * 2 : null;
                  const originalPrice = salePrice ? Math.round(salePrice / (1 - discountPct / 100)) : null;
                  const targetUrl = isHourly
                    ? `/hotels/${hotel.id_khachsan}?bookingMode=THEO_GIO&checkIn=${hourlyDate}&startTime=${encodeURIComponent(
                        hourlyStart
                      )}&hours=2`
                    : `/hotels/${hotel.id_khachsan}?bookingMode=THEO_DEM&checkIn=${filters.ngay_nhan_phong}&checkOut=${filters.ngay_tra_phong}`;
                  return (
                    <Link key={hotel.id_khachsan} to={targetUrl} className="flash-card">
                      <div className="flash-cover">
                        <img src={getHotelCover(hotel.id_khachsan, hotel)} alt={hotel.ten_khachsan} />
                        <span className="flash-discount-pill">⚡ -{discountPct}%</span>
                        <span className="flash-star-pill">
                          {formatPropertyType(hotel.loai_hinh)}
                        </span>
                      </div>
                      <div className="flash-body">
                        <div className="flash-name">{hotel.ten_khachsan}</div>
                        <div className="hotel-loc" style={{ fontSize: 12.5 }}>
                          <MapPin size={13} /> {hotel.quan_huyen}, {hotel.tinh_thanh}
                        </div>
                        <div className="flash-price-row">
                          {isHourly ? (
                            <div>
                              <div className="price-strike">{formatCurrency(originalPrice)}</div>
                              <div className="price-text" style={{ fontSize: 16.5, whiteSpace: 'nowrap' }}>
                                {formatCurrency(salePrice)}{' '}
                                <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                  / 2 giờ
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <div className="price-text" style={{ fontSize: 14.5 }}>
                                Xem giá chi tiết
                              </div>
                              <div className="price-unit">Theo ngày / Qua đêm</div>
                            </div>
                          )}
                          <span className="badge badge-primary">Còn phòng</span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4.5. KHÁCH SẠN MỚI (HIỆN GIÁ THEO GIỜ / QUA ĐÊM, KHÔNG HIỆN HẠNG SAO) */}
      {!isVendor && (
        <NewHotelsSection
          hotels={newHotels}
          hourlyDate={hourlyDate}
          hourlyStart={hourlyStart}
          checkIn={filters.ngay_nhan_phong}
          checkOut={filters.ngay_tra_phong}
          onViewAll={() => {
            const next = { ...filters, sort_by: 'newest', loai_hinh: '', keyword: '', id_diadiem: '' };
            setFilters(next);
            setStayPreset('THEO_DEM');
            fetchStandardHotels(next, 'THEO_DEM');
            document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      )}

      {/* 5. ĐIỂM ĐẾN PHỔ BIẾN (POPULAR DESTINATIONS) */}
      {groupedDestinations.length > 0 && (
        <section className="section section-tight" id="destinations">
          <div className="container">
            <div className="section-header">
              <div>
                <h2 className="section-title">Điểm đến được yêu thích</h2>
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
                  Chọn nhanh tỉnh thành để lọc các khách sạn đẹp nhất
                </p>
              </div>
            </div>

            <div className="dest-grid">
              {groupedDestinations.map((d) => (
                <button
                  key={d.tinh_thanh}
                  type="button"
                  className="dest-card"
                  onClick={() => handleDestinationClick(d.tinh_thanh)}
                >
                  <img
                    src={
                      DESTINATION_PHOTOS[d.tinh_thanh] ||
                      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=700&q=80'
                    }
                    alt={d.tinh_thanh}
                  />
                  <div className="dest-overlay">
                    <div className="dest-name">{d.tinh_thanh}</div>
                    <div className="dest-count">{d.so_khach_san} khách sạn đang mở</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. DANH SÁCH KHÁCH SẠN / KẾT QUẢ TÌM KIẾM */}
      <section className="section" id="hotel-results">
        <div className="container">
          <div className="section-header">
            <div>
              <h2 className="section-title">
                {aiMeta
                  ? 'Kết quả gợi ý từ AI StayWithUs'
                  : filters.tinh_thanh
                  ? `Khách sạn tại ${filters.tinh_thanh}`
                  : 'Gợi ý khách sạn dành riêng cho bạn'}
              </h2>
              <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
                Tìm thấy <strong>{hotels.length}</strong> khách sạn phù hợp
                {aiMeta?.mode ? ` · Chế độ: ${aiMeta.mode}` : ''}
              </p>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {(aiMeta || filters.tinh_thanh || filters.keyword || filters.hang_sao || filters.max_price || filters.id_diadiem) && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleCategoryClick(QUICK_CATEGORIES[0])}
                >
                  Xóa bộ lọc
                </button>
              )}
              {!aiMeta && (
                <>
                  <select
                    className="select"
                    style={{ width: 195 }}
                    value={filters.loai_hinh}
                    onChange={(e) => {
                      const next = { ...filters, loai_hinh: e.target.value };
                      setFilters(next);
                      fetchStandardHotels(next, stayPreset);
                    }}
                  >
                    <option value="">Tất cả loại hình</option>
                    {PROPERTY_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <select
                    className="select"
                    style={{ width: 210 }}
                    value={filters.sort_by}
                    onChange={(e) => {
                      const next = { ...filters, sort_by: e.target.value };
                      setFilters(next);
                      fetchStandardHotels(next);
                    }}
                  >
                    <option value="rating_desc">Đánh giá cao nhất</option>
                    <option value="price_asc">Giá thấp đến cao</option>
                    <option value="price_desc">Giá cao đến thấp</option>
                    <option value="newest">Mới nhất</option>
                  </select>
                </>
              )}
            </div>
          </div>

          {aiMeta?.extracted_filters && (
            <div className="alert alert-info">
              <strong>Bộ lọc AI đã trích xuất:</strong>{' '}
              {Object.entries(aiMeta.extracted_filters)
                .filter(([, v]) => v !== null && v !== undefined && v !== '')
                .map(([k, v]) => `${k}: ${v}`)
                .join(' · ') || 'Tìm kiếm toàn văn theo ngữ nghĩa'}
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              Đang tải danh sách khách sạn...
            </div>
          ) : hotels.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              <p style={{ marginBottom: 12 }}>Chưa có khách sạn phù hợp với tiêu chí tìm kiếm.</p>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => handleCategoryClick(QUICK_CATEGORIES[0])}
              >
                Xem tất cả khách sạn
              </button>
            </div>
          ) : (
            <div className="hotel-grid">
              {hotels.map((hotel) => (
                <div className="hotel-card" key={hotel.id_khachsan}>
                  <div className="hotel-cover">
                    <img src={getHotelCover(hotel.id_khachsan, hotel)} alt={hotel.ten_khachsan} />
                    <div className="cover-badge-top">
                      <span className="pill-dark">
                        <Star size={13} fill="#f59e0b" color="#f59e0b" />
                        {Number(hotel.diem_danh_gia || 0).toFixed(1)} ({hotel.so_luot_danh_gia || 0}) ·{' '}
                        {formatPropertyType(hotel.loai_hinh)}
                      </span>
                      {hotel.cho_phep_dat_theo_gio && (
                        <span
                          className="pill-ai"
                          style={{ background: '#0f766e', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Clock size={12} /> Theo giờ & Qua đêm
                        </span>
                      )}
                      {hotel.similarity_score > 0 && (
                        <span className="pill-ai">
                          AI {Math.round(hotel.similarity_score * 100)}% khớp
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="hotel-body">
                    <h3 className="hotel-title">{hotel.ten_khachsan}</h3>
                    <div className="hotel-loc">
                      <MapPin size={14} /> {hotel.quan_huyen}, {hotel.tinh_thanh}
                    </div>
                    <p
                      style={{
                        fontSize: 13.5,
                        color: 'var(--text-muted)',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {hotel.mo_ta || hotel.dia_chi}
                    </p>

                    {Array.isArray(hotel.tien_ich) && hotel.tien_ich.length > 0 && (
                      <div className="amenity-tags">
                        {hotel.tien_ich.slice(0, 4).map((t, idx) => (
                          <span className="amenity-tag" key={idx}>
                            {typeof t === 'string' ? t : t.ten_tienich}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="hotel-footer">
                      <div>
                        {hotel.cho_phep_dat_theo_gio && hotel.gia_theo_gio_thap_nhat ? (
                          <div className="price-text" style={{ whiteSpace: 'nowrap' }}>
                            {formatCurrency(
                              Number(hotel.gia_theo_gio_thap_nhat) *
                                (stayPreset !== 'THEO_DEM' ? Number(stayPreset) : 2)
                            )}{' '}
                            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                              / {stayPreset !== 'THEO_DEM' ? stayPreset : 2} giờ
                            </span>
                          </div>
                        ) : (
                          <>
                            <div className="price-text" style={{ fontSize: 15 }}>
                              {isVendor
                                ? `${hotel.so_loai_phong || 0} loại · ${hotel.tong_so_phong || 0} phòng`
                                : 'Xem giá chi tiết'}
                            </div>
                            <div className="price-unit">
                              {isVendor
                                ? hotel.trang_thai_duyet || 'Khách sạn của bạn'
                                : 'Đặt theo ngày / Qua đêm'}
                            </div>
                          </>
                        )}
                      </div>
                      <Link
                        to={
                          hotel.cho_phep_dat_theo_gio && hotel.gia_theo_gio_thap_nhat
                            ? `/hotels/${hotel.id_khachsan}?bookingMode=THEO_GIO&checkIn=${hourlyDate}&startTime=${encodeURIComponent(
                                hourlyStart
                              )}&hours=${stayPreset !== 'THEO_DEM' ? stayPreset : 2}`
                            : `/hotels/${hotel.id_khachsan}?bookingMode=THEO_DEM&checkIn=${filters.ngay_nhan_phong}&checkOut=${filters.ngay_tra_phong}`
                        }
                        className="btn btn-primary btn-sm"
                      >
                        {isVendor ? 'Xem trang KS' : isAdmin ? 'Xem giao diện' : 'Xem chi tiết'}
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

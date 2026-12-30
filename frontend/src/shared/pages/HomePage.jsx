import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  MapPin,
  Percent,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import BookingTimePicker from '../components/BookingTimePicker';
import RoundedSelect from '../components/RoundedSelect';
import DestinationSearchInput from '../components/DestinationSearchInput';
import HeroSaleBanner from '../components/HeroSaleBanner';
import NewHotelsSection from '../components/NewHotelsSection';
import { DiscoveryHotelRail, RecentlyViewedSection } from '../components/HomeDiscoverySections';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_CITIES, useUserLocation } from '../context/LocationContext';
import {
  getRecentlyViewedHotels,
  rankQuickCategories,
  rankRecommendedHotels,
  rankTopVotedHotels,
  recordCategoryClick,
} from '../utils/userBehavior';
import {
  AI_PROMPTS,
  DAILY_DEALS,
  DESTINATION_PHOTOS,
  QUICK_CATEGORIES,
} from '../data/homeContent';
import {
  buildHotelDetailUrl,
  formatCurrency,
  formatPropertyType,
  getDefaultHourlySlot,
  getHotelCover,
  getNextDayStr,
  getTodayDateStr,
} from '../utils/format';

const pad2 = (n) => String(n).padStart(2, '0');
const INITIAL_VISIBLE_HOTELS = 6;
const EMPTY_SEARCH_FILTERS = {
  keyword: '',
  id_diadiem: '',
  loai_hinh: '',
  cho_phep_dat_theo_gio: '',
  tien_ich: '',
  max_price: '',
};

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selectedCity } = useUserLocation();
  const catRailRef = useRef(null);
  const dealsRailRef = useRef(null);
  const [mode, setMode] = useState('standard'); // 'standard' | 'ai'
  const [activeCat, setActiveCat] = useState('all');
  const [catBehaviorTick, setCatBehaviorTick] = useState(0);

  const orderedCategories = useMemo(
    () => rankQuickCategories(QUICK_CATEGORIES, user?.id_nguoidung),[user?.id_nguoidung, catBehaviorTick]
  );

  const scrollRail = (ref, direction, distance = 360) => {
    if (!ref.current) return;
    ref.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const [locations, setLocations] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [allHotels, setAllHotels] = useState([]);
  const [newestHotels, setNewestHotels] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_HOTELS);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_HOTELS);
  }, [hotels]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Bộ đếm ngược Flash Sale (2 giờ 45 phút)
  const [countdownSec, setCountdownSec] = useState(2 * 3600 + 45 * 60 + 18);

  const defaultHourly = getDefaultHourlySlot();
  const [stayPreset, setStayPreset] = useState('THEO_DEM'); // 'THEO_DEM' | '2' | '3' | '4' | '6'
  const [hourlyDate, setHourlyDate] = useState('');
  const [hourlyStart, setHourlyStart] = useState(defaultHourly.startTime);

  const [filters, setFilters] = useState({
    ...EMPTY_SEARCH_FILTERS,
    ngay_nhan_phong: '',
    ngay_tra_phong: '',
    so_khach: '1',
    sort_by: 'rating_desc',
  });
  const [searchCity, setSearchCity] = useState(selectedCity || 'ALL');

  useEffect(() => {
    setSearchCity(selectedCity || 'ALL');
  }, [selectedCity]);

  const [aiQuery, setAiQuery] = useState('');
  const [aiCheckIn, setAiCheckIn] = useState('');
  const [aiCheckOut, setAiCheckOut] = useState('');
  const [aiMeta, setAiMeta] = useState(null);
  const todayStr = getTodayDateStr();

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 3 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = Math.floor(countdownSec / 3600);
  const minutes = Math.floor((countdownSec % 3600) / 60);
  const seconds = countdownSec % 60;

  const loadInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const cityParam =
        selectedCity && selectedCity !== 'ALL' ? { tinh_thanh: selectedCity } : {};
      const [locRes, amRes, hotelRes, newestRes] = await Promise.all([
        apiClient.get('/categories/locations').catch(() => ({ data: { data: [] } })),
        apiClient.get('/categories/amenities').catch(() => ({ data: { data: [] } })),
        apiClient.get('/hotels', { params: { sort_by: 'rating_desc', limit: 50, ...cityParam } }),
        apiClient
          .get('/hotels', { params: { sort_by: 'newest', limit: 8, ...cityParam } })
          .catch(() => ({ data: { data: [] } })),
      ]);
      setLocations(locRes.data?.data || []);
      setAmenities(amRes.data?.data || []);
      const list = hotelRes.data?.data || [];
      setAllHotels(list);
      setHotels(list);
      setNewestHotels(newestRes?.data?.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCity]);

  const fetchStandardHotels = async (customFilters = filters, presetOverride = stayPreset) => {
    const isHourlySearch = presetOverride !== 'THEO_DEM';
    setLoading(true);
    setError('');
    setAiMeta(null);
    try {
      const params = { limit: 50 };
      Object.entries(customFilters).forEach(([k, v]) => {
        if (isHourlySearch && (k === 'ngay_nhan_phong' || k === 'ngay_tra_phong')) return;
        if (k === 'tinh_thanh' && v === 'ALL') return;
        if (v !== '' && v !== null && v !== undefined) params[k] = v;
      });
      if (customFilters.tinh_thanh !== 'ALL' && !params.tinh_thanh && selectedCity && selectedCity !== 'ALL') {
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
    if ((aiCheckIn && !aiCheckOut) || (!aiCheckIn && aiCheckOut)) {
      setError('Vui lòng chọn đủ cả Ngày nhận phòng và Ngày trả phòng, hoặc bỏ trống cả hai để tìm theo ngữ nghĩa.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload = {
        query: q,
        limit: 12,
        ...(selectedCity ? { user_city: selectedCity } : {}),
      };
      if (aiCheckIn && aiCheckOut) {
        payload.checkIn = aiCheckIn;
        payload.checkOut = aiCheckOut;
        payload.ngay_nhan_phong = aiCheckIn;
        payload.ngay_tra_phong = aiCheckOut;
      }

      const res = await apiClient.post('/ai/search', payload);
      setHotels(res.data?.data || []);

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
  };

  const handleCategoryClick = (cat) => {

    setActiveCat(cat.id);

    if (cat.id !== 'all') {
      recordCategoryClick(user?.id_nguoidung, cat.id);
      setCatBehaviorTick((t) => t + 1);
    }

    const temp = {
      ...filters,
      ...EMPTY_SEARCH_FILTERS,
      ...(cat.type === 'reset' ? {} : cat.patch || {}),
    };
    
    const tempPreset = cat.id === 'hourly' ? '1' : 'THEO_DEM';

    setFilters(temp);
    setStayPreset(tempPreset);
    setMode('standard');
    fetchStandardHotels(temp, tempPreset);
    document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDestinationClick = (tinhThanh) => {
    setSearchCity(tinhThanh);
    const temp = {
      ...filters,
      ...EMPTY_SEARCH_FILTERS,
      tinh_thanh: tinhThanh,
    };
    setFilters(temp);
    setMode('standard');
    setActiveCat('all');
    setAiMeta(null);
    fetchStandardHotels(temp);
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

  // Top 4 khách sạn có giá cho mục Flash Sale (ưu tiên hiển thị đủ giá gốc gạch ngang + % giảm + giá sale)
  const flashSaleHotels = allHotels
    .filter((h) => Number(h.gia_theo_gio_thap_nhat) > 0 || Number(h.gia_thap_nhat) > 0)
    .slice(0, 4);

  // Khu vực "Khách sạn mới": lấy trực tiếp từ API sort_by=newest (id_khachsan lớn nhất giảm dần)
  const newHotels = newestHotels;

  // Hình 1 & Hình 2: Dựa trên dữ liệu đánh giá DB + hành vi xem/yêu thích thực tế của người dùng
  const recentlyViewedHotels = getRecentlyViewedHotels(user?.id_nguoidung);
  const recommendedHotels = rankRecommendedHotels(allHotels, user?.id_nguoidung, 10);
  const topVotedHotels = rankTopVotedHotels(allHotels, user?.id_nguoidung, 10);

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
                <div className="hsb-dest">
                  <DestinationSearchInput
                    label="Địa điểm / Khách sạn"  
                    placeholder="Nhập tên khách sạn hoặc địa điểm..."
                    cityValue={searchCity}
                    keyword={filters.keyword}
                    hotels={allHotels}
                    cityOptions={[
                      ...SUPPORTED_CITIES.map((c) => ({
                        value: c.name,
                        label: c.shortLabel === c.name ? c.name : `${c.shortLabel} (${c.name})`,
                      })),
                      { value: 'ALL', label: 'Tất cả địa điểm (Toàn quốc)' },
                    ]}
                    onKeywordChange={(kw) => {
                      const nextFilters = {
                        ...filters,
                        keyword: kw,
                        // Khi người dùng gõ tên khách sạn, tìm trên toàn quốc để không bị giới hạn bởi tỉnh đang chọn
                        ...(kw.trim() ? { tinh_thanh: 'ALL', id_diadiem: '' } : { tinh_thanh: searchCity }),
                      };
                      setFilters(nextFilters);
                    }}
                    onSelectCity={(val) => {
                      setSearchCity(val);
                      const nextFilters = {
                        ...filters,
                        keyword: '',
                        id_diadiem: '',
                        tinh_thanh: val,
                      };
                      setFilters(nextFilters);
                      fetchStandardHotels(nextFilters, stayPreset);
                    }}
                    onSelectHotel={(h) => {
                      const nextFilters = {
                        ...filters,
                        keyword: h.ten_khachsan,
                        id_diadiem: '',
                        tinh_thanh: 'ALL',
                      };
                      setFilters(nextFilters);
                      fetchStandardHotels(nextFilters, stayPreset);
                      document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  />
                </div>
                <span className="hsb-sep" />

                <div className="hsb-type">
                  <RoundedSelect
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
                    allowAny
                    onApply={(vals) => {
                      if (vals.isAny) {
                        const cleared = {
                          ...filters,
                          ngay_nhan_phong: '',
                          ngay_tra_phong: '',
                        };
                        setFilters(cleared);
                        setHourlyDate('');
                        fetchStandardHotels(cleared, stayPreset);
                        return;
                      }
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
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAiSearch();
                    document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <div className="ai-search-row">
                    <input
                      className="ai-search-input"
                      placeholder="Mô tả kỳ nghỉ bạn mong muốn bằng tiếng Việt tự nhiên..."
                      value={aiQuery}
                      onChange={(e) => setAiQuery(e.target.value)}
                    />
                    <button className="btn btn-primary" type="submit" disabled={loading}>
                      <Sparkles size={16} /> Tìm bằng AI
                    </button>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 10,
                      marginTop: 10,
                      fontSize: 13,
                      color: 'var(--text-muted)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                      <Calendar size={14} /> Lọc phòng trống theo ngày (tùy chọn):
                    </span>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span>Nhận phòng</span>
                      <input
                        type="date"
                        className="input"
                        style={{ padding: '5px 10px', height: 34, width: 'auto', fontSize: 13 }}
                        min={todayStr}
                        value={aiCheckIn}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAiCheckIn(val);
                          if (!val) {
                            setAiCheckOut('');
                          } else if (!aiCheckOut || aiCheckOut <= val) {
                            setAiCheckOut(getNextDayStr(val, 1));
                          }
                        }}
                      />
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span>Trả phòng</span>
                      <input
                        type="date"
                        className="input"
                        style={{ padding: '5px 10px', height: 34, width: 'auto', fontSize: 13 }}
                        min={aiCheckIn ? getNextDayStr(aiCheckIn, 1) : todayStr}
                        value={aiCheckOut}
                        onChange={(e) => setAiCheckOut(e.target.value)}
                      />
                    </label>
                    {(aiCheckIn || aiCheckOut) && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ padding: '4px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        onClick={() => {
                          setAiCheckIn('');
                          setAiCheckOut('');
                        }}
                      >
                        <X size={13} /> Bỏ chọn ngày
                      </button>
                    )}
                  </div>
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
              {orderedCategories.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`cat-card ${activeCat === cat.id ? 'active' : ''}`}
                    onClick={() => handleCategoryClick(cat)}
                  >
                    <div
                      className="cat-card-icon-wrap"
                      style={{
                        background: cat.iconBg || '#eff6ff',
                        color: cat.iconColor || 'var(--primary)',
                      }}
                    >
                      {cat.badge && (
                        <span
                          className={`cat-card-tag ${
                            cat.badge === 'HOT' ? 'cat-card-tag-hot' : 'cat-card-tag-deal'
                          }`}
                        >
                          {cat.badge}
                        </span>
                      )}
                      <Icon size={25} strokeWidth={1.9} className="cat-card-svg" />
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

      {/* 3. THANH BANNER KHUYẾN MÃI GỌN SẮC NÉT (KIỂU HÌNH 4) — BẤM VÀO MỞ TRANG CHI TIẾT ƯU ĐÃI (HÌNH 5) */}
      <section className="section section-tight" id="special-offers">
        <div className="container">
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
                  className="deal-banner-card"
                  style={{
                    background: deal.gradient,
                    borderRadius: 18,
                    cursor: 'pointer',
                  }}
                  onClick={() => navigate(`/promotions/${deal.id}`)}
                >
                  <img
                    src={deal.image}
                    alt={deal.headline}
                    className="deal-bg-img"
                    style={{ opacity: 0.34, mixBlendMode: 'luminosity' }}
                  />
                  <div
                    className="deal-overlay"
                    style={{
                      background:
                        'linear-gradient(120deg, rgba(15,23,42,0.48) 0%, rgba(15,23,42,0.16) 100%)',
                    }}
                  />

                  <div className="deal-brand-mini">
                    <Sparkles size={13} /> StayWithUs
                  </div>

                  <div className="deal-corner-ticket">
                    <span
                      className="deal-ticket-icon"
                      style={{ background: '#ffffff', color: '#ea580c' }}
                    >
                      <Percent size={14} strokeWidth={2.6} />
                    </span>
                  </div>

                  <div className="deal-content">
                    <span className="deal-kicker">{deal.kicker}</span>
                    <h3 className="deal-headline" style={{ fontSize: 22 }}>
                      {deal.headline}
                    </h3>
                    <p className="deal-sub">{deal.sub}</p>
                    <span
                      className="deal-action-pill"
                      style={{ background: '#ffffff', color: '#0f172a', fontWeight: 800 }}
                    >
                      {deal.pill} · Xem chi tiết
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

      {/* 3.5. HÌNH 1: BẠN ĐÃ XEM GẦN ĐÂY (THEO DÕI HÀNH VI XEM CHI TIẾT KHÁCH SẠN) */}
      <RecentlyViewedSection hotels={recentlyViewedHotels} />

      {/* 3.6. HÌNH 2A: STAYWITHUS GỢI Ý (CÁ NHÂN HÓA THEO HÀNH VI & SỞ THÍCH NGƯỜI DÙNG) */}
      <DiscoveryHotelRail
        id="staywithus-recommended"
        title="StayWithUs gợi ý"
        subtitle="Gợi ý cá nhân hóa theo khu vực, loại hình và lịch sử xem của bạn"
        hotels={recommendedHotels}
        highlightFirstBadge="Nổi bật"
        onViewAll={() => {
          const next = { ...filters, sort_by: 'rating_desc', loai_hinh: '', keyword: '' };
          setFilters(next);
          setAiMeta(null);
          fetchStandardHotels(next, stayPreset);
          document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* 3.7. HÌNH 2B: TOP ĐƯỢC BÌNH CHỌN (BAYESIAN RATING TỪ BẢNG DANH_GIA + HÀNH VI NGƯỜI DÙNG) */}
      <DiscoveryHotelRail
        id="top-voted"
        title="Top được bình chọn"
        subtitle="Xếp hạng theo điểm đánh giá thực tế, lượt bình chọn & mức độ quan tâm của khách hàng"
        hotels={topVotedHotels}
        highlightFirstBadge="Top bình chọn"
        onViewAll={() => {
          const next = { ...filters, sort_by: 'rating_desc', loai_hinh: '', keyword: '' };
          setFilters(next);
          setAiMeta(null);
          fetchStandardHotels(next, stayPreset);
          document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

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
                  const salePrice = isHourly
                    ? Number(hotel.gia_theo_gio_thap_nhat) * 2
                    : Number(hotel.gia_thap_nhat || 0);
                  const originalPrice =
                    salePrice > 0
                      ? Math.round(salePrice / (1 - discountPct / 100) / 1000) * 1000
                      : 0;
                  const unitLabel = isHourly ? '/ 2 giờ' : '/ đêm';
                  const targetUrl = buildHotelDetailUrl(hotel, {
                    checkIn: filters.ngay_nhan_phong,
                    checkOut: filters.ngay_tra_phong,
                    hourlyDate,
                    hourlyStart,
                    hours: 2,
                    preferHourly: true,
                  });
                  return (
                    <Link key={hotel.id_khachsan} to={targetUrl} className="flash-card hotel-hover-card">
                      <div className="flash-cover">
                        <img src={getHotelCover(hotel.id_khachsan, hotel)} alt={hotel.ten_khachsan} />
                        <span className="flash-star-pill">
                          {formatPropertyType(hotel.loai_hinh)}
                        </span>
                      </div>
                      <div className="flash-body">
                        <div className="flash-name hotel-hover-title">{hotel.ten_khachsan}</div>
                        <div className="hotel-loc" style={{ fontSize: 12.5 }}>
                          <MapPin size={13} /> {hotel.quan_huyen}, {hotel.tinh_thanh}
                        </div>
                        <div className="flash-price-row">
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                              <span className="price-strike">{formatCurrency(originalPrice)}</span>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: '#ea580c',
                                  background: '#fff7ed',
                                  border: '1px solid #fed7aa',
                                  borderRadius: 6,
                                  padding: '1px 6px',
                                }}
                              >
                                -{discountPct}%
                              </span>
                            </div>
                            <div className="price-text" style={{ fontSize: 16.5, whiteSpace: 'nowrap' }}>
                              {formatCurrency(salePrice)}{' '}
                              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                {unitLabel}
                              </span>
                            </div>
                          </div>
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
              {(() => {
                const activeCatObj = QUICK_CATEGORIES.find((c) => c.id === activeCat);
                const criteriaParts = [];

                if (aiMeta) {
                  criteriaParts.push(
                    aiQuery.trim() ? `tìm kiếm AI "${aiQuery.trim()}"` : 'tìm kiếm thông minh AI'
                  );
                } else {
                  if (filters.tinh_thanh) {
                    criteriaParts.push(filters.tinh_thanh);
                  } else if (searchCity) {
                    criteriaParts.push(searchCity);
                  }

                  if (activeCatObj && activeCatObj.id !== 'all') {
                    criteriaParts.push(`tiêu chí ${activeCatObj.label}`);
                  } else if (filters.loai_hinh) {
                    criteriaParts.push(`loại hình ${formatPropertyType(filters.loai_hinh)}`);
                  }

                  if (filters.keyword?.trim()) {
                    criteriaParts.push(`từ khóa "${filters.keyword.trim()}"`);
                  }
                  if (filters.cho_phep_dat_theo_gio === 'true' && activeCat !== 'hourly') {
                    criteriaParts.push('tiêu chí Đặt theo giờ');
                  }
                  if (filters.tien_ich) {
                    const amObj = amenities.find(
                      (a) => String(a.id_tienich) === String(filters.tien_ich)
                    );
                    if (amObj && (!activeCatObj || activeCatObj.patch?.tien_ich !== String(filters.tien_ich))) {
                      criteriaParts.push(`tiện ích ${amObj.ten_tienich}`);
                    }
                  }
                  if (filters.max_price && activeCat !== 'budget') {
                    criteriaParts.push(`giá dưới ${formatCurrency(filters.max_price)}`);
                  }
                }

                const criteriaText =
                  criteriaParts.length > 0
                    ? criteriaParts.join(' · ')
                    : selectedCity || 'tất cả khách sạn';

                return (
                  <h2 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-muted)' }}>
                    Tìm thấy <strong style={{ color: 'var(--text)' }}>{hotels.length}</strong> khách
                    sạn phù hợp với <strong style={{ color: 'var(--primary)' }}>{criteriaText}</strong>
                  </h2>
                );
              })()}
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              {(aiMeta || filters.tinh_thanh || filters.keyword || filters.hang_sao || filters.max_price || filters.id_diadiem || filters.tien_ich || activeCat !== 'all') && (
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
                  <RoundedSelect
                    maxWidth={210}
                    value={activeCat}
                    options={orderedCategories.map((cat) => ({
                      value: cat.id,
                      label: cat.label,
                    }))}
                    onChange={(nextCatId) => {
                      const targetCat = orderedCategories.find((c) => c.id === nextCatId);
                      if (targetCat) handleCategoryClick(targetCat);
                    }}
                  />
                  <RoundedSelect
                    maxWidth={220}
                    value={String(filters.tien_ich || '')}
                    options={[
                      { value: '', label: 'Tất cả tiện ích' },
                      ...amenities.map((a) => ({
                        value: String(a.id_tienich),
                        label: a.ten_tienich,
                      })),
                    ]}
                    onChange={(nextAmenityId) => {
                      const next = { ...filters, tien_ich: nextAmenityId };
                      setFilters(next);
                      fetchStandardHotels(next, stayPreset);
                    }}
                  />
                  <RoundedSelect
                    maxWidth={210}
                    value={filters.sort_by}
                    options={[
                      { value: 'rating_desc', label: 'Đánh giá cao nhất' },
                      { value: 'price_asc', label: 'Giá thấp đến cao' },
                      { value: 'price_desc', label: 'Giá cao đến thấp' },
                      { value: 'newest', label: 'Mới nhất' },
                    ]}
                    onChange={(nextVal) => {
                      const next = { ...filters, sort_by: nextVal };
                      setFilters(next);
                      fetchStandardHotels(next);
                    }}
                  />
                </>
              )}
            </div>
          </div>

      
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
            <>
              <div className="hotel-grid">
                {hotels.slice(0, visibleCount).map((hotel) => (
                <div className="hotel-card" key={hotel.id_khachsan}>
                  <div className="hotel-cover">
                    <img src={getHotelCover(hotel.id_khachsan, hotel)} alt={hotel.ten_khachsan} />
                    <div className="cover-badge-top">
                      <span className="pill-dark" title={formatPropertyType(hotel.loai_hinh)}>
                        <Star size={13} fill="#f59e0b" color="#f59e0b" style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {Number(hotel.diem_danh_gia || 0).toFixed(1)} ({hotel.so_luot_danh_gia || 0}) ·{' '}
                          {formatPropertyType(hotel.loai_hinh)}
                        </span>
                      </span>
                      {hotel.cho_phep_dat_theo_gio && (
                        <span
                          className="pill-ai"
                          style={{
                            background: '#0f766e',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            flexShrink: 0,
                          }}
                        >
                          <Clock size={12} /> Theo giờ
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
                          (() => {
                            const safeHours =
                              stayPreset !== 'THEO_DEM' && Number(stayPreset) > 0
                                ? Number(stayPreset)
                                : 2;
                            return (
                              <div className="price-text" style={{ whiteSpace: 'nowrap' }}>
                                {formatCurrency(Number(hotel.gia_theo_gio_thap_nhat) * safeHours)}{' '}
                                <span
                                  style={{
                                    fontSize: 12.5,
                                    fontWeight: 500,
                                    color: 'var(--text-muted)',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  / {safeHours} giờ
                                </span>
                              </div>
                            );
                          })()
                        ) : (
                          <>
                            <div className="price-text" style={{ fontSize: 15 }}>
                              {hotel.gia_thap_nhat > 0
                                ? `Từ ${formatCurrency(hotel.gia_thap_nhat)}`
                                : 'Liên hệ giá phòng'}
                            </div>
                            <div className="price-unit">
                              {hotel.gia_thap_nhat > 0 ? '/ đêm (giá khởi điểm)' : 'Đặt theo ngày / Qua đêm'}
                            </div>
                          </>
                        )}
                      </div>
                      <Link
                        to={buildHotelDetailUrl(hotel, {
                          checkIn: aiMeta
                            ? aiCheckIn || aiMeta?.extracted_filters?.ngay_nhan_phong || ''
                            : filters.ngay_nhan_phong,
                          checkOut: aiMeta
                            ? aiCheckOut || aiMeta?.extracted_filters?.ngay_tra_phong || ''
                            : filters.ngay_tra_phong,
                          hourlyDate: aiMeta ? '' : hourlyDate,
                          hourlyStart,
                          hours:
                            stayPreset !== 'THEO_DEM' && Number(stayPreset) > 0
                              ? Number(stayPreset)
                              : 2,
                          preferHourly: !aiMeta,
                        })}
                        className="btn btn-primary btn-sm"
                      >
                        Xem chi tiết
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
              </div>

              {hotels.length > INITIAL_VISIBLE_HOTELS && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 22 }}>
                  {visibleCount < hotels.length && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setVisibleCount((prev) => prev + INITIAL_VISIBLE_HOTELS)}
                    >
                      Xem thêm khách sạn (còn {hotels.length - visibleCount})
                    </button>
                  )}
                  {visibleCount > INITIAL_VISIBLE_HOTELS && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => {
                        setVisibleCount(INITIAL_VISIBLE_HOTELS);
                        document.getElementById('hotel-results')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      Thu gọn
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

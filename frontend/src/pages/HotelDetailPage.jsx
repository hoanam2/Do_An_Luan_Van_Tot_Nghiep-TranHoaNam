import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Flame,
  Heart,
  Image as ImageIcon,
  Info,
  MapPin,
  MessageCircle,
  Sparkles,
  Star,
  Tag,
  Zap,
} from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import BookingTimePicker from '../components/BookingTimePicker';
import BookingTypeDropdown from '../components/BookingTypeDropdown';
import HotelReviewSection from '../components/HotelReviewSection';
import HotelChatModal from '../components/HotelChatModal';
import { useAuth } from '../context/AuthContext';
import { isFavoriteHotel, toggleFavoriteHotel } from '../utils/favorites';
import {
  computeHourlyCheckoutTime,
  formatCurrency,
  formatPropertyType,
  getDefaultDates,
  getDefaultHourlySlot,
  getEffectiveHourlyPrice,
  getHotelCover,
  getNextDayStr,
  getTodayDateStr,
  isHourlySlotInPast,
} from '../utils/format';

const GALLERY_POOL = [
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=900&q=80',
];

const getRoomPhoto = (roomTypeId) =>
  GALLERY_POOL[Math.abs(Number(roomTypeId) || 0) % GALLERY_POOL.length];

export default function HotelDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const defaults = getDefaultDates();
  const defaultHourly = getDefaultHourlySlot();
  const todayStr = getTodayDateStr();

  const initialCheckIn = searchParams.get('checkIn') || defaults.checkIn;
  const safeCheckIn = initialCheckIn < todayStr ? todayStr : initialCheckIn;
  const initialCheckOut = searchParams.get('checkOut') || defaults.checkOut;
  const safeCheckOut =
    initialCheckOut <= safeCheckIn ? getNextDayStr(safeCheckIn, 1) : initialCheckOut;

  const [bookingMode, setBookingMode] = useState(
    searchParams.get('bookingMode') === 'THEO_GIO' ? 'THEO_GIO' : 'THEO_DEM'
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [checkIn, setCheckIn] = useState(safeCheckIn);
  const [checkOut, setCheckOut] = useState(safeCheckOut);
  const [hourlyDate, setHourlyDate] = useState(
    searchParams.get('bookingMode') === 'THEO_GIO' ? safeCheckIn : defaultHourly.date
  );
  const [hourlyStart, setHourlyStart] = useState(
    searchParams.get('startTime') || defaultHourly.startTime
  );
  const [hourlyHours, setHourlyHours] = useState(
    Number(searchParams.get('hours')) || defaultHourly.hours
  );
  const [activeNav, setActiveNav] = useState('flash');
  const [liked, setLiked] = useState(() => isFavoriteHotel(user?.id_nguoidung, id));

  useEffect(() => {
    setLiked(isFavoriteHotel(user?.id_nguoidung, id));
  }, [user?.id_nguoidung, id]);

  const [hotel, setHotel] = useState(null);
  const [availableRoomsByType, setAvailableRoomsByType] = useState({});
  const [reviewsData, setReviewsData] = useState({ stats: null, data: [] });
  const [aiSummary, setAiSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [similarHotels, setSimilarHotels] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const nights = useMemo(() => {
    const s = new Date(`${checkIn}T00:00:00Z`);
    const e = new Date(`${checkOut}T00:00:00Z`);
    const diff = Math.round((e - s) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [checkIn, checkOut]);

  const hourlyEndTime = useMemo(
    () => computeHourlyCheckoutTime(hourlyStart, hourlyHours),
    [hourlyStart, hourlyHours]
  );

  const isHourlyPast = useMemo(
    () => isHourlySlotInPast(hourlyDate, hourlyStart),
    [hourlyDate, hourlyStart]
  );

  const loadHotelData = async () => {
    const isHourly = bookingMode === 'THEO_GIO';
    if (!isHourly) {
      if (checkIn < todayStr) {
        setError('Không thể đặt phòng cho ngày trong quá khứ. Vui lòng chọn từ hôm nay trở đi.');
        return;
      }
      if (nights <= 0) {
        setError('Ngày trả phòng phải lớn hơn ngày nhận phòng ít nhất 1 đêm.');
        return;
      }
    } else {
      if (hourlyDate < todayStr) {
        setError('Không thể đặt phòng theo giờ cho ngày trong quá khứ.');
        return;
      }
      if (isHourlyPast) {
        setError('Khung giờ này đã trôi qua trong hôm nay. Vui lòng chọn giờ nhận phòng từ hiện tại trở đi.');
        return;
      }
      if (!hourlyEndTime) {
        setError('Giờ trả phòng theo giờ phải kết thúc trước 24:00 trong cùng ngày.');
        return;
      }
    }

    setLoading(true);
    setError('');
    try {
      const availParams = isHourly
        ? {
            loai_dat_phong: 'THEO_GIO',
            ngay_nhan_phong: hourlyDate,
            gio_nhan_phong: hourlyStart,
            so_gio: hourlyHours,
          }
        : {
            loai_dat_phong: 'THEO_DEM',
            ngay_nhan_phong: checkIn,
            ngay_tra_phong: checkOut,
          };

      const [hotelRes, revRes, simRes] = await Promise.all([
        apiClient.get(`/hotels/${id}`, { params: availParams }),
        apiClient.get(`/reviews/hotel/${id}`),
        apiClient.get(`/ai/hotels/${id}/similar?limit=4`),
      ]);

      const h = hotelRes.data?.data;
      setHotel(h);
      if (isHourly && h && !h.cho_phep_dat_theo_gio) {
        setBookingMode('THEO_DEM');
      }
      setReviewsData({ stats: revRes.data?.stats, data: revRes.data?.data || [] });
      setSimilarHotels(simRes.data?.data || []);

      if (h?.loai_phong?.length) {
        const pairs = await Promise.all(
          h.loai_phong.map(async (rt) => {
            const r = await apiClient.get(`/rooms/types/${rt.id_loaiphong}/rooms`, {
              params: availParams,
            });
            return [rt.id_loaiphong, r.data?.data || []];
          })
        );
        setAvailableRoomsByType(Object.fromEntries(pairs));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHotelData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, bookingMode, checkIn, checkOut, hourlyDate, hourlyStart, hourlyHours]);

  const openBookingModalForRoomType = (rt) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.vai_tro !== 'USER') {
      setError(`Bạn đang đăng nhập bằng tài khoản ${user.vai_tro}. Chỉ tài khoản Khách hàng (USER) mới được đặt phòng.`);
      return;
    }
    const isHourly = bookingMode === 'THEO_GIO' && hotel?.cho_phep_dat_theo_gio;
    if (!isHourly) {
      if (checkIn < todayStr) {
        setError('Không thể đặt phòng cho ngày trong quá khứ.');
        return;
      }
      if (nights <= 0) {
        setError('Ngày trả phòng phải lớn hơn ngày nhận phòng ít nhất 1 đêm.');
        return;
      }
    } else {
      if (isHourlyPast) {
        setError('Khung giờ bạn chọn đã trôi qua. Vui lòng chọn giờ nhận phòng từ hiện tại trở đi.');
        return;
      }
      if (!hourlyEndTime) {
        setError('Khung giờ trả phòng phải trước 24:00 trong cùng ngày.');
        return;
      }
    }

    const avail = availableRoomsByType[rt.id_loaiphong] || [];
    if (avail.length === 0) {
      setError('Loại phòng này hiện đã hết phòng trống trong khung thời gian bạn chọn.');
      return;
    }
    setError('');
    if (isHourly) {
      navigate(
        `/checkout?hotelId=${encodeURIComponent(id)}&roomTypeId=${encodeURIComponent(
          rt.id_loaiphong
        )}&bookingMode=THEO_GIO&checkIn=${encodeURIComponent(hourlyDate)}&startTime=${encodeURIComponent(
          hourlyStart
        )}&hours=${encodeURIComponent(hourlyHours)}`
      );
      return;
    }
    navigate(
      `/checkout?hotelId=${encodeURIComponent(id)}&roomTypeId=${encodeURIComponent(
        rt.id_loaiphong
      )}&bookingMode=THEO_DEM&checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
    );
  };

  const handleLoadAiSummary = async () => {
    setLoadingSummary(true);
    try {
      const res = await apiClient.get(`/ai/hotels/${id}/review-summary`);
      setAiSummary(res.data?.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingSummary(false);
    }
  };

  const scrollTo = (secId, tabKey) => {
    setActiveNav(tabKey);
    document.getElementById(secId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const sections = [
      { id: 'sec-flash', key: 'flash' },
      { id: 'sec-rooms', key: 'rooms' },
      { id: 'sec-reviews', key: 'reviews' },
      { id: 'sec-policy', key: 'policy' },
    ];
    const onScroll = () => {
      const offset = 220;
      let current = 'flash';
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el && el.getBoundingClientRect().top <= offset) {
          current = sec.key;
        }
      }
      setActiveNav(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (loading && !hotel) {
    return (
      <div className="container section">
        <div className="card">Đang tải thông tin khách sạn...</div>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Không tìm thấy khách sạn.'}</div>
      </div>
    );
  }

  const role = user?.vai_tro || null;
  const isVendorOwner =
    role === 'VENDOR' && Number(hotel.id_ncc) === Number(user?.ho_so_ncc?.id_ncc);

  if (role === 'VENDOR' && !isVendorOwner) {
    return (
      <div className="container section">
        <div className="card" style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center', padding: 32 }}>
          <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>
            Giới hạn truy cập Nhà cung cấp
          </h2>
          <p style={{ fontSize: 14.5, color: 'var(--text-muted)', marginBottom: 18 }}>
            Tài khoản Nhà cung cấp (VENDOR) chỉ được thêm khách sạn của mình và xem trước trang hiển thị của chính mình, không xem hoặc đặt phòng tại khách sạn của nhà cung cấp khác.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/vendor" className="btn btn-primary btn-sm">
              Vào Kênh Nhà cung cấp
            </Link>
            <Link to="/" className="btn btn-outline btn-sm">
              Xem khách sạn của tôi
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const mainCover = getHotelCover(hotel.id_khachsan, hotel);
  const subPhotos = [0, 1, 2, 3].map((i) => GALLERY_POOL[(Number(hotel.id_khachsan) + i) % GALLERY_POOL.length]);
  const avgScore = Number(reviewsData.stats?.diem_trung_binh || hotel.diem_danh_gia || 4.8);
  const displayScore = avgScore > 0 ? avgScore.toFixed(1) : '4.8';
  const totalReviews = reviewsData.stats?.tong_danh_gia ?? hotel.so_luot_danh_gia ?? 0;
  const flashRoomType = (hotel.loai_phong || [])[0] || null;

  return (
    <div style={{ paddingBottom: 48, background: '#ffffff' }}>
      {/* 0. THANH CHỌN ĐẶT PHÒNG NGANG FULL-WIDTH STICKY */}
      <div className="hd-sticky-band">
        <div className="container">
          <div className="hd-booking-bar hd-booking-bar-flush">
            <div className="hd-bar-cell">
              <label>Điểm đến / Khách sạn</label>
              <strong
                style={{
                  fontSize: 13.5,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {hotel.ten_khachsan}
              </strong>
            </div>

            <BookingTypeDropdown
              label="Loại đặt phòng"
              value={
                bookingMode === 'THEO_GIO' && hotel.cho_phep_dat_theo_gio
                  ? 'THEO_GIO'
                  : nights > 1
                  ? 'THEO_NGAY'
                  : 'QUA_DEM'
              }
              options={[
                ...(hotel.cho_phep_dat_theo_gio ? [{ value: 'THEO_GIO', label: 'Theo giờ' }] : []),
                { value: 'QUA_DEM', label: 'Qua đêm' },
                { value: 'THEO_NGAY', label: 'Theo ngày' },
              ]}
              onChange={(val) => {
                if (val === 'THEO_GIO') {
                  setBookingMode('THEO_GIO');
                } else if (val === 'QUA_DEM') {
                  setBookingMode('THEO_DEM');
                  setCheckOut(getNextDayStr(checkIn, 1));
                } else {
                  setBookingMode('THEO_DEM');
                  if (nights <= 1) setCheckOut(getNextDayStr(checkIn, 2));
                }
              }}
            />

            <BookingTimePicker
              bookingMode={hotel.cho_phep_dat_theo_gio ? bookingMode : 'THEO_DEM'}
              checkIn={checkIn}
              checkOut={checkOut}
              hourlyDate={hourlyDate}
              hourlyStart={hourlyStart}
              hourlyHours={hourlyHours}
              align="right"
              onApply={(vals) => {
                if (vals.bookingMode === 'THEO_GIO') {
                  setBookingMode('THEO_GIO');
                  setHourlyDate(vals.hourlyDate);
                  setHourlyStart(vals.hourlyStart);
                  setHourlyHours(vals.hourlyHours);
                } else {
                  setBookingMode('THEO_DEM');
                  setCheckIn(vals.checkIn);
                  setCheckOut(vals.checkOut);
                }
              }}
            />

            <button
              type="button"
              className="btn btn-primary"
              style={{ height: 46, padding: '0 22px' }}
              onClick={() => {
                loadHotelData();
                document.getElementById('sec-rooms')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              Cập nhật
            </button>
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 18 }}>
        {role === 'ADMIN' && (
          <div
            className="alert alert-info"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
          >
            <span>
              <strong>Chế độ xem Quản trị viên (ADMIN):</strong> Bạn đang xem giao diện hiển thị trên website, tài khoản Admin không được đặt phòng.
            </span>
            <Link to="/admin" className="btn btn-outline btn-sm">
              Về Cổng Quản trị
            </Link>
          </div>
        )}

        {role === 'VENDOR' && isVendorOwner && (
          <div
            className="alert alert-info"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
          >
            <span>
              <strong>Chế độ xem trước của Nhà cung cấp:</strong> Đây là trang hiển thị khách sạn của bạn trên website. Tài khoản Nhà cung cấp không được đặt phòng.
            </span>
            <Link to="/vendor" className="btn btn-primary btn-sm">
              Quản lý khách sạn tại Kênh NCC
            </Link>
          </div>
        )}

      {/* 1. MOSAIC GALLERY 5 ẢNH */}
      <div className="mosaic-gallery">
        <div className="mosaic-main">
          <img src={mainCover} alt={hotel.ten_khachsan} />
        </div>
        <div className="mosaic-grid">
          {subPhotos.map((src, idx) => (
            <div key={idx} className="mosaic-sub">
              <img src={src} alt={`${hotel.ten_khachsan} ${idx + 1}`} />
              {idx === 1 && (
                <button
                  type="button"
                  className={`mosaic-heart ${liked ? 'liked' : ''}`}
                  onClick={() => {
                    if (!hotel) return;
                    toggleFavoriteHotel(user?.id_nguoidung, hotel);
                    setLiked((v) => !v);
                  }}
                  aria-label="Yêu thích"
                >
                  <Heart size={18} fill={liked ? '#dc2626' : 'none'} color={liked ? '#dc2626' : '#334155'} />
                </button>
              )}
              {idx === 3 && (
                <span className="mosaic-count">
                  <ImageIcon size={14} /> {(hotel.loai_phong?.length || 2) * 4 + 5}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 2. HEADER TÊN KHÁCH SẠN & ĐIỂM ĐÁNH GIÁ */}
      <div className="hd-header-row">
        <div>
          <h1 className="hd-hotel-name">{hotel.ten_khachsan}</h1>
          <div className="hd-address-row">
            <MapPin size={15} color="#0f766e" />
            <span>
              {hotel.dia_chi}, {hotel.quan_huyen}, {hotel.tinh_thanh}
            </span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${hotel.ten_khachsan} ${hotel.dia_chi}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="hd-map-link"
            >
              Xem bản đồ
            </a>
          </div>
        </div>

        <div className="hd-header-right">
          <span className="hd-hot-badge">
            <Flame size={13} /> {formatPropertyType(hotel.loai_hinh)} · {hotel.hang_sao || 4}★
          </span>
          <div className="hd-score-inline">
            <Star size={16} fill="#f59e0b" color="#f59e0b" />
            <strong>{displayScore}</strong>
            <span>({totalReviews} đánh giá)</span>
          </div>
        </div>
      </div>

      {/* 3. THANH SUB-NAV TABS + NÚT CHAT HỖ TRỢ (STICKY SÁT DƯỚI THANH ĐẶT PHÒNG GIỐNG ẢNH 2) */}
      <div className="hd-tabs-bar hd-tabs-bar-sticky">
        <div className="hd-tabs-list">
          <button
            type="button"
            className={`hd-tab ${activeNav === 'flash' ? 'active' : ''}`}
            onClick={() => scrollTo('sec-flash', 'flash')}
          >
            Flash Sale
          </button>
          <button
            type="button"
            className={`hd-tab ${activeNav === 'rooms' ? 'active' : ''}`}
            onClick={() => scrollTo('sec-rooms', 'rooms')}
          >
            Danh sách phòng
          </button>
          <button
            type="button"
            className={`hd-tab ${activeNav === 'reviews' ? 'active' : ''}`}
            onClick={() => scrollTo('sec-reviews', 'reviews')}
          >
            Đánh giá
          </button>
          <button
            type="button"
            className={`hd-tab ${activeNav === 'policy' ? 'active' : ''}`}
            onClick={() => scrollTo('sec-policy', 'policy')}
          >
            Chính sách nhận / trả phòng
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setChatOpen(true)}
        >
          <MessageCircle size={15} /> Nhắn tin khách sạn
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* 4. KHỐI FLASH SALE (GIỐNG ẢNH 3 — TÔNG XANH NGỌC STAYWITHUS) */}
      {flashRoomType && (
        <section id="sec-flash" className="hd-flash-box">
          <div className="hd-flash-heading">
            <Zap size={20} fill="#0f766e" color="#0f766e" />
            <span>Flash Sale hôm nay</span>
          </div>

          <div className="hd-rooms-grid">
            {(() => {
              const avail = availableRoomsByType[flashRoomType.id_loaiphong] || [];
              const salePrice = Number(flashRoomType.gia_moi_dem);
              const origPrice = Math.round(salePrice / 0.82);
              return (
                <div className="hd-room-card">
                  <div className="hd-room-img">
                    <img src={getRoomPhoto(flashRoomType.id_loaiphong)} alt={flashRoomType.ten_loaiphong} />
                  </div>
                  <div className="hd-room-body">
                    <h3 className="hd-room-title">{flashRoomType.ten_loaiphong}</h3>
                    <div className="hd-room-meta">
                      Sức chứa {flashRoomType.suc_chua} người
                      {flashRoomType.dien_tich ? ` · ${flashRoomType.dien_tich} m²` : ''}
                    </div>
                    <div className="hd-room-badges">
                      <span className="hd-flash-pill">Flash Sale ⚡ -18%</span>
                      <span className="hd-left-pill">Chỉ còn {avail.length} phòng trống</span>
                    </div>
                    <div className="hd-room-price-row">
                      <div>
                        <div className="hd-price-main">
                          {formatCurrency(salePrice)}
                          <span className="price-strike" style={{ marginLeft: 8 }}>
                            {formatCurrency(origPrice)}
                          </span>
                        </div>
                        <div className="price-unit">/ đêm ({nights} đêm)</div>
                      </div>
                      {role === 'ADMIN' ? (
                        <button type="button" className="btn btn-outline btn-sm" disabled>
                          Chế độ xem Admin 
                        </button>
                      ) : role === 'VENDOR' ? (
                        <button type="button" className="btn btn-outline btn-sm" disabled>
                          Khách sạn của bạn 
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={avail.length === 0}
                          onClick={() => openBookingModalForRoomType(flashRoomType)}
                        >
                          {avail.length === 0 ? 'Hết phòng' : 'Đặt ngay'}
                        </button>
                      )}
                    </div>
                    <div className="hd-pay-note">
                      <CreditCard size={14} /> Hỗ trợ VNPay, MoMo, VietQR Sacombank hoặc trả tại quầy
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* 5. KHỐI DANH SÁCH PHÒNG */}
      <section id="sec-rooms" className="hd-rooms-band">
        <div className="section-header" style={{ marginBottom: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="section-title">Danh sách phòng</h2>
              {hotel.cho_phep_dat_theo_gio && (
                <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={12} /> Hỗ trợ đặt theo giờ
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="hd-rooms-grid">
          {(hotel.loai_phong || []).map((rt, idx) => {
            const avail = availableRoomsByType[rt.id_loaiphong] || [];
            const pct = [18, 22, 15, 20][idx % 4];
            const isHourly = bookingMode === 'THEO_GIO' && hotel.cho_phep_dat_theo_gio;
            const unitPrice = isHourly ? getEffectiveHourlyPrice(rt) : Number(rt.gia_moi_dem);
            const salePrice = isHourly ? unitPrice * hourlyHours : unitPrice;
            const origPrice = Math.round(salePrice / (1 - pct / 100));

            return (
              <div className="hd-room-card" key={rt.id_loaiphong}>
                <div className="hd-room-img">
                  <img src={getRoomPhoto(rt.id_loaiphong + 1)} alt={rt.ten_loaiphong} />
                </div>
                <div className="hd-room-body">
                  <h3 className="hd-room-title">{rt.ten_loaiphong}</h3>
                  <div className="hd-room-meta">
                    Sức chứa {rt.suc_chua} người {rt.dien_tich ? `· ${rt.dien_tich} m²` : ''}
                    {rt.mo_ta_lp ? ` · ${rt.mo_ta_lp}` : ''}
                  </div>

                  <div className="hd-room-badges">
                    <span className="hd-pct-pill">-{pct}%</span>
                    <span className="hd-left-pill">
                      {avail.length > 0 ? `Chỉ còn ${avail.length} phòng trống` : 'Hết phòng'}
                    </span>
                  </div>

                  <div className="hd-room-price-row">
                    <div>
                      <div className="hd-price-main">
                        {formatCurrency(salePrice)}
                        <span className="price-strike" style={{ marginLeft: 8 }}>
                          {formatCurrency(origPrice)}
                        </span>
                      </div>
                      <div className="price-unit">
                        {isHourly
                          ? `/ ${hourlyHours} giờ (${formatCurrency(unitPrice)}/giờ)`
                          : '/ đêm'}
                      </div>
                    </div>
                    {role === 'ADMIN' ? (
                      <button type="button" className="btn btn-outline btn-sm" disabled>
                        Chế độ xem Admin (Không đặt phòng)
                      </button>
                    ) : role === 'VENDOR' ? (
                      <button type="button" className="btn btn-outline btn-sm" disabled>
                        Khách sạn của bạn (Không đặt phòng)
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={avail.length === 0}
                        onClick={() => openBookingModalForRoomType(rt)}
                      >
                        {avail.length === 0 ? 'Hết phòng' : 'Đặt ngay'}
                      </button>
                    )}
                  </div>

                  <div className="hd-pay-note">
                    <CreditCard size={14} /> Thanh toán linh hoạt · Xuất hóa đơn VAT
                  </div>
                  <div className="hd-room-foot">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Info size={13} /> Hủy miễn phí trước nhận phòng
                    </span>
                    {role === 'ADMIN' ? (
                      <span className="badge badge-info">Chế độ xem Admin (Không đặt phòng)</span>
                    ) : role === 'VENDOR' ? (
                      <span className="badge badge-primary">Khách sạn của bạn (Không đặt phòng)</span>
                    ) : (
                      <button
                        type="button"
                        className="hd-room-detail-link"
                        onClick={() => openBookingModalForRoomType(rt)}
                        disabled={avail.length === 0}
                      >
                        Chọn phòng <ChevronRight size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. KHỐI ĐÁNH GIÁ TỪ KHÁCH ĐÃ LƯU TRÚ */}
      <HotelReviewSection
        hotelName={hotel.ten_khachsan}
        displayScore={displayScore}
        totalReviews={totalReviews}
        reviews={reviewsData.data}
        aiSummary={aiSummary}
        loadingSummary={loadingSummary}
        onLoadAiSummary={handleLoadAiSummary}
      />

      {/* 7. CHÍNH SÁCH NHẬN / TRẢ PHÒNG + KHUNG HỖ TRỢ + KHÁCH HÀNG CŨNG ĐÃ XEM (GIỐNG ẢNH 6) */}
      <section id="sec-policy" style={{ marginTop: 38 }}>
        <h2 className="section-title" style={{ marginBottom: 16 }}>
          Chính sách nhận / trả phòng
        </h2>
        <div className="hd-policy-grid">
          <div>
            <div className="hd-policy-title">Theo giờ</div>
            <div className="hd-policy-time">09:00 – 22:00</div>
          </div>
          <div>
            <div className="hd-policy-title">Qua đêm</div>
            <div className="hd-policy-time">22:00 – 12:00</div>
          </div>
          <div>
            <div className="hd-policy-title">Theo ngày</div>
            <div className="hd-policy-time">14:00 – 12:00</div>
          </div>
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 12 }}>
          Lưu ý: Chính sách hủy phòng phụ thuộc vào loại phòng và thời điểm đặt phòng trên StayWithUs.
        </p>

        <div className="hd-support-box">
          <div>
            <div style={{ fontSize: 14, color: '#334155', marginBottom: 10 }}>
              Bạn có câu hỏi về phòng hoặc dịch vụ tại <strong>{hotel.ten_khachsan}</strong>? Nhắn tin trực tiếp cho lễ tân khách sạn.
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ borderRadius: 999 }}
              onClick={() => setChatOpen(true)}
            >
              <MessageCircle size={15} /> Trò chuyện với khách sạn
            </button>
          </div>
        </div>
      </section>

      <HotelChatModal hotel={hotel} open={chatOpen} onClose={() => setChatOpen(false)} />

      {similarHotels.length > 0 && role !== 'VENDOR' && (
        <section style={{ marginTop: 38 }}>
          <h2 className="section-title" style={{ marginBottom: 16 }}>
            Khách hàng cũng đã xem
          </h2>
          <div className="hd-similar-grid">
            {similarHotels.map((sh) => (
              <Link
                key={sh.id_khachsan}
                to={`/hotels/${sh.id_khachsan}?checkIn=${checkIn}&checkOut=${checkOut}`}
                className="flash-card"
              >
                <div className="flash-cover">
                  <img src={getHotelCover(sh.id_khachsan, sh)} alt={sh.ten_khachsan} />
                  <span className="flash-star-pill">
                    <Star size={12} fill="#f59e0b" color="#f59e0b" /> {sh.hang_sao || 4}★
                  </span>
                </div>
                <div className="flash-body">
                  <div className="flash-name">{sh.ten_khachsan}</div>
                  <div className="hotel-loc" style={{ fontSize: 12.5 }}>
                    <MapPin size={12} /> {sh.quan_huyen}, {sh.tinh_thanh}
                  </div>
                  <div className="price-text" style={{ fontSize: 16, marginTop: 6 }}>
                    {formatCurrency(sh.gia_thap_nhat)}
                    <span className="price-unit"> / đêm</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  );
}

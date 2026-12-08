import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  CalendarCheck,
  ChevronDown,
  Flame,
  Heart,
  LayoutDashboard,
  LocateFixed,
  LogOut,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_CITIES, useUserLocation } from '../context/LocationContext';

function FlagIcon({ lang }) {
  if (lang === 'en') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ borderRadius: '50%', flexShrink: 0 }}>
        <clipPath id="ukFlag">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#ukFlag)">
          <rect width="24" height="24" fill="#012169" />
          <path d="M0 0L24 24M24 0L0 24" stroke="#fff" strokeWidth="4" />
          <path d="M0 0L24 24M24 0L0 24" stroke="#C8102E" strokeWidth="2" />
          <path d="M12 0V24M0 12H24" stroke="#fff" strokeWidth="6" />
          <path d="M12 0V24M0 12H24" stroke="#C8102E" strokeWidth="3.5" />
        </g>
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ borderRadius: '50%', flexShrink: 0 }}>
      <circle cx="12" cy="12" r="12" fill="#DA251D" />
      <polygon
        points="12,5.5 13.7,10.2 18.6,10.2 14.6,13.1 16.1,17.8 12,14.9 7.9,17.8 9.4,13.1 5.4,10.2 10.3,10.2"
        fill="#FFCD00"
      />
    </svg>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const {
    selectedCity,
    detecting,
    gpsError,
    selectCity,
    detectGpsLocation,
  } = useUserLocation();
  const navigate = useNavigate();
  const [lang, setLang] = useState('vi');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [locMenuOpen, setLocMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const locRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setLangMenuOpen(false);
        setUserMenuOpen(false);
      }
      if (locRef.current && !locRef.current.contains(e.target)) {
        setLocMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleLogout = () => {
    setUserMenuOpen(false);
    logout();
    navigate('/');
  };

  const role = user?.vai_tro || null; // null | 'USER' | 'VENDOR' | 'ADMIN'
  const isGuestOrCustomer = !role || role === 'USER';
  const avatarChar = (user?.ho_ten || 'U').trim().charAt(0).toUpperCase();

  const t =
    lang === 'en'
      ? {
          partner: 'Partner with us',
          explore: 'Explore',
          flash: 'Flash Sale',
          promos: 'Promotions',
          myVouchers: 'My Vouchers',
          destinations: 'Destinations',
          myBooking: 'My Bookings',
          account: 'Account',
          chatHotel: 'Chat with the hotel',
          favorites: 'My Favorites',
          vendor: 'Vendor Portal',
          admin: 'Admin Panel',
          adminVendors: 'Partner Management',
          vendorProfile: 'Vendor Profile',
          authBtn: 'Sign in / Sign up',
          logout: 'Sign Out',
          langLabel: 'EN',
        }
      : {
          partner: 'Hợp tác với chúng tôi',
          explore: 'Khám phá',
          flash: 'Flash Sale',
          promos: 'Ưu đãi',
          myVouchers: 'Kho Voucher',
          destinations: 'Điểm đến',
          myBooking: 'Đơn đặt phòng của tôi',
          account: 'Tài khoản',
          chatHotel: 'Trò chuyện với khách sạn',
          favorites: 'Khách sạn yêu thích',
          vendor: 'Kênh NCC',
          admin: 'Quản trị',
          adminVendors: 'Quản lý NCC',
          vendorProfile: 'Hồ sơ Nhà cung cấp',
          authBtn: 'Đăng nhập / Đăng ký',
          logout: 'Đăng xuất',
          langLabel: 'VI',
        };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* CỤM TRÁI: Logo + Vị trí & Tọa độ hiện tại + Hợp tác */}
        <div className="nav-left">
          <Link to="/" className="brand">
            <span className="brand-text">StayWithUs</span>
          </Link>

          {isGuestOrCustomer && (
            <div className="nav-loc-wrap" ref={locRef}>
              <button
                type="button"
                className={`nav-loc-btn ${locMenuOpen ? 'open' : ''}`}
                onClick={() => {
                  setLocMenuOpen((v) => !v);
                  setLangMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                title="Chọn khu vực / Định vị GPS"
              >
                <MapPin size={15} color="#0f766e" />
                <span className="nav-loc-city">
                  {selectedCity === 'ALL' ? 'Toàn quốc' : selectedCity}
                </span>
                <ChevronDown size={13} color="#64748b" />
              </button>

              {locMenuOpen && (
                <div className="nav-loc-menu">
                  <div className="nav-loc-menu-head">
                    <div style={{ fontWeight: 700, fontSize: 13, color: '#0f172a' }}>
                      Chọn khu vực của bạn
                    </div>
                  </div>

                  <button
                    type="button"
                    className="nav-loc-gps-btn"
                    disabled={detecting}
                    onClick={detectGpsLocation}
                  >
                    <LocateFixed size={14} />
                    {detecting ? 'Đang định vị GPS...' : 'Định vị vị trí hiện tại'}
                  </button>

                  {gpsError && (
                    <div style={{ fontSize: 11.5, color: '#dc2626', padding: '4px 12px' }}>
                      {gpsError}
                    </div>
                  )}

                  <div className="nav-loc-divider" />

                  <div className="nav-loc-list">
                    {SUPPORTED_CITIES.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        className={`nav-loc-item ${selectedCity === c.name ? 'active' : ''}`}
                        onClick={() => {
                          selectCity(c.name);
                          setLocMenuOpen(false);
                        }}
                      >
                        <span>{c.name}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      className={`nav-loc-item ${selectedCity === 'ALL' ? 'active' : ''}`}
                      onClick={() => {
                        selectCity('ALL');
                        setLocMenuOpen(false);
                      }}
                    >
                      <span>Tất cả khu vực</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {!user && (
            <>
              <span className="nav-divider" />
              <NavLink
                to="/partner"
                className={({ isActive }) => `nav-partner-link ${isActive ? 'active' : ''}`}
              >
                <Briefcase size={15} />
                <span>{t.partner}</span>
              </NavLink>
            </>
          )}
        </div>

        {/* CỤM GIỮA: Mỗi nút dẫn sang 1 trang riêng thực sự */}
        <nav className="nav-links nav-center">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            {t.explore}
          </NavLink>

          {isGuestOrCustomer && (
            <>
              <NavLink to="/flash-sale" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Flame size={15} color="#ea580c" /> {t.flash}
              </NavLink>
              <NavLink to="/promotions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Ticket size={15} /> {t.promos}
              </NavLink>
            </>
          )}

          {role === 'VENDOR' && (
            <NavLink to="/vendor" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={15} /> {t.vendor}
            </NavLink>
          )}

          {role === 'ADMIN' && (
            <>
              <NavLink to="/admin" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <ShieldCheck size={15} /> {t.admin}
              </NavLink>
              <NavLink to="/admin/vendors" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <LayoutDashboard size={15} /> {t.adminVendors}
              </NavLink>
            </>
          )}
        </nav>

        {/* CỤM PHẢI: icon nhỏ Hợp tác (khi là USER) + Ngôn ngữ + Tài khoản Dropdown */}
        <div className="nav-actions" ref={menuRef}>
          {role === 'USER' && (
            <NavLink
              to="/partner"
              className={({ isActive }) => `nav-icon-btn ${isActive ? 'active' : ''}`}
              title={t.partner}
              aria-label={t.partner}
            >
              <Briefcase size={16} />
            </NavLink>
          )}

          <div className="lang-wrap">
            <button
              type="button"
              className="lang-btn"
              onClick={() => {
                setLangMenuOpen((v) => !v);
                setUserMenuOpen(false);
              }}
            >
              <FlagIcon lang={lang} />
              <span>{t.langLabel}</span>
              <ChevronDown size={14} />
            </button>

            {langMenuOpen && (
              <div className="lang-menu">
                <button
                  type="button"
                  className={`lang-item ${lang === 'vi' ? 'active' : ''}`}
                  onClick={() => {
                    setLang('vi');
                    setLangMenuOpen(false);
                  }}
                >
                  <FlagIcon lang="vi" /> Tiếng Việt
                </button>
                <button
                  type="button"
                  className={`lang-item ${lang === 'en' ? 'active' : ''}`}
                  onClick={() => {
                    setLang('en');
                    setLangMenuOpen(false);
                  }}
                >
                  <FlagIcon lang="en" /> English
                </button>
              </div>
            )}
          </div>

          {user ? (
            <div className="lang-wrap">
              <button
                type="button"
                className="account-trigger"
                title={user.ho_ten}
                aria-label="Tài khoản"
                onClick={() => {
                  setUserMenuOpen((v) => !v);
                  setLangMenuOpen(false);
                }}
              >
                <span className="account-avatar">{avatarChar}</span>
                <ChevronDown size={14} />
              </button>

              {userMenuOpen && (
                <div className="account-menu acc-dd-menu">
                  <div className="acc-dd-head">
                    <div className="acc-dd-avatar">{avatarChar}</div>
                    <div style={{ minWidth: 0 }}>
                      <div className="acc-dd-name">{user.ho_ten}</div>
                      <div className="acc-dd-sub">{user.sdt || user.email}</div>
                    </div>
                  </div>

                  <div className="acc-dd-sep" />

                  <Link
                    to="/profile"
                    className="acc-dd-item"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <UserCircle2 size={18} strokeWidth={1.7} /> <span>{t.account}</span>
                  </Link>

                  {role === 'USER' && (
                    <>
                      <Link
                        to="/my-bookings"
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <CalendarCheck size={18} strokeWidth={1.7} /> <span>{t.myBooking}</span>
                      </Link>
                      <a
                        href="mailto:hoanamtran68@gmail.com?subject=Trò chuyện hỗ trợ khách sạn StayWithUs"
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <MessageCircle size={18} strokeWidth={1.7} /> <span>{t.chatHotel}</span>
                      </a>
                      <Link
                        to="/profile?tab=favorites"
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Heart size={18} strokeWidth={1.7} /> <span>{t.favorites}</span>
                      </Link>
                    </>
                  )}

                  {role === 'VENDOR' && (
                    <>
                      <Link
                        to="/vendor"
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <LayoutDashboard size={18} strokeWidth={1.7} /> <span>{t.vendor}</span>
                      </Link>
                      <Link
                        to="/profile?tab=vendor"
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Building2 size={18} strokeWidth={1.7} /> <span>{t.vendorProfile}</span>
                      </Link>
                    </>
                  )}

                  {role === 'ADMIN' && (
                    <>
                      <Link
                        to="/admin"
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <ShieldCheck size={18} strokeWidth={1.7} /> <span>{t.admin}</span>
                      </Link>
                      <Link
                        to="/admin/vendors"
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <LayoutDashboard size={18} strokeWidth={1.7} /> <span>{t.adminVendors}</span>
                      </Link>
                    </>
                  )}

                  <button type="button" className="acc-dd-item acc-dd-logout" onClick={handleLogout}>
                    <LogOut size={18} strokeWidth={1.7} /> <span>{t.logout}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="nav-auth-cta">
              {t.authBtn}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

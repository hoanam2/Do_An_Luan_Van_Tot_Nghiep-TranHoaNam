import { useCallback, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import useClickOutside from '../hooks/useClickOutside';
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
  Ticket,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_CITIES, useUserLocation } from '../context/LocationContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { selectedCity, detecting, gpsError, selectCity, detectGpsLocation } = useUserLocation();
  const navigate = useNavigate();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [locMenuOpen, setLocMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const locRef = useRef(null);

  const closeUserMenu = useCallback(() => setUserMenuOpen(false), []);
  const closeLocMenu = useCallback(() => setLocMenuOpen(false), []);

  useClickOutside(menuRef, closeUserMenu, userMenuOpen);
  useClickOutside(locRef, closeLocMenu, locMenuOpen);

  const handleLogout = () => {
    setUserMenuOpen(false);
    logout();
    navigate('/');
  };

  const role = user?.vai_tro || null; // null | 'USER' | 'VENDOR' | 'ADMIN'
  const isGuestOrCustomer = !role || role === 'USER';
  const avatarChar = (user?.ho_ten || 'U').trim().charAt(0).toUpperCase();

  // Gom gọn các mục menu tài khoản theo vai trò (không lặp lại link đã có trên Navbar giữa)
  const accountMenuItems = [
    { key: 'profile', to: '/profile', icon: UserCircle2, label: 'Tài khoản' },
    ...(role === 'USER'
      ? [
          { key: 'bookings', to: '/my-bookings', icon: CalendarCheck, label: 'Đơn đặt phòng của tôi' },
          { key: 'vouchers', to: '/my-vouchers', icon: Ticket, label: 'Kho Voucher' },
          { key: 'favorites', to: '/profile?tab=favorites', icon: Heart, label: 'Khách sạn yêu thích' },
          {
            key: 'support',
            href: 'mailto:hoanamtran68@gmail.com?subject=Hỗ trợ khách hàng StayWithUs',
            icon: MessageCircle,
            label: 'Hỗ trợ StayWithUs',
          },
        ]
      : []),
    ...(role === 'VENDOR'
      ? [{ key: 'vendor-profile', to: '/profile?tab=vendor', icon: Building2, label: 'Hồ sơ Nhà cung cấp' }]
      : []),
  ];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        {/* CỤM TRÁI: Logo + Chọn khu vực + Hợp tác (cho khách & USER) */}
        <div className="nav-left">
          <Link to="/" className="brand">
            <span className="brand-text">StayWithUs</span>
          </Link>

          {isGuestOrCustomer && (
            <>
              <div className="nav-loc-wrap" ref={locRef}>
                <button
                  type="button"
                  className={`nav-loc-btn ${locMenuOpen ? 'open' : ''}`}
                  onClick={() => {
                    setLocMenuOpen((v) => !v);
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

              <span className="nav-divider" />
              <NavLink
                to="/partner"
                className={({ isActive }) => `nav-partner-link ${isActive ? 'active' : ''}`}
              >
                <Briefcase size={15} />
                <span>Hợp tác với chúng tôi</span>
              </NavLink>
            </>
          )}
        </div>

        {/* CỤM GIỮA: Điều hướng chính theo vai trò */}
        <nav className="nav-links nav-center">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Khám phá
          </NavLink>

          {isGuestOrCustomer && (
            <>
              <NavLink to="/flash-sale" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Flame size={15} color="#ea580c" /> Flash Sale
              </NavLink>
              <NavLink to="/promotions" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Ticket size={15} /> Ưu đãi
              </NavLink>
            </>
          )}

          {role === 'VENDOR' && (
            <NavLink to="/vendor" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={15} /> Kênh NCC
            </NavLink>
          )}

          {role === 'ADMIN' && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <ShieldCheck size={15} /> Quản trị
            </NavLink>
          )}
        </nav>

        {/* CỤM PHẢI: Tài khoản Dropdown */}
        <div className="nav-actions" ref={menuRef}>
          {user ? (
            <div className="lang-wrap">
              <button
                type="button"
                className="account-trigger"
                title={user.ho_ten}
                aria-label="Tài khoản"
                onClick={() => setUserMenuOpen((v) => !v)}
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

                  {accountMenuItems.map((item) => {
                    const Icon = item.icon;
                    if (item.href) {
                      return (
                        <a
                          key={item.key}
                          href={item.href}
                          className="acc-dd-item"
                          onClick={() => setUserMenuOpen(false)}
                        >
                          <Icon size={18} strokeWidth={1.7} /> <span>{item.label}</span>
                        </a>
                      );
                    }
                    return (
                      <Link
                        key={item.key}
                        to={item.to}
                        className="acc-dd-item"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <Icon size={18} strokeWidth={1.7} /> <span>{item.label}</span>
                      </Link>
                    );
                  })}

                  <button type="button" className="acc-dd-item acc-dd-logout" onClick={handleLogout}>
                    <LogOut size={18} strokeWidth={1.7} /> <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="nav-auth-cta">
              Đăng nhập / Đăng ký
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

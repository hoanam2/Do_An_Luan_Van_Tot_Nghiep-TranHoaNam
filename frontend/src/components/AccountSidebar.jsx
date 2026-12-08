import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  CalendarClock,
  Coins,
  FileSpreadsheet,
  Heart,
  LogOut,
  MessageCircle,
  Settings,
  Ticket,
  UserSquare2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AccountSidebar({ onComingSoon }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const avatarChar = (user?.ho_ten || 'U').trim().charAt(0).toUpperCase();
  const currentPath = location.pathname;
  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab') || '';

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  const notifySoon = (label) => {
    if (onComingSoon) {
      onComingSoon(`Tính năng "${label}" đang được phát triển và sẽ sớm ra mắt trên StayWithUs.`);
    }
  };

  return (
    <aside className="mb-sidebar">
      <div className="mb-user-head">
        <div className="mb-user-avatar">{avatarChar}</div>
        <div style={{ minWidth: 0 }}>
          <div className="mb-user-name">{user?.ho_ten || 'Khách hàng'}</div>
          <div className="mb-user-sub">{user?.sdt || user?.email}</div>
        </div>
      </div>

      <nav className="mb-menu">
        <Link
          to="/profile"
          className={`mb-menu-item ${
            currentPath === '/profile' && (!currentTab || currentTab === 'info') ? 'active' : ''
          }`}
        >
          <UserSquare2 size={16} /> Hồ sơ của tôi
        </Link>

        <Link
          to="/profile?tab=password"
          className={`mb-menu-item ${
            currentPath === '/profile' && currentTab === 'password' ? 'active' : ''
          }`}
        >
          <Settings size={16} /> Cài đặt tài khoản
        </Link>

        <Link
          to="/profile?tab=invoice"
          className={`mb-menu-item ${
            currentPath === '/profile' && currentTab === 'invoice' ? 'active' : ''
          }`}
        >
          <FileSpreadsheet size={16} /> Thông tin xuất hóa đơn
        </Link>

        <Link
          to="/my-bookings"
          className={`mb-menu-item ${currentPath === '/my-bookings' ? 'active' : ''}`}
        >
          <CalendarClock size={16} /> Đơn đặt phòng của tôi
        </Link>

        <button
          type="button"
          className="mb-menu-item"
          onClick={() => notifySoon('Trò chuyện với khách sạn')}
        >
          <MessageCircle size={16} /> Trò chuyện với khách sạn
        </button>

        <Link
          to="/profile?tab=favorites"
          className={`mb-menu-item ${
            currentPath === '/profile' && currentTab === 'favorites' ? 'active' : ''
          }`}
        >
          <Heart size={16} /> Khách sạn yêu thích
        </Link>

        <Link
          to="/my-vouchers?tab=stamps"
          className={`mb-menu-item ${
            currentPath === '/my-vouchers' && currentTab === 'stamps' ? 'active' : ''
          }`}
        >
          <Award size={16} /> Tem tích lũy của tôi
        </Link>

        <button
          type="button"
          className="mb-menu-item"
          onClick={() => notifySoon('Điểm thưởng StayXu')}
        >
          <Coins size={16} /> Điểm thưởng StayXu
        </button>

        <Link
          to="/my-vouchers"
          className={`mb-menu-item ${
            currentPath === '/my-vouchers' && currentTab !== 'stamps' ? 'active' : ''
          }`}
        >
          <Ticket size={16} /> Kho Voucher của tôi
        </Link>
      </nav>

      <div className="mb-menu-divider" />

      <button type="button" className="mb-menu-item mb-logout-btn" onClick={handleSignOut}>
        <LogOut size={16} /> Đăng xuất
      </button>
    </aside>
  );
}

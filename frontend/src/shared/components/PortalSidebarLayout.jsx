import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';

const STORAGE_KEY = 'staywithus_portal_sidebar_collapsed';

const getInitials = (name) => {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

/**
 * Bố cục thanh điều hướng bên trái (Sidebar) có thể đóng/mở ra vào
 * dùng chung cho Quản trị viên (ADMIN) và Nhà cung cấp (VENDOR).
 * Tên tài khoản & vai trò luôn nằm ở trên cùng của thanh sidebar.
 */
export default function PortalSidebarLayout({
  accountName,
  accountSubtitle,
  items = [],
  activeId,
  onSelect,
  className = '',
  children,
}) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const renderNavItem = (item) => {
    const Icon = item.icon;
    const isActive = item.id === activeId;
    const commonClass = `portal-nav-item ${isActive ? 'active' : ''}`;
    const inner = (
      <>
        <Icon size={18} className="portal-nav-icon" />
        {!collapsed && <span className="portal-nav-label">{item.label}</span>}
        {!collapsed && Number(item.count) > 0 && (
          <span className="portal-nav-count">{item.count}</span>
        )}
      </>
    );

    if (item.to) {
      return (
        <Link
          key={item.id}
          to={item.to}
          className={commonClass}
          title={collapsed ? item.label : undefined}
          onClick={() => setMobileOpen(false)}
        >
          {inner}
        </Link>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        className={commonClass}
        title={collapsed ? item.label : undefined}
        onClick={() => {
          onSelect?.(item.id);
          setMobileOpen(false);
        }}
      >
        {inner}
      </button>
    );
  };

  return (
    <div className={`portal-shell ${collapsed ? 'is-collapsed' : ''} ${className}`.trim()}>
      {/* Nút mở menu trên màn hình nhỏ */}
      <button
        type="button"
        className="portal-mobile-toggle"
        onClick={() => setMobileOpen(true)}
        aria-label="Mở thanh điều hướng"
      >
        <Menu size={18} />
        <span>Menu điều hướng</span>
      </button>

      {mobileOpen && (
        <div
          className="portal-mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`portal-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Trên cùng: Tên tài khoản + Nút thu gọn / mở rộng */}
        <div className="portal-account-head">
          <div className="portal-account-info" title={accountName || ''}>
            <div className="portal-avatar">{getInitials(accountName)}</div>
            {!collapsed && (
              <div className="portal-account-text">
                <div className="portal-account-name">{accountName || 'Tài khoản'}</div>
                {accountSubtitle && (
                  <div className="portal-account-sub">{accountSubtitle}</div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="portal-collapse-btn"
            onClick={toggleCollapse}
            title={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>

          <button
            type="button"
            className="portal-mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Đóng thanh điều hướng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Danh sách các mục chuyển trang */}
        <nav className="portal-nav-list" aria-label="Điều hướng quản trị">
          {items.map(renderNavItem)}
        </nav>
      </aside>

      <main className="portal-main">{children}</main>
    </div>
  );
}

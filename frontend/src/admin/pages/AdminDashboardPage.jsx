import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../shared/api/client';
import { useAuth } from '../../shared/context/AuthContext';
import PortalSidebarLayout from '../../shared/components/PortalSidebarLayout';
import { ADMIN_NAV_ITEMS } from '../constants/adminNav';
import AdminOverviewTab from '../components/AdminOverviewTab';
import AdminBookingsTab from '../components/AdminBookingsTab';
import AdminPaymentsTab from '../components/AdminPaymentsTab';
import AdminVouchersTab from '../components/AdminVouchersTab';
import AdminEventsTab from '../components/AdminEventsTab';
import AdminCustomersTab from '../components/AdminCustomersTab';
import AdminReviewsTab from '../components/AdminReviewsTab';
import AdminCategoriesTab from '../components/AdminCategoriesTab';
import { fetchAdminDashboardBundle, syncAllAiEmbeddings } from '../services/admin.service.js';

export default function AdminDashboardPage({ initialTab = 'overview' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const activeTab = initialTab || 'overview';

  const [loading, setLoading] = useState(true);
  const [syncingAi, setSyncingAi] = useState(false);
  const [error, setError] = useState('');
  const refundNotifiedRef = useRef(false);

  const [overview, setOverview] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [vouchers, setVouchers] = useState([]);
  const [events, setEvents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [locations, setLocations] = useState([]);
  const [amenities, setAmenities] = useState([]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const bundle = await fetchAdminDashboardBundle(2026);
      setOverview(bundle.overview);
      setRevenue(bundle.revenue);
      setVouchers(bundle.vouchers.filter((v) => !v.id_khachsan));
      setEvents(bundle.events);
      const nextPayments = bundle.payments || [];
      setPayments(nextPayments);
      setCustomers(bundle.customers);
      setBookings(bundle.bookings || []);
      setReviews(bundle.reviews || []);
      setLocations(bundle.locations || []);
      setAmenities(bundle.amenities || []);

      const refundCount = nextPayments.filter((p) => p.can_hoan_tien).length;
      if (refundCount > 0 && !refundNotifiedRef.current) {
        refundNotifiedRef.current = true;
        toast.warning(
          `Hiện có ${refundCount} giao dịch cần hoàn tiền cho khách hàng. Vui lòng kiểm tra mục Quản lý Thanh toán!`,
          { duration: 6000 }
        );
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSyncAi = async () => {
    setSyncingAi(true);
    setError('');
    try {
      const res = await syncAllAiEmbeddings(false);
      toast.success(res?.message || 'Đã đồng bộ vector AI Gemini thành công.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSyncingAi(false);
    }
  };

  const pendingRefundPayments = payments.filter((p) => p.can_hoan_tien);

  const sidebarItems = ADMIN_NAV_ITEMS.map((item) => {
    if (item.id === 'bookings') return { ...item, count: bookings.length };
    if (item.id === 'payments') return { ...item, count: payments.length };
    if (item.id === 'customers') return { ...item, count: customers.length };
    if (item.id === 'reviews') return { ...item, count: reviews.length };
    return item;
  });

  return (
    <PortalSidebarLayout
      accountName={user?.ho_ten || 'Quản trị viên'}
      accountSubtitle="Quản trị viên hệ thống"
      items={sidebarItems}
      activeId={activeTab}
    >
      <div className="section-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="section-title">Quản trị Hệ thống StayWithUs</h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            Thống kê toàn sàn, phát hành voucher website, tổ chức sự kiện đặc quyền, quản lý thanh
            toán &amp; lịch sử khách hàng.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleSyncAi} disabled={syncingAi}>
          <Sparkles size={15} /> {syncingAi ? 'Đang tạo vector Gemini...' : 'Đồng bộ Vector AI'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {pendingRefundPayments.length > 0 && (
        <div
          className="alert"
          style={{
            background: '#fafafa',
            border: '1px solid #e4e4e7',
            borderLeft: '3px solid #b45309',
            color: '#27272a',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, color: '#b45309' }} />
            <span>
              <strong>Giao dịch chờ hoàn tiền:</strong> Có{' '}
              <strong>{pendingRefundPayments.length}</strong> giao dịch đã thu tiền thuộc đơn{' '}
              <strong>Đã hủy / Từ chối</strong> đang chờ xác nhận hoàn tiền cho khách hàng.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() =>
              navigate('/admin/payments', { state: { statusFilter: 'CAN_HOAN_TIEN' } })
            }
          >
            Xem giao dịch chờ hoàn tiền
          </button>
        </div>
      )}

      {loading ? (
        <div className="card">Đang tải dữ liệu quản trị...</div>
      ) : (
        <>
          {activeTab === 'overview' && <AdminOverviewTab overview={overview} revenue={revenue} />}
          {activeTab === 'bookings' && <AdminBookingsTab bookings={bookings} />}
          {activeTab === 'payments' && (
            <AdminPaymentsTab
              key={location.state?.statusFilter || 'all'}
              payments={payments}
              initialStatusFilter={location.state?.statusFilter || ''}
              onUpdated={loadData}
              onError={setError}
            />
          )}
          {activeTab === 'vouchers' && (
            <AdminVouchersTab vouchers={vouchers} onUpdated={loadData} onError={setError} />
          )}
          {activeTab === 'events' && (
            <AdminEventsTab events={events} onUpdated={loadData} onError={setError} />
          )}
          {activeTab === 'customers' && (
            <AdminCustomersTab customers={customers} onUpdated={loadData} onError={setError} />
          )}
          {activeTab === 'reviews' && <AdminReviewsTab reviews={reviews} onUpdated={loadData} />}
          {activeTab === 'categories' && (
            <AdminCategoriesTab
              locations={locations}
              amenities={amenities}
              onUpdated={loadData}
            />
          )}
        </>
      )}
    </PortalSidebarLayout>
  );
}

import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck,
  ConciergeBell,
  FileText,
  MessageSquare,
  ScrollText,
  Ticket,
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { useAuth } from '../../shared/context/AuthContext';
import PortalSidebarLayout from '../../shared/components/PortalSidebarLayout';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { formatPropertyType, getHotelCover } from '../../shared/utils/format';
import VendorBookingsTab from '../components/VendorBookingsTab';
import VendorContractTab from '../components/VendorContractTab';
import VendorHotelsTab from '../components/VendorHotelsTab';
import VendorOverviewTab from '../components/VendorOverviewTab';
import VendorPolicyTab from '../components/VendorPolicyTab';
import VendorReviewsTab from '../components/VendorReviewsTab';
import VendorRoomsTab from '../components/VendorRoomsTab';
import VendorServicesTab from '../components/VendorServicesTab';
import VendorVouchersTab from '../components/VendorVouchersTab';

const TABS = [
  { id: 'overview', label: 'Tổng quan', icon: BarChart3, to: '/vendor' },
  { id: 'bookings', label: 'Đơn đặt phòng', icon: CalendarCheck, to: '/vendor/bookings' },
  { id: 'hotels', label: 'Khách sạn', icon: Building2, to: '/vendor/hotels' },
  { id: 'rooms', label: 'Phòng & Tình trạng', icon: BedDouble, to: '/vendor/rooms' },
  { id: 'services', label: 'Dịch vụ', icon: ConciergeBell, to: '/vendor/services' },
  { id: 'vouchers', label: 'Voucher khách sạn', icon: Ticket, to: '/vendor/vouchers' },
  { id: 'policies', label: 'Chính sách khách sạn', icon: ScrollText, to: '/vendor/policies' },
  { id: 'reviews', label: 'Đánh giá khách hàng', icon: MessageSquare, to: '/vendor/reviews' },
  { id: 'contract', label: 'Hợp đồng & Hợp tác', icon: FileText, to: '/vendor/contract' },
];

export default function VendorDashboardPage({ initialTab = 'overview' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const activeTab =
    initialTab && initialTab !== 'overview'
      ? initialTab
      : location.state?.activeTab || initialTab || 'overview';
  const setActiveTab = (nextTab) => {
    navigate(nextTab === 'overview' ? '/vendor' : `/vendor/${nextTab}`);
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dữ liệu cốt lõi của NCC
  const [overview, setOverview] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [hotels, setHotels] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [vouchers, setVouchers] = useState([]);

  // Khách sạn đang chọn để quản lý Phòng / Dịch vụ / Chính sách / Đánh giá
  const [selectedHotelId, setSelectedHotelId] = useState(
    () => location.state?.selectedHotelId || ''
  );
  const [roomTypes, setRoomTypes] = useState([]);
  const [roomsByType, setRoomsByType] = useState({});
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);

  // Điều hướng nhanh từ banner cảnh báo hoặc từ thẻ phòng sang tab Đơn đặt phòng
  const [bookingExternalFilter, setBookingExternalFilter] = useState('');
  const [pendingBookingDetailId, setPendingBookingDetailId] = useState(null);

  useEffect(() => {
    if (location.state?.vendorSuccess) {
      toast.success(location.state.vendorSuccess);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadCoreData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, revRes, profRes, hRes, bRes, vRes] = await Promise.all([
        apiClient.get('/reports/vendor/overview').catch(() => ({ data: { data: null } })),
        apiClient.get('/reports/vendor/revenue?year=2026').catch(() => ({ data: { data: null } })),
        apiClient.get('/vendors/me').catch(() => ({ data: { data: null } })),
        apiClient.get('/hotels/vendor/my-hotels').catch(() => ({ data: { data: [] } })),
        apiClient.get('/bookings/vendor/list').catch(() => ({ data: { data: [] } })),
        apiClient.get('/vouchers/vendor/my-vouchers').catch(() => ({ data: { data: [] } })),
      ]);

      setOverview(ovRes.data?.data);
      setRevenue(revRes.data?.data);
      setVendorProfile(profRes.data?.data);

      const myHotels = hRes.data?.data || [];
      setHotels(myHotels);
      setBookings(bRes.data?.data || []);
      setVouchers(vRes.data?.data || []);

      if (myHotels.length > 0 && !selectedHotelId) {
        setSelectedHotelId(String(myHotels[0].id_khachsan));
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadHotelSubResources = async (hotelId) => {
    if (!hotelId) return;
    try {
      const [rtRes, svcRes, revRes] = await Promise.all([
        apiClient.get(`/hotels/${hotelId}/room-types`),
        apiClient.get(`/hotels/${hotelId}/services`),
        apiClient.get(`/reviews/hotel/${hotelId}?limit=50`),
      ]);

      const rts = rtRes.data?.data || [];
      setRoomTypes(rts);
      setServices(svcRes.data?.data || []);
      setReviews(revRes.data?.data || []);

      if (rts.length > 0) {
        const pairs = await Promise.all(
          rts.map(async (rt) => {
            const r = await apiClient.get(`/rooms/types/${rt.id_loaiphong}/rooms`);
            return [rt.id_loaiphong, r.data?.data || []];
          })
        );
        setRoomsByType(Object.fromEntries(pairs));
      } else {
        setRoomsByType({});
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    loadCoreData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedHotelId) {
      loadHotelSubResources(selectedHotelId);
    }
  }, [selectedHotelId]);

  const overdueBookings = bookings.filter((b) => b.qua_han_checkout);
  const pendingRefundBookings = bookings.filter((b) => b.can_hoan_tien);

  const renderHotelSelector = ({ centered = false } = {}) => {
    const activeHotel = hotels.find((h) => String(h.id_khachsan) === String(selectedHotelId));
    return (
      <div
        className="vendor-hotel-picker"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: centered ? 'center' : 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          ...(centered
            ? {
                maxWidth: 680,
                margin: '0 auto',
                padding: '16px 20px',
                borderRadius: 14,
                background: '#f8fafc',
                border: '1px solid var(--border)',
              }
            : {}),
        }}
      >
        {activeHotel && (
          <img
            src={getHotelCover(activeHotel.id_khachsan, activeHotel)}
            alt={activeHotel.ten_khachsan}
            style={{
              width: centered ? 112 : 84,
              height: centered ? 78 : 60,
              borderRadius: 12,
              objectFit: 'cover',
              border: '1px solid var(--border)',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.08)',
              flexShrink: 0,
            }}
          />
        )}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            flex: centered ? '1 1 320px' : '0 1 420px',
            minWidth: 260,
          }}
        >
          <label style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-muted)' }}>
            Đang quản lý khách sạn
            {activeHotel ? ` · ${formatPropertyType(activeHotel.loai_hinh)}` : ''}:
          </label>
          <RoundedSelect
            maxWidth={centered ? 520 : 440}
            value={selectedHotelId}
            options={hotels.map((h) => ({
              value: String(h.id_khachsan),
              label: `#${h.id_khachsan} — ${h.ten_khachsan} (${h.quan_huyen || h.tinh_thanh})`,
            }))}
            onChange={(val) => setSelectedHotelId(val)}
          />
        </div>
      </div>
    );
  };

  const sidebarItems = TABS.map((t) => {
    if (t.id === 'bookings') return { ...t, count: bookings.length };
    if (t.id === 'vouchers') return { ...t, count: vouchers.length };
    if (t.id === 'hotels') return { ...t, count: hotels.length };
    return t;
  });

  return (
    <PortalSidebarLayout
      accountName={user?.ho_ten || vendorProfile?.ten_doanh_nghiep || 'Nhà cung cấp'}
      accountSubtitle={
        vendorProfile
          ? `${vendorProfile.ten_doanh_nghiep} · Chiết khấu ${vendorProfile.ty_le_chiet_khau}%`
          : 'Kênh Nhà cung cấp'
      }
      items={sidebarItems}
      activeId={activeTab}
    >
      <div className="section-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="section-title">Kênh Quản lý Nhà cung cấp</h1>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {overdueBookings.length > 0 && (
        <div
          className="alert alert-error"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>
              <strong>Cảnh báo quá hạn trả phòng:</strong> Hiện có{' '}
              <strong>{overdueBookings.length}</strong> đơn đang lưu trú đã đến hoặc quá ngày trả
              phòng nhưng chưa bấm <strong>Hoàn thành (Trả phòng)</strong>.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => {
              setBookingExternalFilter('QUA_HAN');
              setActiveTab('bookings');
            }}
          >
            Xem đơn quá hạn ngay
          </button>
        </div>
      )}

      {pendingRefundBookings.length > 0 && (
        <div
          className="alert"
          style={{
            background: '#fffbeb',
            border: '1px solid #f59e0b',
            color: '#92400e',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, color: '#d97706' }} />
            <span>
              <strong>Đơn chờ hoàn tiền:</strong> Hiện có{' '}
              <strong>{pendingRefundBookings.length}</strong> đơn đã thu tiền bị{' '}
              <strong>Hủy / Từ chối</strong> đang chờ xác nhận hoàn tiền cho khách.
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ borderColor: '#d97706', color: '#92400e', background: '#fff' }}
            onClick={() => {
              setBookingExternalFilter('CAN_HOAN_TIEN');
              setActiveTab('bookings');
            }}
          >
            Xem đơn chờ hoàn tiền
          </button>
        </div>
      )}

      {loading ? (
        <div className="card">Đang tải dữ liệu nhà cung cấp...</div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <VendorOverviewTab
              vendorProfile={vendorProfile}
              overview={overview}
              revenue={revenue}
              onReload={loadCoreData}
            />
          )}

          {activeTab === 'bookings' && (
            <VendorBookingsTab
              hotels={hotels}
              bookings={bookings}
              selectedHotelId={selectedHotelId}
              externalStatusFilter={bookingExternalFilter}
              openBookingId={pendingBookingDetailId}
              onClearOpenBookingId={() => setPendingBookingDetailId(null)}
              onReloadCore={loadCoreData}
              onReloadHotel={loadHotelSubResources}
              onError={setError}
            />
          )}

          {activeTab === 'hotels' && (
            <VendorHotelsTab
              hotels={hotels}
              onOpenRooms={(hotelId) => {
                setSelectedHotelId(String(hotelId));
                setActiveTab('rooms');
              }}
              onReload={loadCoreData}
              onError={setError}
            />
          )}

          {activeTab === 'rooms' && (
            <VendorRoomsTab
              hotels={hotels}
              selectedHotelId={selectedHotelId}
              roomTypes={roomTypes}
              roomsByType={roomsByType}
              renderHotelSelector={renderHotelSelector}
              onOpenBookingDetail={(bookingId) => {
                setPendingBookingDetailId(bookingId);
                setActiveTab('bookings');
              }}
              onReloadCore={loadCoreData}
              onReloadHotel={loadHotelSubResources}
              onError={setError}
            />
          )}

          {activeTab === 'services' && (
            <VendorServicesTab
              selectedHotelId={selectedHotelId}
              services={services}
              renderHotelSelector={renderHotelSelector}
              onReloadHotel={loadHotelSubResources}
              onError={setError}
            />
          )}

          {activeTab === 'vouchers' && (
            <VendorVouchersTab
              hotels={hotels}
              vouchers={vouchers}
              selectedHotelId={selectedHotelId}
              onReload={loadCoreData}
              onError={setError}
            />
          )}

          {activeTab === 'policies' && (
            <VendorPolicyTab
              hotel={
                hotels.find((h) => String(h.id_khachsan) === String(selectedHotelId)) ||
                hotels[0] ||
                null
              }
              renderHotelSelector={renderHotelSelector}
              onUpdated={loadCoreData}
              onError={setError}
            />
          )}

          {activeTab === 'reviews' && (
            <VendorReviewsTab
              selectedHotelId={selectedHotelId}
              reviews={reviews}
              renderHotelSelector={renderHotelSelector}
              onReloadHotel={loadHotelSubResources}
              onError={setError}
            />
          )}

          {activeTab === 'contract' && (
            <VendorContractTab
              vendorProfile={vendorProfile}
              hotels={hotels}
              bookings={bookings}
              overview={overview}
              onReload={loadCoreData}
              onGoBookings={(statusFilter) => {
                setBookingExternalFilter(statusFilter || '');
                setActiveTab('bookings');
              }}
            />
          )}
        </>
      )}
    </PortalSidebarLayout>
  );
}

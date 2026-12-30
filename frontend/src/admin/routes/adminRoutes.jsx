import { Route } from 'react-router-dom';
import ProtectedRoute from '../../shared/components/ProtectedRoute';
import AdminDashboardPage from '../pages/AdminDashboardPage';
import AdminVendorsPage from '../pages/AdminVendorsPage';
import AdminVendorContractsPage from '../pages/AdminVendorContractsPage';

const adminOnly = (page) => <ProtectedRoute roles={['ADMIN']}>{page}</ProtectedRoute>;

export const adminRoutes = (
  <>
    {/* Các màn hình quản trị toàn sàn (Sidebar trái) */}
    <Route path="/admin" element={adminOnly(<AdminDashboardPage initialTab="overview" />)} />
    <Route path="/admin/vendors" element={adminOnly(<AdminVendorsPage />)} />
    <Route path="/admin/contracts" element={adminOnly(<AdminVendorContractsPage />)} />
    <Route path="/admin/bookings" element={adminOnly(<AdminDashboardPage initialTab="bookings" />)} />
    <Route path="/admin/payments" element={adminOnly(<AdminDashboardPage initialTab="payments" />)} />
    <Route path="/admin/vouchers" element={adminOnly(<AdminDashboardPage initialTab="vouchers" />)} />
    <Route path="/admin/events" element={adminOnly(<AdminDashboardPage initialTab="events" />)} />
    <Route path="/admin/customers" element={adminOnly(<AdminDashboardPage initialTab="customers" />)} />
    <Route path="/admin/reviews" element={adminOnly(<AdminDashboardPage initialTab="reviews" />)} />
    <Route path="/admin/categories" element={adminOnly(<AdminDashboardPage initialTab="categories" />)} />
  </>
);

import { Route } from 'react-router-dom';
import ProtectedRoute from '../../shared/components/ProtectedRoute';
import VendorDashboardPage from '../pages/VendorDashboardPage';
import VendorAddHotelPage from '../pages/VendorAddHotelPage';
import VendorEditHotelPage from '../pages/VendorEditHotelPage';
import VendorAddRoomTypePage from '../pages/VendorAddRoomTypePage';
import VendorEditRoomTypePage from '../pages/VendorEditRoomTypePage';

const vendorOnly = (page) => <ProtectedRoute roles={['VENDOR']}>{page}</ProtectedRoute>;

export const vendorRoutes = (
  <>
    {/* Các màn hình chính trong Kênh Nhà cung cấp (Sidebar trái) */}
    <Route path="/vendor" element={vendorOnly(<VendorDashboardPage initialTab="overview" />)} />
    <Route path="/vendor/bookings" element={vendorOnly(<VendorDashboardPage initialTab="bookings" />)} />
    <Route path="/vendor/hotels" element={vendorOnly(<VendorDashboardPage initialTab="hotels" />)} />
    <Route path="/vendor/rooms" element={vendorOnly(<VendorDashboardPage initialTab="rooms" />)} />
    <Route path="/vendor/services" element={vendorOnly(<VendorDashboardPage initialTab="services" />)} />
    <Route path="/vendor/vouchers" element={vendorOnly(<VendorDashboardPage initialTab="vouchers" />)} />
    <Route path="/vendor/policies" element={vendorOnly(<VendorDashboardPage initialTab="policies" />)} />
    <Route path="/vendor/reviews" element={vendorOnly(<VendorDashboardPage initialTab="reviews" />)} />
    <Route path="/vendor/contract" element={vendorOnly(<VendorDashboardPage initialTab="contract" />)} />

    {/* Các trang biểu mẫu riêng để Thêm / Sửa khách sạn và loại phòng */}
    <Route path="/vendor/hotels/new" element={vendorOnly(<VendorAddHotelPage />)} />
    <Route path="/vendor/hotels/:hotelId/edit" element={vendorOnly(<VendorEditHotelPage />)} />
    <Route path="/vendor/hotels/:hotelId/room-types/new" element={vendorOnly(<VendorAddRoomTypePage />)} />
    <Route path="/vendor/room-types/:roomTypeId/edit" element={vendorOnly(<VendorEditRoomTypePage />)} />
  </>
);

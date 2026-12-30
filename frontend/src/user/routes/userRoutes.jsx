import { Route } from 'react-router-dom';
import ProtectedRoute from '../../shared/components/ProtectedRoute';
import PartnerRegisterPage from '../pages/PartnerRegisterPage';
import CheckoutPage from '../pages/CheckoutPage';
import MyBookingsPage from '../pages/MyBookingsPage';
import BookingDetailPage from '../pages/BookingDetailPage';
import MyVouchersPage from '../pages/MyVouchersPage';
import VnpayReturnPage from '../pages/VnpayReturnPage';

const userOnly = (page) => <ProtectedRoute roles={['USER']}>{page}</ProtectedRoute>;

export const userRoutes = (
  <>
    {/* Đăng ký làm đối tác Nhà cung cấp (công khai) */}
    <Route path="/partner" element={<PartnerRegisterPage />} />

    {/* Các trang chức năng dành riêng cho Khách hàng (USER) */}
    <Route path="/checkout" element={userOnly(<CheckoutPage />)} />
    <Route path="/my-bookings" element={userOnly(<MyBookingsPage />)} />
    <Route path="/bookings/:id" element={userOnly(<BookingDetailPage />)} />
    <Route path="/my-vouchers" element={userOnly(<MyVouchersPage />)} />
    <Route path="/payment/vnpay-return" element={userOnly(<VnpayReturnPage />)} />
  </>
);

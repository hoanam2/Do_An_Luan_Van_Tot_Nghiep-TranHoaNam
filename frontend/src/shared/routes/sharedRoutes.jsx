import { Route } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import HomePage from '../pages/HomePage';
import HotelDetailPage from '../pages/HotelDetailPage';
import FlashSalePage from '../pages/FlashSalePage';
import PromotionsPage from '../pages/PromotionsPage';
import PromotionDetailPage from '../pages/PromotionDetailPage';
import DestinationsPage from '../pages/DestinationsPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import ProfilePage from '../pages/ProfilePage';

const anyLoggedIn = (page) => (
  <ProtectedRoute roles={['USER', 'VENDOR', 'ADMIN']}>{page}</ProtectedRoute>
);

export const sharedRoutes = (
  <>
    {/* Các trang khám phá công khai */}
    <Route path="/" element={<HomePage />} />
    <Route path="/hotels/:id" element={<HotelDetailPage />} />
    <Route path="/flash-sale" element={<FlashSalePage />} />
    <Route path="/promotions" element={<PromotionsPage />} />
    <Route path="/promotions/:id" element={<PromotionDetailPage />} />
    <Route path="/destinations" element={<DestinationsPage />} />

    {/* Xác thực tài khoản */}
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />

    {/* Hồ sơ & Đổi mật khẩu (dùng chung cho cả 3 vai trò) */}
    <Route path="/profile" element={anyLoggedIn(<ProfilePage />)} />
  </>
);

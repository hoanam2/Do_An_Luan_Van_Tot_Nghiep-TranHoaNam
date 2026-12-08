import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { ConfirmProvider } from './context/ConfirmContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AiChatWidget from './components/AiChatWidget';
import HomePage from './pages/HomePage';
import HotelDetailPage from './pages/HotelDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import PartnerRegisterPage from './pages/PartnerRegisterPage';
import FlashSalePage from './pages/FlashSalePage';
import PromotionsPage from './pages/PromotionsPage';
import DestinationsPage from './pages/DestinationsPage';
import MyBookingsPage from './pages/MyBookingsPage';
import CheckoutPage from './pages/CheckoutPage';
import MyVouchersPage from './pages/MyVouchersPage';
import VendorDashboardPage from './pages/VendorDashboardPage';
import VendorAddHotelPage from './pages/VendorAddHotelPage';
import VendorEditRoomTypePage from './pages/VendorEditRoomTypePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminVendorsPage from './pages/AdminVendorsPage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ children, roles = [] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container section">Đang kiểm tra phiên đăng nhập...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles.length > 0 && !roles.includes(user.vai_tro)) {
    if (user.vai_tro === 'ADMIN') return <Navigate to="/admin" replace />;
    if (user.vai_tro === 'VENDOR') return <Navigate to="/vendor" replace />;
    return <Navigate to="/" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <ConfirmProvider>
        <BrowserRouter>
        <div className="app-shell">
          <Navbar />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/hotels/:id" element={<HotelDetailPage />} />
              <Route path="/flash-sale" element={<FlashSalePage />} />
              <Route path="/promotions" element={<PromotionsPage />} />
              <Route path="/destinations" element={<DestinationsPage />} />
              <Route path="/partner" element={<PartnerRegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute roles={['USER']}>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute roles={['USER']}>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-vouchers"
                element={
                  <ProtectedRoute roles={['USER']}>
                    <MyVouchersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vendor"
                element={
                  <ProtectedRoute roles={['VENDOR']}>
                    <VendorDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vendor/hotels/new"
                element={
                  <ProtectedRoute roles={['VENDOR']}>
                    <VendorAddHotelPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/vendor/room-types/:roomTypeId/edit"
                element={
                  <ProtectedRoute roles={['VENDOR']}>
                    <VendorEditRoomTypePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/vendors"
                element={
                  <ProtectedRoute roles={['ADMIN']}>
                    <AdminVendorsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute roles={['USER', 'VENDOR', 'ADMIN']}>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          <AiChatWidget />
          <Toaster position="top-right" richColors closeButton />
        </div>
        </BrowserRouter>
        </ConfirmProvider>
      </LocationProvider>
    </AuthProvider>
  );
}

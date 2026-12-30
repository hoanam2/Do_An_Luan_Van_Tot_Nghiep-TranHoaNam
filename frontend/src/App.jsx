import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './shared/context/AuthContext';
import { LocationProvider } from './shared/context/LocationContext';
import { ConfirmProvider } from './shared/context/ConfirmContext';
import Navbar from './shared/components/Navbar';
import Footer from './shared/components/Footer';
import AiChatWidget from './shared/components/AiChatWidget';
import ErrorBoundary from './shared/components/ErrorBoundary';
import { sharedRoutes } from './shared/routes/sharedRoutes';
import { userRoutes } from './user/routes/userRoutes';
import { vendorRoutes } from './vendor/routes/vendorRoutes';
import { adminRoutes } from './admin/routes/adminRoutes';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LocationProvider>
          <ConfirmProvider>
            <BrowserRouter>
              <div className="app-shell">
                <Navbar />
                <main className="app-main">
                  <Routes>
                    {sharedRoutes}
                    {userRoutes}
                    {vendorRoutes}
                    {adminRoutes}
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
    </ErrorBoundary>
  );
}

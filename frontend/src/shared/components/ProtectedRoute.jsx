import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles = [] }) {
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

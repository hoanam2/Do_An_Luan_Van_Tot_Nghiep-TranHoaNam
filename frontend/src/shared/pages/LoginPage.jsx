import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import { validateEmailAddress } from '../validators/auth.validator.js';
import { loginAccount } from '../services/auth.service.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');

  const validateLoginForm = () => {
    const errs = {};
    const missing = [];
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      missing.push('Email');
      errs.email = 'Thiếu email';
    } else {
      const emailErr = validateEmailAddress(trimmedEmail, 'Email');
      if (emailErr) errs.email = emailErr;
    }

    if (!password) {
      missing.push('Mật khẩu');
      errs.password = 'Thiếu mật khẩu';
    }

    setFieldErrors(errs);

    if (Object.keys(errs).length > 0) {
      if (missing.length > 0) {
        setError(`Bạn đã nhập thiếu thông tin (${missing.join(', ')}). Vui lòng nhập đầy đủ và thử lại.`);
      } else {
        setError(`${Object.values(errs)[0]}. Vui lòng kiểm tra và nhập lại.`);
      }
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnverifiedEmail('');
    if (!validateLoginForm()) return;

    setLoading(true);
    try {
      const data = await loginAccount({ email, mat_khau: password });
      const { token, user } = data.data;
      saveSession(token, user);

      if (user.vai_tro === 'ADMIN') navigate('/admin');
      else if (user.vai_tro === 'VENDOR') navigate('/vendor');
      else navigate('/');
    } catch (err) {
      setError(getErrorMessage(err));
      if (err?.response?.data?.requireVerification) {
        setUnverifiedEmail(err.response.data.email || email.trim());
      }
    } finally {
      setLoading(false);
    }
  };

  const goVerifyOtp = () => {
    try {
      localStorage.setItem(
        'staywithus_pending_otp_user',
        JSON.stringify({
          email: unverifiedEmail,
          sdt: '',
          ho_ten: '',
          otpChannel: 'EMAIL',
          expiresAt: Date.now() + 10 * 60 * 1000,
        })
      );
    } catch {
      // ignore
    }
    navigate('/register');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6, textAlign: 'center' }}>Đăng nhập </h1>

        {error && (
          <div className="alert alert-error">
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
            {unverifiedEmail && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: 10 }}
                onClick={goVerifyOtp}
              >
                Nhập mã OTP xác thực ngay →
              </button>
            )}
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label>Email</label>
            <input
              type="email"
              className={`input ${fieldErrors.email ? 'input-error' : ''}`}
              value={email}
              onChange={(e) => {
                const nextVal = e.target.value;
                setEmail(nextVal);
                const msg = nextVal.trim() ? validateEmailAddress(nextVal, 'Email') : '';
                setFieldErrors((prev) => ({ ...prev, email: msg }));
              }}
            />
            {fieldErrors.email && <span className="field-err-msg">{fieldErrors.email}</span>}
          </div>

          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Mật khẩu</label>
              <Link
                to={`/forgot-password${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ''}`}
                style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--primary)' }}
              >
                Quên mật khẩu?
              </Link>
            </div>
            <PasswordInput
              className={`input ${fieldErrors.password ? 'input-error' : ''}`}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
              }}
            />
            {fieldErrors.password && <span className="field-err-msg">{fieldErrors.password}</span>}
          </div>

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p style={{ marginTop: 18, fontSize: 14, textAlign: 'center', color: 'var(--text-muted)' }}>
          Chưa có tài khoản?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Đăng ký nhận OTP
          </Link>
        </p>
      </div>
    </div>
  );
}

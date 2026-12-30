import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Mail, X } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import PasswordInput from '../components/PasswordInput';
import {
  OTP_REGEX,
  getPasswordChecks,
  validateEmailAddress,
  validatePasswordStrength,
} from '../utils/validation';

const PENDING_RESET_KEY = 'staywithus_pending_reset_pwd';

const loadPendingReset = () => {
  try {
    const raw = localStorage.getItem(PENDING_RESET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.email || !parsed?.expiresAt || parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(PENDING_RESET_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryEmail = String(searchParams.get('email') || '').trim();
  const savedPending = loadPendingReset();
  const restorePending =
    Boolean(savedPending) &&
    (!queryEmail || queryEmail.toLowerCase() === String(savedPending.email).toLowerCase());

  const [step, setStep] = useState(restorePending ? 2 : 1);
  const [email, setEmail] = useState(restorePending ? savedPending.email : queryEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(
    restorePending
      ? `Phiên khôi phục mật khẩu cho ${savedPending.email} vẫn đang được giữ. Hãy kiểm tra Email và nhập mã OTP 6 chữ số.`
      : ''
  );
  const [done, setDone] = useState(false);

  const passwordChecks = getPasswordChecks(newPassword);

  const persistPendingReset = (targetEmail) => {
    try {
      localStorage.setItem(
        PENDING_RESET_KEY,
        JSON.stringify({
          email: targetEmail,
          expiresAt: Date.now() + 10 * 60 * 1000,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const clearPendingReset = () => {
    localStorage.removeItem(PENDING_RESET_KEY);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const trimmedEmail = email.trim();
    const emailErr = validateEmailAddress(trimmedEmail, 'Email');
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      setError(`${emailErr}. Vui lòng kiểm tra và nhập lại.`);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/forgot-password', { email: trimmedEmail });
      const actualEmail = res.data?.data?.email || trimmedEmail;
      setEmail(actualEmail);
      persistPendingReset(actualEmail);
      setInfo(res.data?.message || `Mã OTP khôi phục mật khẩu đã được gửi tới email ${actualEmail}.`);
      setStep(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await apiClient.post('/auth/forgot-password', { email: email.trim() });
      persistPendingReset(email.trim());
      setInfo(res.data?.message || `Đã gửi lại mã OTP mới tới email ${email.trim()}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};

    if (!otp.trim()) {
      errs.otp = 'Vui lòng nhập mã OTP 6 chữ số';
    } else if (!OTP_REGEX.test(otp.trim())) {
      errs.otp = 'Mã OTP phải gồm đúng 6 chữ số';
    }

    if (!newPassword) {
      errs.newPassword = 'Thiếu mật khẩu mới';
    } else {
      const pwErr = validatePasswordStrength(newPassword);
      if (pwErr) errs.newPassword = pwErr;
    }

    if (!confirmPassword) {
      errs.confirmPassword = 'Vui lòng nhập lại mật khẩu mới để xác nhận';
    } else if (confirmPassword !== newPassword) {
      errs.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setError(
        Object.keys(errs).length === 1
          ? `${Object.values(errs)[0]}. Vui lòng kiểm tra và nhập lại.`
          : 'Thông tin đặt lại mật khẩu chưa hợp lệ. Vui lòng kiểm tra các ô báo đỏ.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/reset-password', {
        email: email.trim(),
        otp: otp.trim(),
        mat_khau_moi: newPassword,
        xac_nhan_mat_khau_moi: confirmPassword,
      });
      clearPendingReset();
      setDone(true);
      setInfo(res.data?.message || 'Đặt lại mật khẩu thành công. Đang chuyển về trang Đăng nhập...');
      setTimeout(() => {
        navigate('/login');
      }, 1800);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleBackToStep1 = () => {
    clearPendingReset();
    setStep(1);
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setFieldErrors({});
    setError('');
    setInfo('');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>
          {step === 1 ? 'Quên mật khẩu' : 'Xác nhận OTP & Đặt mật khẩu mới'}
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 18 }}>
          {step === 1
            ? 'Nhập Email tài khoản của bạn để nhận mã OTP 6 chữ số đặt lại mật khẩu.'
            : `Nhập mã OTP 6 chữ số đã gửi về email ${email} và thiết lập mật khẩu mới.`}
        </p>

        {error && (
          <div className="alert alert-error" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}
        {info && (
          <div className="alert alert-success" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            {done && <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />}
            <span>{info}</span>
          </div>
        )}

        {done ? (
          <div style={{ textAlign: 'center', paddingTop: 6 }}>
            <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
              Đăng nhập ngay
            </Link>
          </div>
        ) : step === 1 ? (
          <form noValidate onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label>Email tài khoản *</label>
              <input
                type="email"
                className={`input ${fieldErrors.email ? 'input-error' : ''}`}
                placeholder="ban@example.com"
                value={email}
                onChange={(e) => {
                  const val = e.target.value;
                  setEmail(val);
                  const msg = val.trim() ? validateEmailAddress(val, 'Email') : '';
                  setFieldErrors((prev) => ({ ...prev, email: msg }));
                }}
              />
              {fieldErrors.email && <span className="field-err-msg">{fieldErrors.email}</span>}
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading}>
              <Mail size={16} /> {loading ? 'Đang gửi mã OTP...' : 'Gửi mã OTP về Email'}
            </button>
          </form>
        ) : (
          <form noValidate onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 10,
                background: '#f0fdfa',
                border: '1px solid #99f6e4',
                color: '#0f766e',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              <Mail size={16} />
              <span>Email nhận OTP: {email}</span>
            </div>

            <div className="field">
              <label>Mã OTP 6 chữ số *</label>
              <input
                className={`input ${fieldErrors.otp ? 'input-error' : ''}`}
                maxLength={6}
                autoComplete="one-time-code"
                placeholder="123456"
                style={{ fontSize: 22, letterSpacing: 6, textAlign: 'center', fontWeight: 800 }}
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value);
                  if (fieldErrors.otp) setFieldErrors((prev) => ({ ...prev, otp: '' }));
                }}
              />
              {fieldErrors.otp && <span className="field-err-msg">{fieldErrors.otp}</span>}
            </div>

            <div className="field">
              <label>Mật khẩu mới *</label>
              <PasswordInput
                className={`input ${fieldErrors.newPassword ? 'input-error' : ''}`}
                autoComplete="new-password"
                placeholder="VD: StayNew@2026"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (fieldErrors.newPassword) setFieldErrors((prev) => ({ ...prev, newPassword: '' }));
                }}
              />
              {fieldErrors.newPassword && <span className="field-err-msg">{fieldErrors.newPassword}</span>}

              <div
                style={{
                  marginTop: 6,
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                  gap: '4px 10px',
                  fontSize: 12,
                }}
              >
                {passwordChecks.map((rule) => (
                  <div
                    key={rule.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      color: rule.passed ? '#0f766e' : '#64748b',
                      fontWeight: rule.passed ? 600 : 400,
                    }}
                  >
                    {rule.passed ? <Check size={13} /> : <X size={13} />}
                    <span>{rule.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Xác nhận mật khẩu mới *</label>
              <PasswordInput
                className={`input ${fieldErrors.confirmPassword ? 'input-error' : ''}`}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }
                }}
              />
              {fieldErrors.confirmPassword && (
                <span className="field-err-msg">{fieldErrors.confirmPassword}</span>
              )}
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Đang đặt lại mật khẩu...' : 'Xác nhận OTP & Đặt lại mật khẩu'}
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ borderColor: '#0f766e', color: '#0f766e', background: '#f0fdfa' }}
                disabled={resending}
                onClick={handleResendOtp}
              >
                <Mail size={14} />{' '}
                {resending ? 'Đang gửi lại qua Email...' : 'Gửi lại mã OTP qua Email'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ borderStyle: 'dashed', color: 'var(--text-muted)' }}
                onClick={handleBackToStep1}
              >
                <ArrowLeft size={14} /> Quay lại nhập Email khác
              </button>
            </div>
          </form>
        )}

        <p style={{ marginTop: 18, fontSize: 14, textAlign: 'center', color: 'var(--text-muted)' }}>
          Đã nhớ mật khẩu?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Quay lại Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}

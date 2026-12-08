import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Check, Mail, X } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import {
  OTP_REGEX,
  getPasswordChecks,
  validateEmailAddress,
  validateFullName,
  validatePasswordStrength,
} from '../utils/validation';

const PENDING_OTP_KEY = 'staywithus_pending_otp_user';

const loadPendingOtp = () => {
  try {
    const raw = localStorage.getItem(PENDING_OTP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.email || !parsed?.expiresAt || parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(PENDING_OTP_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export default function RegisterPage() {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const savedPending = loadPendingOtp();

  const [step, setStep] = useState(savedPending ? 2 : 1);
  const [form, setForm] = useState({
    ho_ten: savedPending?.ho_ten || '',
    email: savedPending?.email || '',
    mat_khau: '',
    xac_nhan_mat_khau: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(
    savedPending
      ? `Phiên xác thực OTP cho ${savedPending.email} vẫn đang được giữ. Hãy nhập mã OTP 6 số bạn vừa nhận qua Email.`
      : ''
  );

  const passwordChecks = getPasswordChecks(form.mat_khau);

  const persistPendingOtp = ({ email, ho_ten }) => {
    try {
      localStorage.setItem(
        PENDING_OTP_KEY,
        JSON.stringify({
          email,
          ho_ten,
          otpChannel: 'EMAIL',
          expiresAt: Date.now() + 10 * 60 * 1000,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const clearPendingOtp = () => {
    localStorage.removeItem(PENDING_OTP_KEY);
  };

  const validateForm = () => {
    const errs = {};
    const missing = [];

    const name = form.ho_ten.trim();
    const email = form.email.trim();
    const pass = form.mat_khau;
    const confirmPass = form.xac_nhan_mat_khau;

    if (!name) {
      missing.push('Họ và tên');
      errs.ho_ten = 'Thiếu họ và tên';
    } else {
      const nameErr = validateFullName(name, 'Họ và tên');
      if (nameErr) errs.ho_ten = nameErr;
    }

    if (!email) {
      missing.push('Email');
      errs.email = 'Thiếu email';
    } else {
      const emailErr = validateEmailAddress(email, 'Email');
      if (emailErr) errs.email = emailErr;
    }

    if (!pass) {
      missing.push('Mật khẩu');
      errs.mat_khau = 'Thiếu mật khẩu';
    } else {
      const pwErr = validatePasswordStrength(pass);
      if (pwErr) errs.mat_khau = pwErr;
    }

    if (!confirmPass) {
      missing.push('Xác nhận mật khẩu');
      errs.xac_nhan_mat_khau = 'Vui lòng nhập lại mật khẩu để xác nhận';
    } else if (confirmPass !== pass) {
      errs.xac_nhan_mat_khau = 'Mật khẩu xác nhận không khớp';
    }

    setFieldErrors(errs);

    if (Object.keys(errs).length > 0) {
      if (missing.length > 0) {
        setError(
          `Cảnh báo: Bạn đã nhập thiếu thông tin (${missing.join(', ')}). Vui lòng nhập đầy đủ và chính xác rồi thử lại.`
        );
      } else {
        setError(
          'Cảnh báo: Thông tin chưa hợp lệ. Vui lòng kiểm tra các ô báo đỏ và nhập lại.'
        );
      }
      return false;
    }

    return true;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!validateForm()) return;

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/register', {
        ho_ten: form.ho_ten.trim(),
        email: form.email.trim(),
        mat_khau: form.mat_khau,
        xac_nhan_mat_khau: form.xac_nhan_mat_khau,
        vai_tro: 'USER',
      });
      persistPendingOtp({
        email: form.email.trim(),
        ho_ten: form.ho_ten.trim(),
      });
      setInfo(res.data?.message || `Mã OTP đã được gửi tới email ${form.email.trim()}.`);
      setStep(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!OTP_REGEX.test(otp.trim())) {
      setError('Cảnh báo: Bạn đã nhập sai định dạng mã OTP (phải gồm đúng 6 chữ số). Vui lòng nhập lại.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/verify-otp', {
        email: form.email.trim(),
        otp: otp.trim(),
      });
      clearPendingOtp();
      const { token, user } = res.data.data;
      saveSession(token, user);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    setResending(true);
    try {
      const res = await apiClient.post('/auth/resend-otp', {
        email: form.email.trim(),
      });
      persistPendingOtp({
        email: form.email.trim(),
        ho_ten: form.ho_ten.trim(),
      });
      setInfo(res.data?.message || `Đã gửi mã OTP mới qua Email ${form.email.trim()}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const handleResetToStep1 = () => {
    clearPendingOtp();
    setStep(1);
    setOtp('');
    setError('');
    setInfo('');
  };

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'ho_ten') {
      const msg = String(value).trim() ? validateFullName(value, 'Họ và tên') : '';
      setFieldErrors((prev) => ({ ...prev, ho_ten: msg }));
      return;
    }
    if (key === 'email') {
      const msg = String(value).trim() ? validateEmailAddress(value, 'Email') : '';
      setFieldErrors((prev) => ({ ...prev, email: msg }));
      return;
    }
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 6 }}>
          {step === 1 ? 'Đăng ký tài khoản Khách hàng' : 'Xác thực mã OTP'}
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 18 }}>
          {step === 1
            ? 'Tạo tài khoản StayWithUs bằng Email để đặt phòng, quản lý lịch sử lưu trú và nhận ưu đãi.'
            : `Nhập mã OTP 6 chữ số đã gửi tới email ${form.email}.`}
        </p>

        {error && (
          <div className="alert alert-error" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}
        {info && <div className="alert alert-success">{info}</div>}

        {step === 1 ? (
          <form
            noValidate
            autoComplete="off"
            onSubmit={handleRegister}
            style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
          >
            <div className="field">
              <label>Họ và tên *</label>
              <input
                className={`input ${fieldErrors.ho_ten ? 'input-error' : ''}`}
                autoComplete="off"
                placeholder="Nguyễn Văn An"
                value={form.ho_ten}
                onChange={(e) => updateField('ho_ten', e.target.value)}
              />
              {fieldErrors.ho_ten && <span className="field-err-msg">{fieldErrors.ho_ten}</span>}
            </div>

            <div className="field">
              <label>Email *</label>
              <input
                type="email"
                className={`input ${fieldErrors.email ? 'input-error' : ''}`}
                autoComplete="off"
                placeholder="ban@example.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
              />
              {fieldErrors.email && <span className="field-err-msg">{fieldErrors.email}</span>}
            </div>

            <div className="field">
              <label>Mật khẩu *</label>
              <PasswordInput
                className={`input ${fieldErrors.mat_khau ? 'input-error' : ''}`}
                autoComplete="new-password"
                placeholder="VD: Stay@2026"
                value={form.mat_khau}
                onChange={(e) => updateField('mat_khau', e.target.value)}
              />
              {fieldErrors.mat_khau && <span className="field-err-msg">{fieldErrors.mat_khau}</span>}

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
              <label>Xác nhận mật khẩu *</label>
              <PasswordInput
                className={`input ${fieldErrors.xac_nhan_mat_khau ? 'input-error' : ''}`}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu"
                value={form.xac_nhan_mat_khau}
                onChange={(e) => updateField('xac_nhan_mat_khau', e.target.value)}
              />
              {fieldErrors.xac_nhan_mat_khau && (
                <span className="field-err-msg">{fieldErrors.xac_nhan_mat_khau}</span>
              )}
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 4 }}>
              {loading ? 'Đang gửi OTP qua Email...' : 'Đăng ký & Nhận OTP'}
            </button>
          </form>
        ) : (
          <form noValidate onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
              <span>Email nhận OTP: {form.email}</span>
            </div>

            <div className="field">
              <label>Mã OTP 6 chữ số</label>
              <input
                className="input"
                maxLength={6}
                autoComplete="one-time-code"
                style={{ fontSize: 22, letterSpacing: 6, textAlign: 'center', fontWeight: 800 }}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Đang xác thực...' : 'Xác thực & Đăng nhập'}
            </button>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ borderColor: '#0f766e', color: '#0f766e', background: '#f0fdfa' }}
                disabled={resending}
                onClick={handleResend}
              >
                <Mail size={14} />{' '}
                {resending ? 'Đang gửi lại qua Email...' : 'Gửi lại mã OTP qua Email'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ borderStyle: 'dashed', color: 'var(--text-muted)' }}
                onClick={handleResetToStep1}
              >
                <ArrowLeft size={14} /> Quay lại sửa thông tin / Đăng ký tài khoản khác
              </button>
            </div>
          </form>
        )}

        <p style={{ marginTop: 18, fontSize: 14, textAlign: 'center', color: 'var(--text-muted)' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { useAuth } from '../../shared/context/AuthContext';
import PasswordInput from '../../shared/components/PasswordInput';
import {
  OTP_REGEX,
  TAX_CODE_REGEX,
  getPasswordChecks,
  validateEmailAddress,
  validateFullName,
  validatePasswordStrength,
} from '../../shared/utils/validation';

const PENDING_PARTNER_OTP_KEY = 'staywithus_pending_otp_partner';

const loadPendingPartnerOtp = () => {
  try {
    const raw = localStorage.getItem(PENDING_PARTNER_OTP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.email || !parsed?.expiresAt || parsed.expiresAt <= Date.now()) {
      localStorage.removeItem(PENDING_PARTNER_OTP_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export default function PartnerRegisterPage() {
  const navigate = useNavigate();
  const { user, saveSession, refreshProfile } = useAuth();
  const savedPending = loadPendingPartnerOtp();

  // Nếu đang đăng nhập bằng USER -> cho phép nâng cấp thành Vendor qua POST /api/vendors/register
  const isLoggedInUser = user && user.vai_tro === 'USER';

  const [step, setStep] = useState(!isLoggedInUser && savedPending ? 2 : 1);
  const [form, setForm] = useState({
    ho_ten: user?.ho_ten || savedPending?.ho_ten || '',
    email: user?.email || savedPending?.email || '',
    mat_khau: '',
    xac_nhan_mat_khau: '',
    ten_doanh_nghiep: '',
    ma_so_thue: '',
    so_tai_khoan: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(
    !isLoggedInUser && savedPending
      ? `Phiên xác thực OTP cho ${savedPending.email} vẫn đang được giữ. Hãy nhập mã OTP 6 số bạn nhận được qua Email.`
      : ''
  );

  const passwordChecks = getPasswordChecks(form.mat_khau);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'ho_ten') {
      const msg = String(value).trim() ? validateFullName(value, 'Họ tên người đại diện') : '';
      setFieldErrors((prev) => ({ ...prev, ho_ten: msg }));
      return;
    }
    if (key === 'email') {
      const msg = String(value).trim() ? validateEmailAddress(value, 'Email quản trị đối tác') : '';
      setFieldErrors((prev) => ({ ...prev, email: msg }));
      return;
    }
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const validatePartnerForm = () => {
    const errs = {};
    const missing = [];

    if (!isLoggedInUser) {
      const name = form.ho_ten.trim();
      const email = form.email.trim();

      if (!name) {
        missing.push('Họ tên người đại diện');
        errs.ho_ten = 'Thiếu họ tên người đại diện';
      } else {
        const nameErr = validateFullName(name, 'Họ tên người đại diện');
        if (nameErr) errs.ho_ten = nameErr;
      }

      if (!email) {
        missing.push('Email quản trị đối tác');
        errs.email = 'Thiếu email quản trị đối tác';
      } else {
        const emailErr = validateEmailAddress(email, 'Email quản trị đối tác');
        if (emailErr) errs.email = emailErr;
      }

      if (!form.mat_khau) {
        missing.push('Mật khẩu');
        errs.mat_khau = 'Thiếu mật khẩu';
      } else {
        const pwErr = validatePasswordStrength(form.mat_khau);
        if (pwErr) errs.mat_khau = pwErr;
      }

      if (!form.xac_nhan_mat_khau) {
        missing.push('Xác nhận mật khẩu');
        errs.xac_nhan_mat_khau = 'Vui lòng nhập lại mật khẩu để xác nhận';
      } else if (form.xac_nhan_mat_khau !== form.mat_khau) {
        errs.xac_nhan_mat_khau = 'Mật khẩu xác nhận không khớp';
      }
    }

    const biz = form.ten_doanh_nghiep.trim();
    const tax = form.ma_so_thue.trim();
    const bank = form.so_tai_khoan.trim();

    if (!biz) {
      missing.push('Tên doanh nghiệp');
      errs.ten_doanh_nghiep = 'Thiếu tên doanh nghiệp';
    } else if (biz.length < 2 || biz.length > 150) {
      errs.ten_doanh_nghiep = 'Tên doanh nghiệp phải từ 2 đến 150 ký tự';
    }

    if (!tax) {
      missing.push('Mã số thuế');
      errs.ma_so_thue = 'Thiếu mã số thuế';
    } else if (!TAX_CODE_REGEX.test(tax)) {
      errs.ma_so_thue = 'Mã số thuế không hợp lệ (gồm 10 chữ số, hoặc 10 chữ số kèm "-XXX")';
    }

    if (!bank) {
      missing.push('Số tài khoản ngân hàng');
      errs.so_tai_khoan = 'Thiếu số tài khoản ngân hàng';
    } else if (bank.length < 6 || bank.length > 100) {
      errs.so_tai_khoan = 'Số tài khoản ngân hàng phải từ 6 đến 100 ký tự';
    }

    setFieldErrors(errs);

    if (Object.keys(errs).length > 0) {
      if (missing.length > 0) {
        setError(
          `Bạn đã nhập thiếu thông tin (${missing.join(', ')}). Vui lòng nhập đầy đủ và thử lại.`
        );
      } else if (Object.keys(errs).length === 1) {
        setError(`${Object.values(errs)[0]}. Vui lòng kiểm tra và nhập lại.`);
      } else {
        setError('Thông tin chưa hợp lệ. Vui lòng kiểm tra các ô báo đỏ và nhập lại.');
      }
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!validatePartnerForm()) return;

    setLoading(true);
    try {
      if (isLoggedInUser) {
        const res = await apiClient.post('/vendors/register', {
          ten_doanh_nghiep: form.ten_doanh_nghiep.trim(),
          ma_so_thue: form.ma_so_thue.trim(),
          so_tai_khoan: form.so_tai_khoan.trim(),
        });
        await refreshProfile();
        setInfo(
          res.data?.message ||
            'Đã gửi hồ sơ hợp tác nhà cung cấp. Quản trị viên sẽ phê duyệt trong thời gian sớm nhất!'
        );
      } else {
        const res = await apiClient.post('/auth/register', {
          ho_ten: form.ho_ten.trim(),
          email: form.email.trim(),
          mat_khau: form.mat_khau,
          xac_nhan_mat_khau: form.xac_nhan_mat_khau,
          ten_doanh_nghiep: form.ten_doanh_nghiep.trim(),
          ma_so_thue: form.ma_so_thue.trim(),
          so_tai_khoan: form.so_tai_khoan.trim(),
          vai_tro: 'VENDOR',
        });
        try {
          localStorage.setItem(
            PENDING_PARTNER_OTP_KEY,
            JSON.stringify({
              email: form.email.trim(),
              ho_ten: form.ho_ten.trim(),
              expiresAt: Date.now() + 10 * 60 * 1000,
            })
          );
        } catch {
          // ignore
        }
        setInfo(res.data?.message || 'Mã OTP xác thực đã được gửi tới email của bạn.');
        setStep(2);
      }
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
      setFieldErrors({ otp: 'Mã OTP phải gồm đúng 6 chữ số' });
      setError('Mã OTP không đúng định dạng (phải gồm đúng 6 chữ số). Vui lòng nhập lại.');
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/verify-otp', {
        email: form.email.trim(),
        otp: otp.trim(),
      });
      localStorage.removeItem(PENDING_PARTNER_OTP_KEY);
      const { token, user: loggedUser } = res.data.data;
      saveSession(token, loggedUser);
      navigate('/vendor');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      const res = await apiClient.post('/auth/resend-otp', { email: form.email });
      setInfo(res.data?.message || 'Đã gửi lại mã OTP.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div>
      <section className="page-hero">
        <div className="container">
          <span className="hero-eyebrow">
            <Building2 size={14} /> Chương trình Đối tác Khách sạn · StayWithUs
          </span>
          <h1 className="page-hero-title">Hợp tác cùng StayWithUs — Tăng trưởng công suất phòng</h1>
          <p className="page-hero-sub">
            Kết nối khách sạn của bạn tới hàng ngàn khách du lịch thông qua nền tảng tìm kiếm AI
            thông minh, đối soát minh bạch và bảng điều khiển quản trị chuyên nghiệp.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container partner-grid">
          {/* Cột trái: Quyền lợi đối tác */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 14 }}>
                Vì sao chủ khách sạn chọn StayWithUs?
              </h2>
              <div className="partner-benefits">
                <div className="partner-benefit-item">
                  <span className="benefit-icon">
                    <Sparkles size={20} />
                  </span>
                  <div>
                    <div className="benefit-title">Gợi ý khách hàng chuẩn gu bằng Gemini AI</div>
                    <div className="benefit-desc">
                      Thuật toán Vector Embeddings tự động đưa khách sạn của bạn đến đúng khách có
                      nhu cầu & ngân sách phù hợp.
                    </div>
                  </div>
                </div>

                <div className="partner-benefit-item">
                  <span className="benefit-icon">
                    <TrendingUp size={20} />
                  </span>
                  <div>
                    <div className="benefit-title">Chiết khấu cạnh tranh — minh bạch từng đơn</div>
                    <div className="benefit-desc">
                      Mức chiết khấu mặc định chỉ từ 10%, tự động tính rõ doanh thu thực nhận trên
                      từng đơn đặt phòng.
                    </div>
                  </div>
                </div>

                <div className="partner-benefit-item">
                  <span className="benefit-icon">
                    <BarChart3 size={20} />
                  </span>
                  <div>
                    <div className="benefit-title">Quản lý phòng, lịch đặt & doanh thu 24/7</div>
                    <div className="benefit-desc">
                      Cập nhật giá phòng, trạng thái trống/đang dùng, xác nhận check-in/check-out và
                      xem biểu đồ doanh thu 12 tháng.
                    </div>
                  </div>
                </div>

                <div className="partner-benefit-item">
                  <span className="benefit-icon">
                    <ShieldCheck size={20} />
                  </span>
                  <div>
                    <div className="benefit-title">Chống đặt trùng & hỗ trợ xuất hóa đơn VAT</div>
                    <div className="benefit-desc">
                      Giao dịch đặt phòng an toàn tuyệt đối, hỗ trợ thanh toán VNPay / MoMo / VietQR
                      và xuất hóa đơn điện tử.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card" style={{ background: '#f0fdfa', borderColor: '#99f6e4' }}>
              <div style={{ fontWeight: 700, color: '#0f766e', marginBottom: 6 }}>
                Cần tư vấn hợp tác trực tiếp?
              </div>
              <p style={{ fontSize: 13.5, color: '#334155' }}>
                Liên hệ đội ngũ Đối tác StayWithUs qua email{' '}
                <strong>hoanamtran68@gmail.com</strong> hoặc hotline <strong>1900 6868</strong>.
              </p>
            </div>
          </div>

          {/* Cột phải: Form đăng ký Nhà cung cấp riêng biệt */}
          <div className="card" style={{ padding: 28 }}>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>
              {step === 2
                ? 'Xác thực OTP Đối tác'
                : isLoggedInUser
                ? 'Nâng cấp lên tài khoản Nhà cung cấp'
                : 'Đăng ký trở thành Nhà cung cấp'}
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 18 }}>
              {step === 2
                ? `Nhập mã OTP 6 số đã gửi về ${form.email} để kích hoạt tài khoản đối tác.`
                : 'Điền thông tin doanh nghiệp / khách sạn. Hồ sơ sẽ được quản trị viên duyệt nhanh chóng.'}
            </p>

            {error && (
              <div className="alert alert-error" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{error}</span>
              </div>
            )}
            {info && <div className="alert alert-success">{info}</div>}

            {user && (user.vai_tro === 'VENDOR' || user.vai_tro === 'ADMIN') ? (
              <div style={{ textAlign: 'center', padding: '18px 0' }}>
                <CheckCircle2 size={44} color="#0f766e" style={{ marginBottom: 10 }} />
                <p style={{ marginBottom: 14 }}>
                  Tài khoản <strong>{user.email}</strong> đã có quyền truy cập Kênh Nhà cung cấp.
                </p>
                <Link to="/vendor" className="btn btn-primary">
                  Vào Kênh Nhà cung cấp ngay
                </Link>
              </div>
            ) : step === 1 ? (
              <form noValidate onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {!isLoggedInUser && (
                  <>
                    <div className="field">
                      <label>Họ tên người đại diện *</label>
                      <input
                        className={`input ${fieldErrors.ho_ten ? 'input-error' : ''}`}
                        placeholder="Nguyễn Văn A"
                        value={form.ho_ten}
                        onChange={(e) => updateField('ho_ten', e.target.value)}
                      />
                      {fieldErrors.ho_ten && <span className="field-err-msg">{fieldErrors.ho_ten}</span>}
                    </div>
                    <div className="field">
                      <label>Email quản trị đối tác *</label>
                      <input
                        type="email"
                        className={`input ${fieldErrors.email ? 'input-error' : ''}`}
                        placeholder="partner@hotel.vn"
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
                        placeholder="VD: Partner@2026"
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
                          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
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
                  </>
                )}

                <div className="field">
                  <label>Tên doanh nghiệp / Chuỗi khách sạn *</label>
                  <input
                    className={`input ${fieldErrors.ten_doanh_nghiep ? 'input-error' : ''}`}
                    placeholder="Công ty TNHH Khách sạn Biển Xanh"
                    value={form.ten_doanh_nghiep}
                    onChange={(e) => updateField('ten_doanh_nghiep', e.target.value)}
                  />
                  {fieldErrors.ten_doanh_nghiep && (
                    <span className="field-err-msg">{fieldErrors.ten_doanh_nghiep}</span>
                  )}
                </div>
                <div className="field">
                  <label>Mã số thuế doanh nghiệp *</label>
                  <input
                    className={`input ${fieldErrors.ma_so_thue ? 'input-error' : ''}`}
                    placeholder="031xxxxxxx"
                    value={form.ma_so_thue}
                    onChange={(e) => updateField('ma_so_thue', e.target.value)}
                  />
                  {fieldErrors.ma_so_thue && <span className="field-err-msg">{fieldErrors.ma_so_thue}</span>}
                </div>
                <div className="field">
                  <label>Số tài khoản ngân hàng nhận đối soát *</label>
                  <input
                    className={`input ${fieldErrors.so_tai_khoan ? 'input-error' : ''}`}
                    placeholder="VCB - 0071000xxxxxx"
                    value={form.so_tai_khoan}
                    onChange={(e) => updateField('so_tai_khoan', e.target.value)}
                  />
                  {fieldErrors.so_tai_khoan && (
                    <span className="field-err-msg">{fieldErrors.so_tai_khoan}</span>
                  )}
                </div>

                <button className="btn btn-primary" type="submit" disabled={loading} style={{ marginTop: 6 }}>
                  {loading
                    ? 'Đang gửi hồ sơ...'
                    : isLoggedInUser
                    ? 'Gửi hồ sơ đăng ký Nhà cung cấp'
                    : 'Đăng ký Đối tác & Nhận OTP'}
                </button>
              </form>
            ) : (
              <form noValidate onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="field">
                  <label>Mã OTP 6 chữ số</label>
                  <input
                    className={`input ${fieldErrors.otp ? 'input-error' : ''}`}
                    maxLength={6}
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
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  {loading ? 'Đang xác thực...' : 'Xác thực & Hoàn tất đăng ký Đối tác'}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleResend}>
                  Gửi lại mã OTP
                </button>
              </form>
            )}

            <p style={{ marginTop: 18, fontSize: 13.5, textAlign: 'center', color: 'var(--text-muted)' }}>
              Bạn chỉ muốn đặt phòng?{' '}
              <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                Đăng ký tài khoản Khách hàng
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronRight,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import AccountSidebar from '../components/AccountSidebar';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import {
  getFavoriteHotels,
  getInvoicePrefs,
  getProfileExtras,
  removeFavoriteHotel,
  saveInvoicePrefs,
  saveProfileExtras,
} from '../utils/favorites';
import { getHotelCover } from '../utils/format';
import {
  TAX_CODE_REGEX,
  getPasswordChecks,
  validateFullName,
  validatePasswordStrength,
} from '../utils/validation';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isVendor = user?.vai_tro === 'VENDOR';
  const userId = user?.id_nguoidung;

  const rawTab = searchParams.get('tab') || 'info';
  const [activeTab, setActiveTab] = useState(rawTab);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Tab 1: Hồ sơ của tôi (Hình 1)
  const [editingProfile, setEditingProfile] = useState(false);
  const [hoTen, setHoTen] = useState(user?.ho_ten || '');
  const [extras, setExtras] = useState(() => getProfileExtras(userId));
  const [savingInfo, setSavingInfo] = useState(false);

  // Tab 2: Cài đặt tài khoản / Đổi mật khẩu (Hình 2)
  const [showPwForm, setShowPwForm] = useState(false);
  const [pwForm, setPwForm] = useState({
    mat_khau_cu: '',
    mat_khau_moi: '',
    xac_nhan_mat_khau_moi: '',
  });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);
  const passwordChecks = getPasswordChecks(pwForm.mat_khau_moi);

  // Tab 3: Thông tin xuất hóa đơn (Hình 3)
  const [invoicePrefs, setInvoicePrefs] = useState(() => ({
    ...getInvoicePrefs(userId),
    email_nhan_hd: getInvoicePrefs(userId).email_nhan_hd || user?.email || '',
    ho_ten_nguoi_mua: getInvoicePrefs(userId).ho_ten_nguoi_mua || user?.ho_ten || '',
  }));

  // Tab 4: Khách sạn yêu thích (Hình 4)
  const [favorites, setFavorites] = useState(() => getFavoriteHotels(userId));

  // Tab Vendor (cho NCC)
  const [vendorForm, setVendorForm] = useState({
    ten_doanh_nghiep: user?.ho_so_ncc?.ten_doanh_nghiep || '',
    ma_so_thue: user?.ho_so_ncc?.ma_so_thue || '',
    so_tai_khoan: user?.ho_so_ncc?.so_tai_khoan || '',
  });
  const [savingVendor, setSavingVendor] = useState(false);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') || 'info');
    setError('');
    setSuccess('');
  }, [searchParams]);

  useEffect(() => {
    if (user?.ho_ten) setHoTen(user.ho_ten);
    setExtras(getProfileExtras(userId));
    setFavorites(getFavoriteHotels(userId));
  }, [user?.ho_ten, userId]);

  const notify = (msg) => {
    setError('');
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 4000);
  };

  // Lưu Hồ sơ của tôi
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    const check = validateFullName(hoTen, 'Họ và tên');
    if (check) {
      setError(check);
      return;
    }
    setSavingInfo(true);
    try {
      await apiClient.put('/auth/profile', { ho_ten: hoTen.trim() });
      saveProfileExtras(userId, extras);
      await refreshProfile();
      setEditingProfile(false);
      notify('Đã cập nhật hồ sơ cá nhân thành công!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingInfo(false);
    }
  };

  // Lưu Đổi mật khẩu
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};
    if (!pwForm.mat_khau_cu) errs.mat_khau_cu = 'Vui lòng nhập mật khẩu hiện tại';
    const pwErr = validatePasswordStrength(pwForm.mat_khau_moi);
    if (pwErr) errs.mat_khau_moi = pwErr;
    if (pwForm.mat_khau_moi !== pwForm.xac_nhan_mat_khau_moi) {
      errs.xac_nhan_mat_khau_moi = 'Mật khẩu xác nhận không khớp';
    }
    setPwErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPw(true);
    try {
      const res = await apiClient.put('/auth/change-password', pwForm);
      setPwForm({ mat_khau_cu: '', mat_khau_moi: '', xac_nhan_mat_khau_moi: '' });
      setShowPwForm(false);
      notify(res.data?.message || 'Đổi mật khẩu thành công!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  // Lưu Thông tin xuất hóa đơn VAT
  const handleSaveInvoice = (e) => {
    e.preventDefault();
    if (!invoicePrefs.ma_so.trim() || !invoicePrefs.ho_ten_nguoi_mua.trim() || !invoicePrefs.dia_chi.trim() || !invoicePrefs.email_nhan_hd.trim()) {
      setError('Vui lòng điền đầy đủ các trường có dấu (*) bắt buộc.');
      return;
    }
    saveInvoicePrefs(userId, invoicePrefs);
    notify('Đã lưu thông tin xuất hóa đơn VAT mặc định!');
  };

  // Lưu Hồ sơ NCC
  const handleSaveVendor = async (e) => {
    e.preventDefault();
    if (!TAX_CODE_REGEX.test(vendorForm.ma_so_thue.trim())) {
      setError('Mã số thuế không hợp lệ (10 chữ số hoặc 10 chữ số-XXX).');
      return;
    }
    setSavingVendor(true);
    try {
      await apiClient.put('/vendors/me', vendorForm);
      await refreshProfile();
      notify('Đã cập nhật hồ sơ Nhà cung cấp thành công!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingVendor(false);
    }
  };

  const handleUnlike = (hotelId) => {
    setFavorites(removeFavoriteHotel(userId, hotelId));
    notify('Đã bỏ khách sạn khỏi danh sách yêu thích.');
  };

  return (
    <div className="container section">
      <div className="mb-layout">
        <AccountSidebar onComingSoon={notify} />

        <div className="mb-content">
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          {/* TAB 1: HỒ SƠ CỦA TÔI (HÌNH 1) */}
          {(activeTab === 'info' || !['password', 'invoice', 'favorites', 'vendor'].includes(activeTab)) && (
            <section className="acc-panel">
              <div className="acc-panel-head">
                <h1 className="mb-page-title" style={{ marginBottom: 0 }}>
                  Hồ sơ của tôi
                </h1>
                {!editingProfile && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setEditingProfile(true)}
                  >
                    Chỉnh sửa
                  </button>
                )}
              </div>

              {!editingProfile ? (
                <div className="acc-kv-table">
                  <div className="acc-kv-row">
                    <span className="acc-kv-lbl">Số điện thoại</span>
                    <strong className="acc-kv-val">{user?.sdt || extras.sdt || 'Chưa cập nhật'}</strong>
                  </div>
                  <div className="acc-kv-row">
                    <span className="acc-kv-lbl">Họ và tên</span>
                    <strong className="acc-kv-val">{user?.ho_ten || '—'}</strong>
                  </div>
                  <div className="acc-kv-row">
                    <span className="acc-kv-lbl">Email</span>
                    <span className="acc-kv-val">{user?.email || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="acc-kv-row">
                    <span className="acc-kv-lbl">Ngày sinh</span>
                    <span className="acc-kv-val acc-muted">{extras.ngay_sinh || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="acc-kv-row">
                    <span className="acc-kv-lbl">Giới tính</span>
                    <span className="acc-kv-val acc-muted">{extras.gioi_tinh || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="acc-kv-row">
                    <span className="acc-kv-lbl">Địa chỉ</span>
                    <span className="acc-kv-val acc-muted">{extras.dia_chi || 'Chưa cập nhật'}</span>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="acc-form">
                  <div className="field">
                    <label>Họ và tên *</label>
                    <input
                      className="input"
                      required
                      value={hoTen}
                      onChange={(e) => setHoTen(e.target.value)}
                    />
                  </div>
                  <div className="acc-grid-2">
                    <div className="field">
                      <label>Số điện thoại</label>
                      <input
                        className="input"
                        placeholder="0901234567"
                        value={extras.sdt}
                        onChange={(e) => setExtras({ ...extras, sdt: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Ngày sinh</label>
                      <input
                        type="date"
                        className="input"
                        value={extras.ngay_sinh}
                        onChange={(e) => setExtras({ ...extras, ngay_sinh: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="acc-grid-2">
                    <div className="field">
                      <label>Giới tính</label>
                      <select
                        className="select"
                        value={extras.gioi_tinh}
                        onChange={(e) => setExtras({ ...extras, gioi_tinh: e.target.value })}
                      >
                        <option value="">Chọn giới tính</option>
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Địa chỉ</label>
                      <input
                        className="input"
                        placeholder="Quận 1, TP. Hồ Chí Minh"
                        value={extras.dia_chi}
                        onChange={(e) => setExtras({ ...extras, dia_chi: e.target.value })}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setEditingProfile(false)}
                    >
                      Hủy
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={savingInfo}>
                      {savingInfo ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </div>
                </form>
              )}

              {isVendor && (
                <div style={{ marginTop: 22 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSearchParams({ tab: 'vendor' })}
                  >
                    <Building2 size={14} /> Chỉnh sửa Hồ sơ Nhà cung cấp
                  </button>
                </div>
              )}
            </section>
          )}

          {/* TAB 2: CÀI ĐẶT TÀI KHOẢN (HÌNH 2) */}
          {activeTab === 'password' && (
            <section className="acc-panel">
              <h1 className="mb-page-title">Cài đặt tài khoản</h1>

              <button
                type="button"
                className="acc-setting-row"
                onClick={() => setShowPwForm((v) => !v)}
              >
                <div>
                  <div className="acc-setting-title">Đổi mật khẩu</div>
                  <div className="acc-setting-sub">
                    Thay đổi mật khẩu định kỳ để tăng cường bảo mật cho tài khoản của bạn
                  </div>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <span className="acc-update-badge">
                    <AlertTriangle size={13} /> Cập nhật bảo mật
                  </span>
                  <ChevronRight size={17} color="#64748b" />
                </div>
              </button>

              {showPwForm && (
                <form onSubmit={handleChangePassword} className="acc-form" style={{ marginTop: 14, paddingBottom: 16 }}>
                  <div className="field">
                    <label>Mật khẩu hiện tại *</label>
                    <PasswordInput
                      value={pwForm.mat_khau_cu}
                      onChange={(e) => setPwForm({ ...pwForm, mat_khau_cu: e.target.value })}
                      error={pwErrors.mat_khau_cu}
                    />
                  </div>
                  <div className="field">
                    <label>Mật khẩu mới *</label>
                    <PasswordInput
                      value={pwForm.mat_khau_moi}
                      onChange={(e) => setPwForm({ ...pwForm, mat_khau_moi: e.target.value })}
                      error={pwErrors.mat_khau_moi}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6, fontSize: 12 }}>
                      {passwordChecks.map((c) => (
                        <span
                          key={c.key}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            color: c.passed ? '#16a34a' : '#64748b',
                          }}
                        >
                          {c.passed ? <Check size={12} /> : <X size={12} />} {c.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="field">
                    <label>Xác nhận mật khẩu mới *</label>
                    <PasswordInput
                      value={pwForm.xac_nhan_mat_khau_moi}
                      onChange={(e) =>
                        setPwForm({ ...pwForm, xac_nhan_mat_khau_moi: e.target.value })
                      }
                      error={pwErrors.xac_nhan_mat_khau_moi}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setShowPwForm(false)}
                    >
                      Đóng
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={savingPw}>
                      {savingPw ? 'Đang cập nhật...' : 'Lưu mật khẩu mới'}
                    </button>
                  </div>
                </form>
              )}

              <div className="acc-divider" />

              <h2 className="acc-section-sub">Tài khoản liên kết</h2>
              <div className="acc-linked-list">
                {['Facebook', 'Google', 'Apple'].map((provider) => (
                  <div className="acc-linked-row" key={provider}>
                    <span className="acc-linked-name">{provider}</span>
                    <button
                      type="button"
                      className="acc-link-action"
                      onClick={() => notify(`Liên kết tài khoản ${provider} sẽ sớm được mở.`)}
                    >
                      Liên kết
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB 3: THÔNG TIN XUẤT HÓA ĐƠN (HÌNH 3) */}
          {activeTab === 'invoice' && (
            <section className="acc-panel">
              <form onSubmit={handleSaveInvoice}>
                <div className="acc-panel-head">
                  <h1 className="mb-page-title" style={{ marginBottom: 0 }}>
                    Thông tin xuất hóa đơn VAT
                  </h1>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ minWidth: 96 }}>
                    Lưu
                  </button>
                </div>

                <div className="acc-invoice-note">
                  <AlertTriangle size={16} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    Lưu ý: Thông tin này sẽ được lưu mặc định cho các yêu cầu xuất hóa đơn điện tử
                    VAT của bạn trên StayWithUs.
                  </span>
                </div>

                <div className="acc-radio-row">
                  <label className="acc-radio-opt">
                    <input
                      type="radio"
                      name="invoiceType"
                      checked={invoicePrefs.loai_khach === 'CA_NHAN'}
                      onChange={() => setInvoicePrefs({ ...invoicePrefs, loai_khach: 'CA_NHAN' })}
                    />
                    <span>Cá nhân</span>
                  </label>
                  <label className="acc-radio-opt">
                    <input
                      type="radio"
                      name="invoiceType"
                      checked={invoicePrefs.loai_khach === 'DOANH_NGHIEP'}
                      onChange={() =>
                        setInvoicePrefs({ ...invoicePrefs, loai_khach: 'DOANH_NGHIEP' })
                      }
                    />
                    <span>Doanh nghiệp</span>
                  </label>
                </div>

                <div className="acc-form">
                  <div className="field">
                    <label>
                      {invoicePrefs.loai_khach === 'DOANH_NGHIEP'
                        ? 'Mã số thuế doanh nghiệp *'
                        : 'Số CCCD / CMND người mua *'}
                    </label>
                    <input
                      className="input"
                      placeholder={
                        invoicePrefs.loai_khach === 'DOANH_NGHIEP'
                          ? 'Nhập mã số thuế (VD: 0316888999)'
                          : 'Nhập số CCCD / CMND'
                      }
                      value={invoicePrefs.ma_so}
                      onChange={(e) => setInvoicePrefs({ ...invoicePrefs, ma_so: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>
                      {invoicePrefs.loai_khach === 'DOANH_NGHIEP'
                        ? 'Tên công ty / Đơn vị *'
                        : 'Họ tên người mua *'}
                    </label>
                    <input
                      className="input"
                      placeholder="Nhập họ tên hoặc tên đơn vị"
                      value={invoicePrefs.ho_ten_nguoi_mua}
                      onChange={(e) =>
                        setInvoicePrefs({ ...invoicePrefs, ho_ten_nguoi_mua: e.target.value })
                      }
                    />
                  </div>
                  <div className="field">
                    <label>Địa chỉ *</label>
                    <input
                      className="input"
                      placeholder="Nhập địa chỉ xuất hóa đơn"
                      value={invoicePrefs.dia_chi}
                      onChange={(e) => setInvoicePrefs({ ...invoicePrefs, dia_chi: e.target.value })}
                    />
                  </div>
                  <div className="acc-grid-2">
                    <div className="field">
                      <label>Email nhận hóa đơn *</label>
                      <input
                        type="email"
                        className="input"
                        placeholder="email@domain.com"
                        value={invoicePrefs.email_nhan_hd}
                        onChange={(e) =>
                          setInvoicePrefs({ ...invoicePrefs, email_nhan_hd: e.target.value })
                        }
                      />
                    </div>
                    <div className="field">
                      <label>Số điện thoại</label>
                      <input
                        className="input"
                        placeholder="Nhập số điện thoại"
                        value={invoicePrefs.sdt}
                        onChange={(e) => setInvoicePrefs({ ...invoicePrefs, sdt: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </form>
            </section>
          )}

          {/* TAB 4: KHÁCH SẠN YÊU THÍCH (HÌNH 4) */}
          {activeTab === 'favorites' && (
            <section className="acc-panel">
              <h1 className="mb-page-title">Khách sạn yêu thích</h1>

              {favorites.length === 0 ? (
                <div className="mb-card" style={{ textAlign: 'center', padding: 36 }}>
                  <p style={{ color: 'var(--text-muted)', marginBottom: 14 }}>
                    Bạn chưa lưu khách sạn yêu thích nào. Hãy bấm biểu tượng trái tim trên trang chi
                    tiết khách sạn để lưu lại nhé!
                  </p>
                  <Link to="/" className="btn btn-primary btn-sm">
                    Khám phá khách sạn ngay
                  </Link>
                </div>
              ) : (
                <div className="acc-fav-grid">
                  {favorites.map((h) => (
                    <div className="acc-fav-card" key={h.id_khachsan}>
                      <Link to={`/hotels/${h.id_khachsan}`} className="acc-fav-img-wrap">
                        <img src={getHotelCover(h.id_khachsan, h)} alt={h.ten_khachsan} />
                      </Link>
                      <div className="acc-fav-body">
                        <Link to={`/hotels/${h.id_khachsan}`} className="acc-fav-title">
                          {h.ten_khachsan}
                        </Link>
                        <div className="acc-fav-foot">
                          <div className="acc-fav-meta">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Star size={13} fill="#f59e0b" color="#f59e0b" />
                              <strong>{Number(h.diem_danh_gia || 4.8).toFixed(1)}</strong>
                              {h.so_luot_danh_gia > 0 ? ` (${h.so_luot_danh_gia})` : ''}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <MapPin size={13} /> {h.quan_huyen || h.tinh_thanh}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="acc-unlike-btn"
                            onClick={() => handleUnlike(h.id_khachsan)}
                          >
                            Bỏ thích
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB VENDOR (CHỈ CHO TÀI KHOẢN NCC) */}
          {activeTab === 'vendor' && isVendor && (
            <section className="acc-panel">
              <h1 className="mb-page-title">Hồ sơ Nhà cung cấp</h1>
              <form onSubmit={handleSaveVendor} className="acc-form">
                <div className="field">
                  <label>Tên doanh nghiệp</label>
                  <input
                    className="input"
                    required
                    value={vendorForm.ten_doanh_nghiep}
                    onChange={(e) =>
                      setVendorForm({ ...vendorForm, ten_doanh_nghiep: e.target.value })
                    }
                  />
                </div>
                <div className="acc-grid-2">
                  <div className="field">
                    <label>Mã số thuế</label>
                    <input
                      className="input"
                      required
                      value={vendorForm.ma_so_thue}
                      onChange={(e) => setVendorForm({ ...vendorForm, ma_so_thue: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label>Số tài khoản ngân hàng</label>
                    <input
                      className="input"
                      required
                      value={vendorForm.so_tai_khoan}
                      onChange={(e) =>
                        setVendorForm({ ...vendorForm, so_tai_khoan: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={savingVendor}>
                    {savingVendor ? 'Đang lưu...' : 'Lưu hồ sơ NCC'}
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

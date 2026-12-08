import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Check, Copy, Gift } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import AccountSidebar from '../components/AccountSidebar';
import { formatDate } from '../utils/format';

const formatShortVoucherVal = (v) => {
  const isPercent = String(v.loai_giamgia).toUpperCase() === 'PHAN_TRAM';
  if (isPercent) return `${Number(v.gia_tri_giam)}%`;
  const num = Number(v.gia_tri_giam || 0);
  if (num >= 1000) return `${Math.round(num / 1000)}K`;
  return `${num}đ`;
};

export default function MyVouchersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isStampsTab = searchParams.get('tab') === 'stamps';

  const [vouchers, setVouchers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [vRes, bRes] = await Promise.all([
          apiClient.get('/vouchers'),
          apiClient.get('/bookings/my-bookings?limit=50').catch(() => ({ data: { data: [] } })),
        ]);
        setVouchers(vRes.data?.data || []);
        setBookings(bRes.data?.data || []);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Tự động tính tem tích lũy (X/5) theo từng khách sạn khách đã từng đặt
  const stampCards = useMemo(() => {
    const map = new Map();
    for (const b of bookings) {
      if (['DA_HUY', 'TU_CHOI'].includes(b.trang_thai_don)) continue;
      const key = Number(b.id_khachsan);
      const cur = map.get(key) || {
        id_khachsan: key,
        ten_khachsan: b.ten_khachsan,
        collected: 0,
        target: 5,
        rewardLabel: '50K',
      };
      cur.collected = Math.min(cur.target, cur.collected + 1);
      map.set(key, cur);
    }
    return Array.from(map.values());
  }, [bookings]);

  const handleCopy = (code) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    sessionStorage.setItem('smartstay_copied_voucher', code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const handleUseNow = (code) => {
    sessionStorage.setItem('smartstay_copied_voucher', code);
    navigate('/');
  };

  return (
    <div className="container section">
      <div className="mb-layout">
        <AccountSidebar
          onComingSoon={(msg) => {
            setNotice(msg);
            setTimeout(() => setNotice(''), 3500);
          }}
        />

        <div className="mb-content">
          <h1 className="mb-page-title">
            {isStampsTab ? 'Tem tích lũy của tôi' : 'Kho Voucher của tôi'}
          </h1>

          {error && <div className="alert alert-error">{error}</div>}
          {notice && <div className="alert alert-success">{notice}</div>}

          {loading ? (
            <div className="mb-card" style={{ color: 'var(--text-muted)' }}>
              Đang tải dữ liệu ưu đãi...
            </div>
          ) : isStampsTab ? (
            stampCards.length === 0 ? (
              <div className="mb-card" style={{ textAlign: 'center', padding: 36 }}>
                <p style={{ color: 'var(--text-muted)' }}>
                  Bạn chưa có tem tích lũy nào. Hoàn thành đặt phòng để tích tem nhận ưu đãi!
                </p>
              </div>
            ) : (
              <div className="stamp-list">
                {stampCards.map((st) => {
                  const pct = Math.max(12, Math.round((st.collected / st.target) * 100));
                  return (
                    <div className="stamp-card" key={st.id_khachsan}>
                      <div className="stamp-left">
                        <div className="stamp-hotel-name">
                          <Building2 size={16} color="#0f766e" />
                          <span>{st.ten_khachsan}</span>
                        </div>
                        <div className="stamp-apply">Áp dụng Theo giờ, Qua đêm, Theo ngày</div>
                        <div className="stamp-progress-label">
                          Đã tích lũy <strong>{st.collected}/{st.target}</strong>
                        </div>
                        <div className="stamp-bar-track">
                          <div className="stamp-bar-fill" style={{ width: `${pct}%` }}>
                            <span className="stamp-gift-dot">
                              <Gift size={12} />
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="stamp-right">
                        <div className="stamp-coupon-lbl">Voucher</div>
                        <div className="stamp-coupon-val">{st.rewardLabel}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : vouchers.length === 0 ? (
            <div className="mb-card" style={{ textAlign: 'center', padding: 36 }}>
              <p style={{ color: 'var(--text-muted)' }}>Hiện chưa có mã voucher khả dụng.</p>
            </div>
          ) : (
            <div className="stamp-list">
              {vouchers.map((v) => {
                const isCopied = copiedCode === v.ma_voucher;
                const isPercent = String(v.loai_giamgia).toUpperCase() === 'PHAN_TRAM';
                const usageNote = v.id_khachsan
                  ? 'Áp dụng riêng tại khách sạn · Dùng khi đặt phòng'
                  : 'Áp dụng toàn sàn StayWithUs · Có thể dùng lại trong thời hạn';
                return (
                  <div className="stamp-card" key={v.id_khuyenmai}>
                    <div className="stamp-left">
                      <div className="stamp-hotel-name">
                        <Building2 size={16} color="#0f766e" />
                        <span>{v.ten_khachsan || 'StayWithUs · Ưu đãi toàn sàn'}</span>
                      </div>
                      <div className="stamp-apply">
                        {isPercent
                          ? `Giảm ${Number(v.gia_tri_giam)}% tổng hóa đơn · Áp dụng Theo giờ, Qua đêm, Theo ngày`
                          : `Giảm trực tiếp ${formatShortVoucherVal(v)} · Áp dụng Theo giờ, Qua đêm, Theo ngày`}
                      </div>
                      <div className="stamp-progress-label" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span>
                          Mã ưu đãi: <strong>{v.ma_voucher}</strong>
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>·</span>
                        <span style={{ color: 'var(--text-muted)' }}>
                          HSD: {formatDate(v.ngay_ketthuc)}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#0f766e', fontWeight: 600, marginTop: 2 }}>
                        {usageNote}
                      </div>
                    </div>

                    <div className="stamp-right">
                      <div className="stamp-coupon-lbl">Voucher</div>
                      <div className="stamp-coupon-val">{formatShortVoucherVal(v)}</div>
                      <div className="stamp-actions">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => handleCopy(v.ma_voucher)}
                        >
                          {isCopied ? (
                            <>
                              <Check size={12} /> Đã lưu
                            </>
                          ) : (
                            <>
                              <Copy size={12} /> Sao chép
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => handleUseNow(v.ma_voucher)}
                        >
                          Dùng ngay
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

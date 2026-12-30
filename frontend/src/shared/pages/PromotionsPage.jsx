import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Clock, Copy, Gift, Percent, Search, Sparkles, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { DAILY_DEALS } from '../data/homeContent';
import { formatCurrency, formatDate, formatEventAudience } from '../utils/format';

const INITIAL_HOTEL_VOUCHERS = 9;

const PROMO_TABS = [
  { id: 'all', label: 'Tất cả ưu đãi' },
  { id: 'newbie', label: 'Bạn mới' },
  { id: 'weekend', label: 'Cuối tuần' },
  { id: 'hourly', label: 'Theo giờ & Ngày đôi' },
  { id: 'luxury', label: 'Nghỉ dưỡng 4–5 sao' },
];

/**
 * Trang Trung tâm Ưu đãi (/promotions) — đồng bộ 100% giao diện & dữ liệu (DAILY_DEALS)
 * với thanh banner Trang chủ và trang Chi tiết ưu đãi (/promotions/:id).
 */
export default function PromotionsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [exclusiveEvents, setExclusiveEvents] = useState([]);
  const [hotelVouchers, setHotelVouchers] = useState([]);
  const [showAllHotelVouchers, setShowAllHotelVouchers] = useState(false);

  useEffect(() => {
    Promise.all([
      apiClient.get('/events').catch(() => ({ data: { data: [] } })),
      apiClient.get('/vouchers').catch(() => ({ data: { data: [] } })),
    ]).then(([evRes, vRes]) => {
      setExclusiveEvents(evRes.data?.data || []);
      const allVouchers = vRes.data?.data || [];
      setHotelVouchers(allVouchers.filter((v) => v.id_khachsan));
    });
  }, []);

  const handleSaveCode = (e, code) => {
    e.stopPropagation();
    if (!code) return;
    sessionStorage.setItem('smartstay_copied_voucher', code);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    toast.success(`Đã lưu mã ${code}! Mã sẽ tự động áp dụng khi bạn thanh toán.`);
  };

  const filteredDeals = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return DAILY_DEALS.filter((deal) => {
      const matchTab = activeTab === 'all' || deal.category === activeTab;
      const matchQuery =
        !q ||
        deal.title.toLowerCase().includes(q) ||
        deal.headline.toLowerCase().includes(q) ||
        deal.sub.toLowerCase().includes(q) ||
        deal.summary.toLowerCase().includes(q) ||
        (deal.code && deal.code.toLowerCase().includes(q));
      return matchTab && matchQuery;
    });
  }, [activeTab, keyword]);

  const filteredHotelVouchers = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return hotelVouchers;
    return hotelVouchers.filter(
      (v) =>
        String(v.ma_voucher || '').toLowerCase().includes(q) ||
        String(v.ten_khachsan || '').toLowerCase().includes(q)
    );
  }, [hotelVouchers, keyword]);

  const visibleHotelVouchers = showAllHotelVouchers
    ? filteredHotelVouchers
    : filteredHotelVouchers.slice(0, INITIAL_HOTEL_VOUCHERS);

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 140px)' }}>
      {/* Header tìm kiếm ưu đãi gọn hiện đại */}
      <section className="page-hero">
        <div className="container">
          <span className="hero-eyebrow">
            <Gift size={14} /> Trung tâm Ưu đãi &amp; Khuyến mãi · StayWithUs
          </span>
          <h1 className="page-hero-title">Săn ưu đãi &amp; mã giảm giá đặt phòng mỗi ngày</h1>
          <p className="page-hero-sub">
            Bấm vào bất kỳ chương trình ưu đãi nào để xem đầy đủ điều kiện áp dụng và lưu mã sử dụng
            ngay tại bước thanh toán.
          </p>

          <div className="promo-search-bar">
            <Search size={18} color="#2563eb" />
            <input
              placeholder="Tìm ưu đãi theo từ khóa: bạn mới, cuối tuần, 12.12, WELCOME10, GIAM200K..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            {user?.vai_tro === 'USER' && (
              <Link to="/my-vouchers" className="btn btn-primary btn-sm" style={{ whiteSpace: 'nowrap' }}>
                Kho Voucher của tôi
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {/* Thanh lọc danh mục ưu đãi */}
          <div className="promo-filter-pills" style={{ marginBottom: 24 }}>
            {PROMO_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`promo-pill-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Lưới thẻ Ưu đãi đồng bộ hoàn toàn với PromotionDetailPage */}
          {filteredDeals.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 42 }}>
              Không tìm thấy ưu đãi nào khớp với &ldquo;{keyword}&rdquo;.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: 22,
                marginBottom: 44,
              }}
            >
              {filteredDeals.map((deal) => (
                <div
                  key={deal.id}
                  className="hotel-hover-card"
                  onClick={() => navigate(`/promotions/${deal.id}`)}
                  style={{
                    background: '#ffffff',
                    borderRadius: 20,
                    border: '1px solid #e2e8f0',
                    padding: 16,
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)',
                  }}
                >
                  {/* Banner đồng bộ PromotionDetailPage & HomePage */}
                  <div
                    style={{
                      position: 'relative',
                      borderRadius: 14,
                      overflow: 'hidden',
                      height: 168,
                      marginBottom: 14,
                      background: deal.gradient,
                    }}
                  >
                    <img
                      src={deal.image}
                      alt={deal.title}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        opacity: 0.34,
                        mixBlendMode: 'luminosity',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        padding: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        color: '#ffffff',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            fontWeight: 800,
                            background: 'rgba(15, 23, 42, 0.35)',
                            padding: '4px 9px',
                            borderRadius: 999,
                          }}
                        >
                          <Sparkles size={12} /> StayWithUs
                        </span>
                        <span
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            background: '#ffffff',
                            color: '#ea580c',
                            display: 'grid',
                            placeItems: 'center',
                          }}
                        >
                          <Percent size={15} />
                        </span>
                      </div>

                      <div>
                        <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.92, letterSpacing: 0.5 }}>
                          {deal.kicker}
                        </div>
                        <div style={{ fontSize: 21, fontWeight: 900, lineHeight: 1.15, marginTop: 3 }}>
                          {deal.headline}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Thông tin tóm tắt + nút hành động */}
                  <h3
                    className="hotel-hover-title"
                    style={{ fontSize: 16.5, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}
                  >
                    {deal.title}
                  </h3>

                  <div style={{ display: 'grid', gap: 6, fontSize: 13, color: '#475569', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Ticket size={15} color="#64748b" />
                      <span>{deal.summary}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Clock size={15} color="#64748b" />
                      <span>{deal.validity}</span>
                    </div>
                  </div>

                  <div style={{ marginTop: 'auto', display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{
                        flex: 1,
                        borderRadius: 10,
                        background: '#ea580c',
                        borderColor: '#ea580c',
                        justifyContent: 'center',
                      }}
                      onClick={(e) => {
                        handleSaveCode(e, deal.code);
                        navigate('/');
                      }}
                    >
                      Sử dụng
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ borderRadius: 10 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/promotions/${deal.id}`);
                      }}
                    >
                      Xem điều kiện
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Sự kiện đặc quyền từ Admin StayWithUs (dữ liệu thực từ bảng su_kien_dac_quyen) */}
          {exclusiveEvents.length > 0 && (
            <div style={{ marginBottom: 44 }}>
              <h2 className="section-title" style={{ marginBottom: 16 }}>
                Sự kiện &amp; Đặc quyền từ StayWithUs
              </h2>
              <div className="offers-grid">
                {exclusiveEvents.map((ev) => (
                  <div
                    key={ev.id_sukien}
                    className="offer-banner offer-teal hotel-hover-card"
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      navigate(`/promotions/event-${ev.id_sukien}`, { state: { event: ev } })
                    }
                  >
                    <span className="offer-badge">{formatEventAudience(ev.doi_tuong)}</span>
                    <h3 className="offer-title">{ev.tieu_de}</h3>
                    <p className="offer-desc">{ev.mo_ta}</p>
                    <div
                      style={{
                        background: 'rgba(255,255,255,0.16)',
                        padding: '8px 12px',
                        borderRadius: 10,
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      ✨ Đặc quyền: {ev.dac_quyen}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginTop: 'auto',
                        paddingTop: 6,
                      }}
                    >
                      <span style={{ fontSize: 12, opacity: 0.9, whiteSpace: 'nowrap' }}>
                        Hiệu lực đến {formatDate(ev.ngay_ketthuc)}
                      </span>
                      {ev.ma_voucher_kem && (
                        <button
                          type="button"
                          className="offer-cta"
                          style={{ whiteSpace: 'nowrap' }}
                          onClick={(e) => handleSaveCode(e, ev.ma_voucher_kem)}
                        >
                          <Copy size={13} /> Lưu mã {ev.ma_voucher_kem}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ưu đãi độc quyền từ Nhà cung cấp & Khách sạn (dữ liệu thực từ bảng khuyen_mai) */}
          {filteredHotelVouchers.length > 0 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 16,
                }}
              >
                <div>
                  <h2 className="section-title" style={{ marginBottom: 4 }}>
                    Ưu đãi độc quyền từ Nhà cung cấp &amp; Khách sạn
                  </h2>
                  <p style={{ fontSize: 13.5, color: '#64748b' }}>
                    {filteredHotelVouchers.length} mã giảm giá áp dụng trực tiếp tại từng khách sạn đối tác
                  </p>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: 16,
                }}
              >
                {visibleHotelVouchers.map((v) => {
                  const isPercent = String(v.loai_giamgia).toUpperCase() === 'PHAN_TRAM';
                  const discountLabel = isPercent
                    ? `Giảm ${Number(v.gia_tri_giam)}%`
                    : `Giảm ${formatCurrency(v.gia_tri_giam)}`;
                  return (
                    <div
                      key={v.id_khuyenmai}
                      className="hotel-hover-card"
                      onClick={() =>
                        navigate(`/promotions/voucher-${v.id_khuyenmai}`, { state: { voucher: v } })
                      }
                      style={{
                        background: '#ffffff',
                        borderRadius: 16,
                        border: '1px solid #e2e8f0',
                        padding: 16,
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#ea580c',
                            background: '#fff7ed',
                            border: '1px solid #fed7aa',
                            padding: '4px 10px',
                            borderRadius: 999,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <Ticket size={13} /> {discountLabel}
                        </span>
                        <code
                          style={{
                            fontSize: 12,
                            fontWeight: 800,
                            color: '#1d4ed8',
                            background: '#eff6ff',
                            padding: '4px 8px',
                            borderRadius: 8,
                          }}
                        >
                          {v.ma_voucher}
                        </code>
                      </div>

                      <div
                        className="hotel-hover-title"
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 7,
                          fontSize: 15,
                          fontWeight: 700,
                          color: '#0f172a',
                          lineHeight: 1.35,
                        }}
                      >
                        <Building2 size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{v.ten_khachsan || `Khách sạn #${v.id_khachsan}`}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: '#64748b' }}>
                        <Clock size={13} />
                        <span>Hiệu lực đến {formatDate(v.ngay_ketthuc)}</span>
                      </div>

                      <div style={{ marginTop: 'auto', display: 'flex', gap: 8, paddingTop: 4 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{
                            flex: 1,
                            borderRadius: 10,
                            background: '#ea580c',
                            borderColor: '#ea580c',
                            justifyContent: 'center',
                          }}
                          onClick={(e) => {
                            handleSaveCode(e, v.ma_voucher);
                            navigate(`/hotels/${v.id_khachsan}`);
                          }}
                        >
                          Dùng ngay tại KS
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ borderRadius: 10 }}
                          onClick={(e) => handleSaveCode(e, v.ma_voucher)}
                        >
                          <Copy size={13} /> Lưu mã
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredHotelVouchers.length > INITIAL_HOTEL_VOUCHERS && (
                <div style={{ textAlign: 'center', marginTop: 22 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ borderRadius: 999, padding: '8px 24px' }}
                    onClick={() => setShowAllHotelVouchers((prev) => !prev)}
                  >
                    {showAllHotelVouchers
                      ? 'Thu gọn danh sách'
                      : `Xem thêm ${filteredHotelVouchers.length - INITIAL_HOTEL_VOUCHERS} ưu đãi khách sạn`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

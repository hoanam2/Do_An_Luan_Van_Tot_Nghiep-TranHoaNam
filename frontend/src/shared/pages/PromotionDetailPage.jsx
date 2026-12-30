import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Building2, ChevronLeft, Clock, Copy, Gift, Percent, Sparkles, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import apiClient from '../api/client';
import { DAILY_DEALS } from '../data/homeContent';
import { formatCurrency, formatDate, formatEventAudience } from '../utils/format';

const EVENT_FALLBACK_IMG =
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80';
const VOUCHER_FALLBACK_IMG =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80';

const buildEventViewModel = (ev) => ({
  kind: 'event',
  title: ev.tieu_de,
  kicker: formatEventAudience(ev.doi_tuong).toUpperCase(),
  headline: ev.tieu_de,
  sub: ev.dac_quyen,
  code: ev.ma_voucher_kem || null,
  summary: `Đặc quyền: ${ev.dac_quyen}`,
  validity: `Từ ${formatDate(ev.ngay_batdau)} đến ${formatDate(ev.ngay_ketthuc)}`,
  applyTime: `${formatDate(ev.ngay_batdau)} – ${formatDate(ev.ngay_ketthuc)}`,
  receiveCondition: `Áp dụng cho đối tượng: ${formatEventAudience(ev.doi_tuong)}. ${ev.mo_ta || ''}`,
  minOrderText: '0₫ (áp dụng trực tiếp cho đơn hợp lệ)',
  gradient: 'linear-gradient(135deg, #0d9488 0%, #0f766e 60%, #115e59 100%)',
  image: EVENT_FALLBACK_IMG,
  hotelId: null,
  hotelName: null,
  ctaLabel: ev.ma_voucher_kem ? `Lưu mã ${ev.ma_voucher_kem} & Đặt phòng` : 'Khám phá khách sạn ngay',
});

const buildVoucherViewModel = (v) => {
  const isPercent = String(v.loai_giamgia || '').toUpperCase() === 'PHAN_TRAM';
  const discountLabel = isPercent
    ? `Giảm ${Number(v.gia_tri_giam)}%`
    : `Giảm ${formatCurrency(v.gia_tri_giam)}`;
  const hotelLabel = v.ten_khachsan || (v.id_khachsan ? `Khách sạn #${v.id_khachsan}` : 'Toàn hệ thống StayWithUs');

  return {
    kind: 'voucher',
    title: `Ưu đãi ${discountLabel} tại ${hotelLabel}`,
    kicker: v.id_khachsan ? 'ƯU ĐÃI ĐỘC QUYỀN KHÁCH SẠN' : 'MÃ GIẢM GIÁ TOÀN SÀN',
    headline: discountLabel,
    sub: hotelLabel,
    code: v.ma_voucher,
    summary: `${discountLabel} · Mã ${v.ma_voucher}`,
    validity: `Từ ${formatDate(v.ngay_batdau)} đến ${formatDate(v.ngay_ketthuc)}`,
    applyTime: `${formatDate(v.ngay_batdau)} – ${formatDate(v.ngay_ketthuc)}`,
    receiveCondition: v.id_khachsan
      ? `Chương trình ưu đãi độc quyền do Nhà cung cấp phát hành, áp dụng trực tiếp khi đặt phòng tại ${hotelLabel} trên StayWithUs.`
      : 'Áp dụng cho tất cả khách hàng đặt phòng trực tuyến trên hệ thống StayWithUs.',
    minOrderText: '0₫ (áp dụng trực tiếp tại bước thanh toán)',
    gradient: 'linear-gradient(135deg, #ea580c 0%, #f97316 55%, #fb923c 100%)',
    image: VOUCHER_FALLBACK_IMG,
    hotelId: v.id_khachsan || null,
    hotelName: v.ten_khachsan || null,
    ctaLabel: v.id_khachsan ? 'Dùng ngay tại khách sạn' : `Lưu mã ${v.ma_voucher} & Đặt phòng`,
  };
};

/**
 * Trang chi tiết ưu đãi (/promotions/:id).
 * Hỗ trợ đầy đủ 3 nguồn:
 *  - /promotions/<dealId>       : Chương trình ưu đãi DAILY_DEALS
 *  - /promotions/event-<id>     : Sự kiện & Đặc quyền từ StayWithUs (bảng su_kien_dac_quyen)
 *  - /promotions/voucher-<id>   : Ưu đãi độc quyền từ NCC & Khách sạn (bảng khuyen_mai)
 */
export default function PromotionDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isEventRoute = String(id || '').startsWith('event-');
  const isVoucherRoute = String(id || '').startsWith('voucher-');

  const [dynamicDeal, setDynamicDeal] = useState(() => {
    if (isEventRoute && location.state?.event) {
      return buildEventViewModel(location.state.event);
    }
    if (isVoucherRoute && location.state?.voucher) {
      return buildVoucherViewModel(location.state.voucher);
    }
    return null;
  });
  const [loading, setLoading] = useState(
    (isEventRoute && !location.state?.event) || (isVoucherRoute && !location.state?.voucher)
  );

  useEffect(() => {
    if (isEventRoute) {
      if (location.state?.event) {
        setDynamicDeal(buildEventViewModel(location.state.event));
        setLoading(false);
        return;
      }
      const eventId = Number(String(id).replace('event-', ''));
      setLoading(true);
      apiClient
        .get('/events')
        .then((res) => {
          const found = (res.data?.data || []).find((ev) => Number(ev.id_sukien) === eventId);
          setDynamicDeal(found ? buildEventViewModel(found) : null);
        })
        .catch(() => setDynamicDeal(null))
        .finally(() => setLoading(false));
      return;
    }

    if (isVoucherRoute) {
      if (location.state?.voucher) {
        setDynamicDeal(buildVoucherViewModel(location.state.voucher));
        setLoading(false);
        return;
      }
      const voucherId = Number(String(id).replace('voucher-', ''));
      setLoading(true);
      apiClient
        .get('/vouchers')
        .then((res) => {
          const found = (res.data?.data || []).find((v) => Number(v.id_khuyenmai) === voucherId);
          setDynamicDeal(found ? buildVoucherViewModel(found) : null);
        })
        .catch(() => setDynamicDeal(null))
        .finally(() => setLoading(false));
      return;
    }

    setDynamicDeal(null);
    setLoading(false);
  }, [id, isEventRoute, isVoucherRoute, location.state]);

  const staticDeal = !isEventRoute && !isVoucherRoute
    ? DAILY_DEALS.find((d) => d.id === id) || DAILY_DEALS[0]
    : null;

  const deal = isEventRoute || isVoucherRoute ? dynamicDeal : staticDeal;

  const saveVoucherCode = (code) => {
    if (!code) return;
    sessionStorage.setItem('smartstay_copied_voucher', code);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    toast.success(`Đã lưu mã ${code}! Mã sẽ tự động áp dụng khi bạn thanh toán.`);
  };

  const handleUseDeal = () => {
    if (!deal) return;
    if (deal.code) saveVoucherCode(deal.code);
    if (deal.hotelId) {
      navigate(`/hotels/${deal.hotelId}`);
    } else {
      navigate('/#hotel-results');
    }
  };

  if (loading) {
    return (
      <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 140px)', padding: '48px 0' }}>
        <div className="container">
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            Đang tải chi tiết ưu đãi...
          </div>
        </div>
      </div>
    );
  }

  if (!deal) {
    return (
      <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 140px)', padding: '48px 0' }}>
        <div className="container">
          <div className="card" style={{ textAlign: 'center', padding: 44 }}>
            <Gift size={32} color="#94a3b8" style={{ marginBottom: 12 }} />
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
              Không tìm thấy chương trình ưu đãi này
            </h2>
            <p style={{ color: '#64748b', marginBottom: 18 }}>
              Ưu đãi có thể đã hết hạn hoặc bị gỡ bỏ. Bạn có thể xem các ưu đãi khác đang mở trên StayWithUs.
            </p>
            <Link to="/promotions" className="btn btn-primary">
              Quay về Trung tâm Ưu đãi
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: '#f8fafc', minHeight: 'calc(100vh - 140px)', padding: '24px 0 56px' }}>
      <div className="container">
        <div style={{ marginBottom: 20 }}>
          <Link
            to="/promotions"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 14,
              fontWeight: 600,
              color: '#334155',
            }}
          >
            <ChevronLeft size={18} /> Quay về trang Ưu đãi
          </Link>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 0.95fr)',
            gap: 24,
            alignItems: 'start',
          }}
        >
          {/* CỘT TRÁI: CHI TIẾT ĐIỀU KIỆN ƯU ĐÃI */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: 20,
              border: '1px solid #e2e8f0',
              padding: '28px 32px',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)',
              color: '#334155',
              fontSize: 14.5,
              lineHeight: 1.7,
            }}
          >
            <h3 style={{ fontSize: 16.5, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
              Điều kiện nhận ưu đãi
            </h3>
            <p style={{ marginBottom: 20 }}>{deal.receiveCondition}</p>

            <h3 style={{ fontSize: 16.5, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
              Điều kiện áp dụng
            </h3>
            <ul style={{ paddingLeft: 20, marginBottom: 20, display: 'grid', gap: 6 }}>
              <li>
                Áp dụng cho đặt phòng có giá trị từ <strong>{deal.minOrderText}</strong> trở lên
              </li>
              <li>Áp dụng cho các đơn đặt phòng trực tuyến trên website <strong>StayWithUs</strong></li>
              {deal.code && (
                <li>
                  Mã khuyến mãi áp dụng:{' '}
                  <strong style={{ color: '#2563eb' }}>{deal.code}</strong>
                </li>
              )}
              <li>
                Áp dụng đặt phòng:
                <ul style={{ paddingLeft: 20, marginTop: 4, display: 'grid', gap: 3 }}>
                  <li>Theo giờ (linh hoạt 1–8 giờ trong khung 09:00 – 22:00)</li>
                  <li>
                    Qua đêm: <strong>1 đêm</strong>
                  </li>
                  <li>
                    Theo ngày: <strong>Đặt tối thiểu 1 ngày</strong>
                  </li>
                </ul>
              </li>
              <li>
                Thời gian áp dụng: <strong>{deal.applyTime}</strong>
              </li>
              <li>
                Áp dụng các phương thức thanh toán:{' '}
                <strong>Tất cả phương thức thanh toán</strong> (MoMo, VNPAY, VietQR, Thẻ tín dụng, Tiền mặt tại khách sạn)
              </li>
              <li>
                Áp dụng tại{' '}
                {deal.hotelId ? (
                  <Link
                    to={`/hotels/${deal.hotelId}`}
                    style={{ color: '#2563eb', fontWeight: 700, textDecoration: 'underline' }}
                  >
                    {deal.hotelName || `Khách sạn #${deal.hotelId}`}
                  </Link>
                ) : (
                  <Link to="/" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'underline' }}>
                    các khách sạn trong danh sách StayWithUs
                  </Link>
                )}
              </li>
              <li>
                <strong>Áp dụng chung</strong> với chương trình giảm giá trực tiếp của khách sạn
              </li>
            </ul>

            <h3 style={{ fontSize: 16.5, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>
              Đối tượng không được tham gia chương trình
            </h3>
            <ul style={{ paddingLeft: 20, marginBottom: 20, display: 'grid', gap: 5 }}>
              <li>Nhóm, tổ chức và công ty đặt đoàn số lượng lớn.</li>
              <li>Tài khoản Nhà cung cấp và Quản trị viên trên hệ thống.</li>
              <li>Các giao dịch có dấu hiệu gian lận hoặc hủy đơn nhiều lần bất thường.</li>
            </ul>

            <h3 style={{ fontSize: 16.5, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
              Hỗ trợ
            </h3>
            <p style={{ marginBottom: 6 }}>
              Nếu có bất kỳ thắc mắc nào liên quan đến chương trình, vui lòng liên hệ{' '}
              <strong style={{ color: '#2563eb' }}>Hotline 1900 638 838</strong> (08:30 – 23:59) hoặc mở
              trợ lý <strong>StayWithUs AI 24/7</strong> ở góc dưới màn hình để được giải đáp ngay.
            </p>
            <p style={{ fontSize: 13.5, color: '#64748b' }}>
              Xem thêm{' '}
              <Link to="/promotions" style={{ color: '#2563eb', textDecoration: 'underline' }}>
                Các chương trình ưu đãi &amp; Kho Voucher khác của StayWithUs
              </Link>
            </p>
          </div>

          {/* CỘT PHẢI: THẺ TÓM TẮT & NÚT SỬ DỤNG */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: 20,
              border: '1px solid #e2e8f0',
              padding: 20,
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
              position: 'sticky',
              top: 90,
            }}
          >
            <div
              style={{
                position: 'relative',
                borderRadius: 16,
                overflow: 'hidden',
                height: 190,
                marginBottom: 16,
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
                  opacity: 0.35,
                  mixBlendMode: 'luminosity',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  padding: 18,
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
                      fontSize: 12,
                      fontWeight: 800,
                      background: 'rgba(15, 23, 42, 0.35)',
                      padding: '4px 10px',
                      borderRadius: 999,
                    }}
                  >
                    <Sparkles size={13} /> StayWithUs
                  </span>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9,
                      background: '#ffffff',
                      color: '#ea580c',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Percent size={16} />
                  </span>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.92, letterSpacing: 0.6 }}>
                    {deal.kicker}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.2, marginTop: 4 }}>
                    {deal.headline}
                  </div>
                  <div style={{ fontSize: 12.5, opacity: 0.92, marginTop: 4 }}>{deal.sub}</div>
                </div>
              </div>
            </div>

            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>
              {deal.title}
            </h2>

            <div style={{ display: 'grid', gap: 8, fontSize: 13.5, color: '#475569', marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Ticket size={16} color="#64748b" style={{ flexShrink: 0 }} />
                <span>{deal.summary}</span>
              </div>
              {deal.hotelId && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={16} color="#0284c7" style={{ flexShrink: 0 }} />
                  <Link
                    to={`/hotels/${deal.hotelId}`}
                    style={{ color: '#2563eb', fontWeight: 600 }}
                  >
                    {deal.hotelName || `Khách sạn #${deal.hotelId}`}
                  </Link>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={16} color="#64748b" style={{ flexShrink: 0 }} />
                <span>{deal.validity}</span>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              <button
                type="button"
                onClick={handleUseDeal}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  height: 46,
                  borderRadius: 12,
                  fontSize: 15,
                  fontWeight: 700,
                  background: '#ea580c',
                  borderColor: '#ea580c',
                  justifyContent: 'center',
                }}
              >
                {deal.ctaLabel || 'Sử dụng'}
              </button>

              {deal.code && (
                <button
                  type="button"
                  onClick={() => saveVoucherCode(deal.code)}
                  className="btn btn-outline"
                  style={{
                    width: '100%',
                    height: 40,
                    borderRadius: 12,
                    fontSize: 13.5,
                    fontWeight: 700,
                    justifyContent: 'center',
                  }}
                >
                  <Copy size={14} /> Sao chép mã {deal.code}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

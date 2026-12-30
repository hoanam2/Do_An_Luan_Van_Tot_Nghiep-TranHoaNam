import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Info,
  Landmark,
  MapPin,
  Pencil,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import CancellationPolicyModal from '../../shared/components/CancellationPolicyModal';
import OnlinePaymentModal from '../components/OnlinePaymentModal';
import { useAuth } from '../../shared/context/AuthContext';
import {
  computeHourlyCheckoutTime,
  formatCurrency,
  formatPaymentMethod,
  getDefaultDates,
  getEffectiveHourlyPrice,
  getHotelCover,
  getTodayDateStr,
  isHourlySlotInPast,
} from '../../shared/utils/format';

const GALLERY_POOL = [
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80',
];

const getRoomThumb = (roomTypeId, hotelId) =>
  roomTypeId
    ? GALLERY_POOL[Math.abs(Number(roomTypeId)) % GALLERY_POOL.length]
    : getHotelCover(hotelId || 1);

const formatDateShort = (isoStr) => {
  if (!isoStr) return '--/--/----';
  const clean = String(isoStr).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return clean;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const PAYMENT_OPTIONS = [
  {
    id: 'VNPAY',
    label: 'Cổng thanh toán VNPAY Sandbox (QR / ATM / Visa)',
    badgeText: 'VNPAY',
    badgeBg: '#005baa',
    promo: 'Xác thực chữ ký bảo mật HMAC-SHA512 · Chuyển sang cổng VNPAY thật (miễn phí thẻ test NCB)',
  },
  {
    id: 'MOMO',
    label: 'Ví điện tử MoMo',
    badgeText: 'MoMo',
    badgeBg: '#ae2070',
    desc: 'Thanh toán qua ví điện tử MoMo',
  },
  {
    id: 'CHUYEN_KHOAN',
    label: 'Chuyển khoản ngân hàng (VietQR Sacombank)',
    badgeText: 'QR',
    badgeBg: '#0f766e',
    hasQr: true,
    desc: 'Quét mã QR chuyển khoản 24/7 trực tiếp đến tài khoản StayWithUs',
  },
  {
    id: 'TIEN_MAT',
    label: 'Thanh toán tại khách sạn',
    badgeText: 'Hotel',
    badgeBg: '#64748b',
    note: 'Khách sạn có thể hủy giữ phòng tùy tình trạng thực tế nếu nhận phòng trễ',
  },
  {
    id: 'THE_TIN_DUNG',
    label: 'Thẻ tín dụng / Ghi nợ quốc tế (Visa, Mastercard)',
    badgeText: 'Card',
    badgeBg: '#1e293b',
    desc: 'Bảo mật 3D-Secure chuẩn quốc tế PCI-DSS',
  },
];

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const defaults = getDefaultDates();

  const bookingIdParam = searchParams.get('bookingId');
  const hotelIdParam = searchParams.get('hotelId');
  const roomTypeIdParam = searchParams.get('roomTypeId');
  const isExistingBooking = Boolean(bookingIdParam);

  const bookingModeParam =
    searchParams.get('bookingMode') === 'THEO_GIO' ? 'THEO_GIO' : 'THEO_DEM';
  const checkIn = searchParams.get('checkIn') || defaults.checkIn;
  const checkOut = searchParams.get('checkOut') || defaults.checkOut;
  const startTimeParam = searchParams.get('startTime') || '09:00';
  const hoursParam = Math.max(1, Math.min(12, Number(searchParams.get('hours')) || 2));
  const hourlyEndTime = computeHourlyCheckoutTime(startTimeParam, hoursParam);

  // Dữ liệu đặt mới (chỉ đọc theo lựa chọn từ trang khách sạn)
  const [hotel, setHotel] = useState(null);
  const [roomType, setRoomType] = useState(null);
  const [lockedRoomId, setLockedRoomId] = useState(null);
  const [activeVouchers, setActiveVouchers] = useState([]);

  // Dữ liệu đơn cũ cần thanh toán
  const [existingBooking, setExistingBooking] = useState(null);

  // Thông tin khách hàng (hiển thị & cho phép sửa tên khách lưu trú)
  const [guestName, setGuestName] = useState(user?.ho_ten || '');
  const [editingName, setEditingName] = useState(false);

  // Voucher
  const [showVoucherDrawer, setShowVoucherDrawer] = useState(true);
  const [showAllVouchers, setShowAllVouchers] = useState(false);
  const [voucherCode, setVoucherCode] = useState(
    () => sessionStorage.getItem('smartstay_copied_voucher') || ''
  );
  const [voucherPreview, setVoucherPreview] = useState(null);
  const [voucherError, setVoucherError] = useState('');

  // Dịch vụ thêm & Hóa đơn VAT
  const [showInvoiceDrawer, setShowInvoiceDrawer] = useState(false);
  const [needInvoice, setNeedInvoice] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState({
    ten_cong_ty: '',
    ma_so_thue: '',
    email_nhan_hd: user?.email || '',
  });

  // Phương thức thanh toán (mặc định VNPAY Sandbox)
  const [payMethod, setPayMethod] = useState('VNPAY');
  const [copiedText, setCopiedText] = useState('');
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [onlinePaymentSession, setOnlinePaymentSession] = useState(null);
  const [bookingSuccessModal, setBookingSuccessModal] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.ho_ten || '');
      setInvoiceForm((prev) => ({
        ...prev,
        email_nhan_hd: prev.email_nhan_hd || user.email || '',
      }));
    }
  }, [user]);

  const nights = useMemo(() => {
    const startStr = isExistingBooking
      ? String(existingBooking?.ngay_nhan_phong || '').slice(0, 10)
      : checkIn;
    const endStr = isExistingBooking
      ? String(existingBooking?.ngay_tra_phong || '').slice(0, 10)
      : checkOut;
    if (!startStr || !endStr) return 1;
    const s = new Date(`${startStr}T00:00:00Z`);
    const e = new Date(`${endStr}T00:00:00Z`);
    const diff = Math.round((e - s) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }, [isExistingBooking, existingBooking, checkIn, checkOut]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        if (isExistingBooking) {
          const res = await apiClient.get(`/bookings/${bookingIdParam}`);
          if (!active) return;
          setExistingBooking(res.data?.data || null);
        } else {
          if (!hotelIdParam || !roomTypeIdParam) {
            setError('Thiếu thông tin khách sạn hoặc loại phòng cần thanh toán.');
            setLoading(false);
            return;
          }
          const todayStr = getTodayDateStr();
          if (bookingModeParam === 'THEO_GIO') {
            if (isHourlySlotInPast(checkIn, startTimeParam) || !hourlyEndTime) {
              setError('Khung giờ đặt phòng đã trôi qua hoặc không hợp lệ. Vui lòng quay lại chọn khung giờ mới.');
              setLoading(false);
              return;
            }
          } else if (checkIn < todayStr) {
            setError('Không thể đặt phòng cho ngày trong quá khứ. Vui lòng quay lại chọn từ hôm nay trở đi.');
            setLoading(false);
            return;
          }

          const availParams =
            bookingModeParam === 'THEO_GIO'
              ? {
                  loai_dat_phong: 'THEO_GIO',
                  ngay_nhan_phong: checkIn,
                  gio_nhan_phong: startTimeParam,
                  so_gio: hoursParam,
                }
              : {
                  loai_dat_phong: 'THEO_DEM',
                  ngay_nhan_phong: checkIn,
                  ngay_tra_phong: checkOut,
                };

          const [hotelRes, roomsRes, vouchersRes] = await Promise.all([
            apiClient.get(`/hotels/${hotelIdParam}`, { params: availParams }),
            apiClient.get(`/rooms/types/${roomTypeIdParam}/rooms`, { params: availParams }),
            apiClient
              .get('/vouchers', { params: { id_khachsan: hotelIdParam } })
              .catch(() => ({ data: { data: [] } })),
          ]);
          if (!active) return;
          const h = hotelRes.data?.data;
          const rooms = roomsRes.data?.data || [];
          const foundRt =
            (h?.loai_phong || []).find(
              (rt) => Number(rt.id_loaiphong) === Number(roomTypeIdParam)
            ) || (h?.loai_phong || [])[0];

          setHotel(h);
          setRoomType(foundRt || null);
          setLockedRoomId(rooms.length > 0 ? rooms[0].id_phong : null);

          const vList = (vouchersRes.data?.data || []).filter(
            (v) => !v.id_khachsan || Number(v.id_khachsan) === Number(hotelIdParam)
          );
          setActiveVouchers(vList);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [
    isExistingBooking,
    bookingIdParam,
    hotelIdParam,
    roomTypeIdParam,
    checkIn,
    checkOut,
    bookingModeParam,
    hoursParam,
    startTimeParam,
    hourlyEndTime,
  ]);

  // Tính giá cho đặt mới hoặc đơn cũ
  const pricing = useMemo(() => {
    if (isExistingBooking && existingBooking) {
      const roomTotal = (existingBooking.phong || []).reduce(
        (acc, p) => acc + Number(p.thanh_tien || 0),
        0
      );
      const serviceTotal = (existingBooking.dich_vu || []).reduce(
        (acc, d) => acc + Number(d.thanh_tien || 0),
        0
      );
      const rawSum = roomTotal + serviceTotal;
      const finalAmt = Number(existingBooking.tong_tien || 0);
      const discount = Math.max(0, rawSum - finalAmt);
      return {
        roomTotal,
        origRoomTotal: Math.round(roomTotal / 0.82),
        serviceTotal,
        discount,
        finalTotal: finalAmt,
      };
    }

    const roomTotal =
      roomType && lockedRoomId
        ? bookingModeParam === 'THEO_GIO'
          ? getEffectiveHourlyPrice(roomType) * hoursParam
          : Number(roomType.gia_moi_dem || 0) * nights
        : 0;
    const origRoomTotal = Math.round(roomTotal / 0.82);
    const serviceTotal = 0;
    const subtotal = roomTotal;
    const discount = voucherPreview ? Number(voucherPreview.so_tien_giam || 0) : 0;
    const finalTotal = Math.max(0, subtotal - discount);

    return { roomTotal, origRoomTotal, serviceTotal, discount, finalTotal, subtotal };
  }, [
    isExistingBooking,
    existingBooking,
    roomType,
    lockedRoomId,
    bookingModeParam,
    hoursParam,
    nights,
    voucherPreview,
  ]);

  const handleApplyVoucher = async (codeOverride) => {
    const code = String(codeOverride ?? voucherCode).trim().toUpperCase();
    if (!code) return;
    setVoucherCode(code);
    setVoucherError('');
    try {
      const res = await apiClient.post('/vouchers/validate', {
        ma_voucher: code,
        tam_tinh: pricing.subtotal || pricing.roomTotal + pricing.serviceTotal,
        id_khachsan: Number(hotelIdParam),
      });
      setVoucherPreview(res.data?.data || null);
      setShowVoucherDrawer(false);
    } catch (err) {
      setVoucherPreview(null);
      setVoucherError(getErrorMessage(err));
    }
  };

  const handleCopy = (val) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedText(val);
    setTimeout(() => setCopiedText(''), 1800);
  };

  const handleConfirmPayment = async () => {
    setError('');
    if (needInvoice) {
      if (!invoiceForm.ten_cong_ty.trim() || !invoiceForm.ma_so_thue.trim() || !invoiceForm.email_nhan_hd.trim()) {
        setShowInvoiceDrawer(true);
        setError('Vui lòng nhập đầy đủ Tên công ty, Mã số thuế và Email nhận hóa đơn VAT.');
        return;
      }
    }

    setSubmitting(true);
    try {
      let targetBookingId = Number(bookingIdParam);

      // 1. Nếu là đặt phòng mới từ trang Chi tiết -> tạo đơn theo đúng phòng & ngày đã chọn
      if (!isExistingBooking) {
        if (!lockedRoomId) {
          setError('Loại phòng này hiện đã hết phòng trống trong khoảng ngày bạn chọn.');
          setSubmitting(false);
          return;
        }

        const bookingPayload =
          bookingModeParam === 'THEO_GIO'
            ? {
                id_khachsan: Number(hotelIdParam),
                loai_dat_phong: 'THEO_GIO',
                ngay_nhan_phong: checkIn,
                ngay_tra_phong: checkIn,
                gio_nhan_phong: startTimeParam,
                so_gio: hoursParam,
                phong_ids: [lockedRoomId],
                dich_vu: [],
                ma_voucher: voucherPreview?.voucher?.ma_voucher || null,
              }
            : {
                id_khachsan: Number(hotelIdParam),
                loai_dat_phong: 'THEO_DEM',
                ngay_nhan_phong: checkIn,
                ngay_tra_phong: checkOut,
                phong_ids: [lockedRoomId],
                dich_vu: [],
                ma_voucher: voucherPreview?.voucher?.ma_voucher || null,
              };

        const bookingRes = await apiClient.post('/bookings', bookingPayload);
        targetBookingId = bookingRes.data?.data?.id_dondat;
      }

      const payMethodLabel = formatPaymentMethod(payMethod);
      const hotelName = isExistingBooking
        ? existingBooking?.khach_san?.ten_khachsan || 'Khách sạn'
        : hotel?.ten_khachsan || 'Khách sạn';
      const roomName = isExistingBooking
        ? (existingBooking?.phong || []).map((p) => p.ten_loaiphong).filter(Boolean)[0] ||
          'Phòng đã đặt'
        : roomType?.ten_loaiphong || 'Phòng đã đặt';

      // 2a. Thanh toán qua cổng VNPAY Sandbox (tạo URL ký số HMAC-SHA512 có hiệu lực 15 phút)
      if (payMethod === 'VNPAY') {
        const vnpRes = await apiClient.post('/payments/vnpay/create-url', {
          id_dondat: targetBookingId,
        });
        const vnpData = vnpRes.data?.data;

        if (needInvoice) {
          sessionStorage.setItem(
            'smartstay_pending_vat_invoice',
            JSON.stringify({
              bookingId: targetBookingId,
              ten_cong_ty: invoiceForm.ten_cong_ty.trim(),
              ma_so_thue: invoiceForm.ma_so_thue.trim(),
              email_nhan_hd: invoiceForm.email_nhan_hd.trim(),
            })
          );
        } else {
          sessionStorage.removeItem('smartstay_pending_vat_invoice');
        }

        setOnlinePaymentSession({
          bookingId: targetBookingId,
          paymentId: vnpData?.id_thanhtoan,
          payMethod: 'VNPAY',
          payMethodLabel,
          hotelName,
          roomName,
          total: pricing.finalTotal,
          vnpayUrl: vnpData?.payment_url,
        });
        return;
      }

      // 2b. Các phương thức thanh toán khác
      const payRes = await apiClient.post('/payments', {
        id_dondat: targetBookingId,
        phuong_thuc: payMethod,
      });
      const paymentId = payRes.data?.data?.id_thanhtoan;

      // 3a. Thanh toán trực tuyến khác -> mở popup phiên thanh toán 15 phút
      if (payMethod !== 'TIEN_MAT') {
        setOnlinePaymentSession({
          bookingId: targetBookingId,
          paymentId,
          payMethod,
          payMethodLabel,
          hotelName,
          roomName,
          total: pricing.finalTotal,
        });
        return;
      }

      // 3b. Thanh toán tiền mặt tại khách sạn -> hoàn tất ngay
      sessionStorage.removeItem('smartstay_copied_voucher');
      setBookingSuccessModal({
        bookingId: targetBookingId,
        hotelName,
        roomName,
        total: pricing.finalTotal,
        payMethodLabel,
        isCash: true,
        vatIssued: false,
        message: `Đặt phòng #${targetBookingId} thành công! Bạn sẽ thanh toán tiền mặt khi nhận phòng tại khách sạn.`,
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteOnlinePayment = async (session) => {
    setSubmitting(true);
    setError('');
    try {
      await apiClient.post(`/payments/${session.paymentId}/confirm`, {
        trang_thai_tt: 'DA_THANH_TOAN',
      });
      let message = `Thanh toán thành công qua ${session.payMethodLabel} cho đơn đặt phòng #${session.bookingId}!`;
      let vatIssued = false;

      if (needInvoice && session.paymentId) {
        await apiClient.post(`/payments/${session.paymentId}/invoice`, {
          ten_cong_ty: invoiceForm.ten_cong_ty.trim(),
          ma_so_thue: invoiceForm.ma_so_thue.trim(),
          email_nhan_hd: invoiceForm.email_nhan_hd.trim(),
        });
        vatIssued = true;
        message += ' Hóa đơn VAT đã được xuất.';
      }

      sessionStorage.removeItem('smartstay_copied_voucher');
      setOnlinePaymentSession(null);
      setBookingSuccessModal({
        bookingId: session.bookingId,
        hotelName: session.hotelName,
        roomName: session.roomName,
        total: session.total,
        payMethodLabel: session.payMethodLabel,
        isCash: false,
        vatIssued,
        message,
      });
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOnlineSession = async (session, isTimeout = false, options = {}) => {
    setOnlinePaymentSession(null);
    try {
      await apiClient.patch(`/bookings/${session.bookingId}/cancel`);
      toast.warning(
        isTimeout
          ? `Đã hết 15 phút thanh toán — đơn đặt phòng #${session.bookingId} đã tự động hủy.`
          : `Bạn đã rời khỏi phiên thanh toán — đơn đặt phòng #${session.bookingId} đã được hủy.`
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      if (!options.silentRedirect) {
        navigate(`/bookings/${session.bookingId}`, { replace: true });
      }
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <div className="card">Đang tải thông tin thanh toán...</div>
      </div>
    );
  }

  if (!isExistingBooking && (!hotel || !roomType)) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Không tìm thấy thông tin phòng để thanh toán.'}</div>
        <Link to="/" className="btn btn-outline">
          <ArrowLeft size={16} /> Quay lại trang chủ
        </Link>
      </div>
    );
  }

  if (isExistingBooking && !existingBooking) {
    return (
      <div className="container section">
        <div className="alert alert-error">{error || 'Không tìm thấy đơn đặt phòng.'}</div>
        <Link to="/my-bookings" className="btn btn-outline">
          <ArrowLeft size={16} /> Quay lại đơn đặt phòng
        </Link>
      </div>
    );
  }

  const displayHotelName = isExistingBooking
    ? existingBooking.khach_san?.ten_khachsan
    : hotel.ten_khachsan;
  const displayHotelAddress = isExistingBooking
    ? existingBooking.khach_san?.dia_chi
    : `${hotel.dia_chi}, ${hotel.quan_huyen}, ${hotel.tinh_thanh}`;
  const displayRoomName = isExistingBooking
    ? (existingBooking.phong || []).map((p) => p.ten_loaiphong).filter(Boolean)[0] || 'Phòng đã đặt'
    : roomType.ten_loaiphong;
  const displayThumb = isExistingBooking
    ? getRoomThumb(existingBooking.phong?.[0]?.id_loaiphong, existingBooking.id_khachsan)
    : getRoomThumb(roomType.id_loaiphong, hotel.id_khachsan);
  const displayCheckIn = isExistingBooking
    ? formatDateShort(existingBooking.ngay_nhan_phong)
    : formatDateShort(checkIn);
  const displayCheckOut = isExistingBooking
    ? formatDateShort(existingBooking.ngay_tra_phong)
    : formatDateShort(checkOut);
  const transferNote = isExistingBooking
    ? `STAYWITHUS DON${existingBooking.id_dondat}`
    : `STAYWITHUS KS${hotel.id_khachsan}`;

  return (
    <div className="checkout-page-wrap">
      <div className="container" style={{ maxWidth: 1080 }}>
        {/* Thanh điều hướng quay lại */}
        <div className="co-top-nav">
          <button
            type="button"
            className="co-back-btn"
            onClick={() =>
              isExistingBooking
                ? navigate('/my-bookings')
                : navigate(`/hotels/${hotel.id_khachsan}?checkIn=${checkIn}&checkOut=${checkOut}`)
            }
          >
            <ArrowLeft size={17} />
            {isExistingBooking ? 'Quay lại Đơn đặt phòng của tôi' : 'Quay lại chi tiết khách sạn'}
          </button>
          <span className="co-secure-pill">
            <ShieldCheck size={15} /> Thanh toán an toàn · StayWithUs
          </span>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 18 }}>
            {error}
          </div>
        )}

        {/* BỐ CỤC 2 CỘT CHUẨN ẢNH MẪU */}
        <div className="co-grid">
          {/* CỘT TRÁI: Lựa chọn của bạn + Thông tin người đặt + Voucher + Hóa đơn */}
          <div className="co-col">
            {/* 1. Lựa chọn của bạn (Your choice) */}
            <section className="co-card">
              <h2 className="co-card-title">Lựa chọn của bạn</h2>

              <div className="co-hotel-row">
                <img src={displayThumb} alt={displayRoomName} className="co-room-thumb" />
                <div className="co-hotel-meta">
                  <div className="co-meta-line">
                    <Building2 size={14} color="#64748b" />
                    <span>{displayHotelName}</span>
                  </div>
                  <div className="co-room-name">
                    <BedDouble size={15} color="#0f766e" style={{ flexShrink: 0 }} />
                    <span>{displayRoomName}</span>
                  </div>
                  <div className="co-meta-line co-address-truncate">
                    <MapPin size={14} color="#64748b" style={{ flexShrink: 0 }} />
                    <span>{displayHotelAddress}</span>
                  </div>
                </div>
              </div>

              {/* Hộp thời gian lưu trú cố định (chỉ đọc, không cho thay đổi trên trang thanh toán) */}
              {(() => {
                const isHourlyDisplay = isExistingBooking
                  ? existingBooking.loai_dat_phong === 'THEO_GIO'
                  : bookingModeParam === 'THEO_GIO';
                const dispHours = isExistingBooking ? existingBooking.so_gio || 2 : hoursParam;
                const dispStartTime = isExistingBooking
                  ? existingBooking.gio_nhan_phong || '09:00'
                  : startTimeParam;
                const dispEndTime = isExistingBooking
                  ? existingBooking.gio_tra_phong || '11:00'
                  : hourlyEndTime || '11:00';

                return (
                  <div className="co-time-box">
                    <div className="co-duration-tile">
                      <Sparkles size={14} className="co-tile-sparkle" />
                      <Clock size={22} />
                      <strong>
                        {isHourlyDisplay
                          ? `${String(dispHours).padStart(2, '0')} giờ`
                          : `${String(nights).padStart(2, '0')} đêm`}
                      </strong>
                    </div>

                    <div className="co-dates-panel">
                      <div className="co-date-row">
                        <div>
                          <div className="co-date-lbl">Nhận phòng</div>
                          <div className="co-date-val">
                            {isHourlyDisplay ? dispStartTime : '14:00'} &nbsp;•&nbsp; {displayCheckIn}
                          </div>
                        </div>
                      </div>
                      <div className="co-date-row" style={{ marginTop: 10 }}>
                        <div>
                          <div className="co-date-lbl">Trả phòng</div>
                          <div className="co-date-val">
                            {isHourlyDisplay ? dispEndTime : '12:00'} &nbsp;•&nbsp;{' '}
                            {isHourlyDisplay ? displayCheckIn : displayCheckOut}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </section>

            {/* 2. Thông tin người đặt (User information) */}
            <section className="co-card">
              <h2 className="co-card-title">Thông tin khách hàng</h2>
              <div className="co-info-rows">
                <div className="co-info-row">
                  <span className="co-info-lbl">Số điện thoại</span>
                  <span className="co-info-val">
                    {isExistingBooking
                      ? existingBooking.khach_hang?.sdt || user?.sdt || 'Chưa cập nhật'
                      : user?.sdt || 'Chưa cập nhật'}
                  </span>
                </div>
                <div className="co-info-row">
                  <span className="co-info-lbl">Họ và tên</span>
                  {editingName ? (
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        className="input"
                        style={{ padding: '5px 10px', width: 180, fontSize: 13.5 }}
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ padding: '5px 10px' }}
                        onClick={() => setEditingName(false)}
                      >
                        Lưu
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="co-editable-name"
                      onClick={() => setEditingName(true)}
                      title="Chỉnh sửa tên người nhận phòng"
                    >
                      <Pencil size={13} color="#0f766e" />
                      <span>
                        {guestName ||
                          (isExistingBooking ? existingBooking.khach_hang?.ho_ten : user?.ho_ten)}
                      </span>
                    </button>
                  )}
                </div>
                <div className="co-info-row">
                  <span className="co-info-lbl">Email nhận xác nhận</span>
                  <span className="co-info-val" style={{ fontWeight: 500, color: '#475569' }}>
                    {isExistingBooking ? existingBooking.khach_hang?.email : user?.email}
                  </span>
                </div>
              </div>
            </section>

            {/* 3. Mã ưu đãi (Coupon) */}
            <section className="co-card co-collapsible">
              <button
                type="button"
                className="co-collapse-head"
                onClick={() => !isExistingBooking && setShowVoucherDrawer((v) => !v)}
                disabled={isExistingBooking}
              >
                <span className="co-card-title" style={{ marginBottom: 0 }}>
                  Mã ưu đãi (Voucher)
                </span>
                <span className="co-action-accent">
                  {isExistingBooking ? (
                    existingBooking.khuyen_mai?.ma_voucher || 'Không áp dụng'
                  ) : voucherPreview ? (
                    <>
                      {voucherPreview.voucher?.ma_voucher} (-{formatCurrency(voucherPreview.so_tien_giam)})
                    </>
                  ) : (
                    <>
                      Chọn mã ưu đãi{activeVouchers.length > 0 ? ` (${activeVouchers.length})` : ''}{' '}
                      {showVoucherDrawer ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </>
                  )}
                </span>
              </button>

              {!isExistingBooking && showVoucherDrawer && (
                <div className="co-collapse-body">
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="input"
                      placeholder="Nhập mã giảm giá (VD: WELCOME10)"
                      value={voucherCode}
                      onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleApplyVoucher()}
                    >
                      <Tag size={14} /> Áp dụng
                    </button>
                  </div>
                  {voucherError && (
                    <div style={{ color: '#dc2626', fontSize: 12.5, marginTop: 6 }}>{voucherError}</div>
                  )}
                  {voucherPreview && (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: 8,
                        fontSize: 13,
                        color: '#0f766e',
                      }}
                    >
                      <span>
                        <CheckCircle2 size={14} style={{ verticalAlign: -2, marginRight: 4 }} />
                        Đã áp dụng <strong>{voucherPreview.voucher?.ma_voucher}</strong>
                      </span>
                      <button
                        type="button"
                        className="co-link-btn"
                        onClick={() => {
                          setVoucherPreview(null);
                          setVoucherCode('');
                        }}
                      >
                        Gỡ mã
                      </button>
                    </div>
                  )}

                  {activeVouchers.length > 0 ? (
                    <div className="co-voucher-list">
                      <div className="co-voucher-list-head">
                        <span>Mã ưu đãi có sẵn ({activeVouchers.length})</span>
                        {activeVouchers.length > 4 && (
                          <button
                            type="button"
                            className="co-link-btn"
                            onClick={() => setShowAllVouchers((v) => !v)}
                          >
                            {showAllVouchers ? 'Thu gọn' : `Xem tất cả (${activeVouchers.length})`}
                          </button>
                        )}
                      </div>
                      <div className="co-voucher-grid">
                        {(showAllVouchers ? activeVouchers : activeVouchers.slice(0, 4)).map((v) => {
                          const isApplied =
                            voucherPreview?.voucher?.ma_voucher?.toUpperCase() ===
                            String(v.ma_voucher || '').toUpperCase();
                          return (
                            <button
                              key={v.id_khuyenmai}
                              type="button"
                              className={`co-voucher-chip ${isApplied ? 'active' : ''}`}
                              onClick={() => handleApplyVoucher(v.ma_voucher)}
                            >
                              <div className="co-voucher-chip-info">
                                <div className="co-voucher-chip-top">
                                  <strong>{v.ma_voucher}</strong>
                                  <span className="co-voucher-scope">
                                    {v.id_khachsan ? 'Khách sạn' : 'Toàn sàn'}
                                  </span>
                                </div>
                                <div className="co-voucher-chip-desc">
                                  {v.loai_giamgia === 'PHAN_TRAM'
                                    ? `Giảm ${v.gia_tri_giam}%`
                                    : `Giảm ${formatCurrency(v.gia_tri_giam)}`}
                                  {v.ngay_ketthuc ? ` · HSD ${formatDateShort(v.ngay_ketthuc)}` : ''}
                                </div>
                              </div>
                              <span className="co-voucher-chip-cta">
                                {isApplied ? 'Đang dùng' : 'Chọn'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 10 }}>
                      Hiện chưa có mã ưu đãi khả dụng cho khách sạn này. Bạn vẫn có thể nhập mã riêng ở ô phía trên.
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* 4. Yêu cầu xuất hóa đơn VAT (Service fee invoice request) */}
            <section className="co-card co-collapsible">
              <button
                type="button"
                className="co-collapse-head"
                onClick={() => setShowInvoiceDrawer((v) => !v)}
              >
                <span className="co-card-title" style={{ marginBottom: 0 }}>
                  Yêu cầu xuất hóa đơn VAT
                </span>
                <span style={{ color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  {needInvoice && <span className="badge badge-success">Có VAT</span>}
                  {showInvoiceDrawer ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </span>
              </button>

              {showInvoiceDrawer && (
                <div className="co-collapse-body">
                  <label className="co-vat-toggle">
                    <input
                      type="checkbox"
                      checked={needInvoice}
                      onChange={(e) => setNeedInvoice(e.target.checked)}
                    />
                    <FileText size={15} color="#0f766e" />
                    <span>Xuất hóa đơn điện tử VAT sau khi thanh toán</span>
                  </label>

                  {needInvoice && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
                      <div className="field">
                        <label>Tên công ty / đơn vị</label>
                        <input
                          className="input"
                          value={invoiceForm.ten_cong_ty}
                          onChange={(e) =>
                            setInvoiceForm({ ...invoiceForm, ten_cong_ty: e.target.value })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Mã số thuế</label>
                        <input
                          className="input"
                          value={invoiceForm.ma_so_thue}
                          onChange={(e) =>
                            setInvoiceForm({ ...invoiceForm, ma_so_thue: e.target.value })
                          }
                        />
                      </div>
                      <div className="field">
                        <label>Email nhận hóa đơn</label>
                        <input
                          type="email"
                          className="input"
                          value={invoiceForm.email_nhan_hd}
                          onChange={(e) =>
                            setInvoiceForm({ ...invoiceForm, email_nhan_hd: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
            {/* 5. Chọn phương thức thanh toán (đặt ở cột rộng để hiển thị thoáng dạng lưới ngang) */}
            <section className="co-card">
              <h2 className="co-card-title">Chọn phương thức thanh toán</h2>

              <div className="co-pay-grid">
                {PAYMENT_OPTIONS.map((opt) => {
                  const selected = payMethod === opt.id;
                  return (
                    <label key={opt.id} className={`co-pay-item ${selected ? 'selected' : ''}`}>
                      <div className="co-pay-radio-row">
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={opt.id}
                          checked={selected}
                          onChange={() => setPayMethod(opt.id)}
                        />
                        <span className="co-radio-circle" />
                        <span
                          className="co-pay-icon-badge"
                          style={{ background: opt.badgeBg }}
                        >
                          {opt.id === 'CHUYEN_KHOAN' ? (
                            <QrCode size={14} />
                          ) : opt.id === 'TIEN_MAT' ? (
                            <Landmark size={14} />
                          ) : opt.id === 'THE_TIN_DUNG' ? (
                            <CreditCard size={14} />
                          ) : (
                            <Wallet size={14} />
                          )}
                        </span>
                        <span className="co-pay-label">{opt.label}</span>
                      </div>

                      {opt.promo && <div className="co-pay-promo-box">{opt.promo}</div>}
                      {opt.desc && <div className="co-pay-sub-text">{opt.desc}</div>}
                      {opt.note && (
                        <div className="co-pay-note-line">
                          <Info size={13} style={{ flexShrink: 0 }} /> <span>{opt.note}</span>
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>

              {/* Khung quét mã VietQR cho Chuyển khoản / MoMo */}
              {['CHUYEN_KHOAN', 'MOMO'].includes(payMethod) && (
                <div className="co-inline-qr">
                  <img
                    src="/payment-qr.png"
                    alt="Mã QR thanh toán StayWithUs"
                    className="co-inline-qr-img"
                  />
                  <div className="co-inline-qr-info">
                    <div className="co-qr-bank">
                      Quét mã thanh toán · Sacombank Napas 247 / VietQR
                    </div>
                    <div>
                      Chủ tài khoản: <strong>TRAN HOA NAM</strong>
                    </div>
                    <div className="co-qr-copy-row">
                      <span>
                        Số tài khoản: <code>060259439178</code>
                      </span>
                      <button
                        type="button"
                        className="co-copy-mini"
                        onClick={() => handleCopy('060259439178')}
                        title="Sao chép số tài khoản"
                      >
                        {copiedText === '060259439178' ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    </div>
                    <div className="co-qr-copy-row">
                      <span>
                        Nội dung chuyển khoản: <code>{transferNote}</code>
                      </span>
                      <button
                        type="button"
                        className="co-copy-mini"
                        onClick={() => handleCopy(transferNote)}
                        title="Sao chép nội dung"
                      >
                        {copiedText === transferNote ? <Check size={12} /> : <Copy size={12} />}
                      </button>
                    </div>
                    <div className="co-qr-amount">
                      Số tiền cần thanh toán: {formatCurrency(pricing.finalTotal)}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* CỘT PHẢI (STICKY): Chi tiết thanh toán + Chính sách & Nút Thanh toán */}
          <div className="co-col co-col-sticky">
            {/* 1. Chi tiết thanh toán */}
            <section className="co-card">
              <h2 className="co-card-title">Chi tiết thanh toán</h2>
              {(() => {
                const isHourlyPay = isExistingBooking
                  ? existingBooking.loai_dat_phong === 'THEO_GIO'
                  : bookingModeParam === 'THEO_GIO';
                const roomCount = isExistingBooking ? existingBooking.phong?.length || 1 : 1;
                const stayUnitText = isHourlyPay
                  ? `${isExistingBooking ? existingBooking.so_gio || 2 : hoursParam} giờ`
                  : `${nights} đêm`;
                const roomRateTooltip = `${roomCount} phòng × ${stayUnitText}`;

                return (
                  <div className="co-price-rows">
                    <div className="co-price-row">
                      <span className="co-price-lbl" title={roomRateTooltip}>
                        <span>Giá phòng</span>
                        <Info size={14} color="#0f766e" />
                      </span>
                      <div className="co-price-right">
                        {pricing.origRoomTotal > pricing.roomTotal && (
                          <span className="co-price-strike">
                            {formatCurrency(pricing.origRoomTotal)}
                          </span>
                        )}
                        <strong>{formatCurrency(pricing.roomTotal)}</strong>
                      </div>
                    </div>

                    <div className="co-price-row">
                      <span
                        className="co-price-lbl"
                        title="Phí dịch vụ bổ sung bạn đã chọn thêm cho kỳ lưu trú"
                      >
                        <span>Phí dịch vụ</span>
                        <Info size={14} color="#0f766e" />
                      </span>
                      <div className="co-price-right">
                        <strong>+{formatCurrency(pricing.serviceTotal)}</strong>
                      </div>
                    </div>

                    {pricing.discount > 0 && (
                      <div className="co-price-row">
                        <span className="co-price-lbl" style={{ color: '#16a34a' }}>
                          <span>Giảm giá ưu đãi</span>
                        </span>
                        <div className="co-price-right">
                          <strong style={{ color: '#16a34a' }}>
                            -{formatCurrency(pricing.discount)}
                          </strong>
                        </div>
                      </div>
                    )}

                    <div className="co-price-divider" />

                    <div className="co-price-total-row">
                      <span style={{ fontWeight: 500, color: '#334155' }}>Tổng thanh toán</span>
                      <strong>{formatCurrency(pricing.finalTotal)}</strong>
                    </div>
                  </div>
                );
              })()}

              {/* Thanh hành động cuối: Nút Thanh toán + Chính sách hủy phòng */}
              <div className="co-bottom-bar">
                <button
                  type="button"
                  className="btn btn-primary co-pay-submit-btn"
                  disabled={submitting || (!isExistingBooking && !lockedRoomId)}
                  onClick={handleConfirmPayment}
                >
                  {submitting
                    ? 'Đang xử lý...'
                    : payMethod === 'TIEN_MAT'
                    ? 'Xác nhận đặt phòng'
                    : 'Thanh toán ngay'}
                </button>
                <button
                  type="button"
                  className="co-policy-link"
                  onClick={() => setShowPolicyModal(true)}
                >
                  Chính sách hủy phòng
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Modal Chính sách hủy phòng (Qua đêm: trước 20:00 | Theo giờ: trước 1h nhận phòng) */}
      <CancellationPolicyModal
        open={showPolicyModal}
        onClose={() => setShowPolicyModal(false)}
        bookingMode={
          isExistingBooking
            ? existingBooking.loai_dat_phong === 'THEO_GIO'
              ? 'THEO_GIO'
              : 'THEO_DEM'
            : bookingModeParam
        }
        checkInDate={
          isExistingBooking
            ? String(existingBooking.ngay_nhan_phong || '').slice(0, 10)
            : checkIn
        }
        startTime={
          isExistingBooking ? existingBooking.gio_nhan_phong || '14:00' : startTimeParam
        }
        policy={hotel?.chinh_sach}
      />

      {/* Popup phiên thanh toán online có hiệu lực 15 phút */}
      <OnlinePaymentModal
        session={onlinePaymentSession}
        processing={submitting}
        onConfirmPaid={handleCompleteOnlinePayment}
        onCancelExit={(sess, opts) => handleCancelOnlineSession(sess, false, opts)}
        onTimeoutCancel={(sess) => handleCancelOnlineSession(sess, true)}
      />

      {/* Popup thông báo Đặt phòng thành công */}
      {bookingSuccessModal && (
        <div className="modal-backdrop">
          <div
            className="modal-box co-success-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="co-success-icon">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="co-success-title">Đặt phòng thành công!</h3>
            <p className="co-success-sub">
              {bookingSuccessModal.isCash
                ? `Đơn #${bookingSuccessModal.bookingId} đã được ghi nhận. Bạn sẽ thanh toán trực tiếp khi nhận phòng.`
                : `Đơn #${bookingSuccessModal.bookingId} đã được thanh toán và xác nhận giữ phòng ngay lập tức.`}
              {bookingSuccessModal.vatIssued ? ' Hóa đơn VAT đã được gửi về email của bạn.' : ''}
            </p>

            <div className="co-success-summary">
              <div className="co-success-row">
                <span>Mã đơn đặt phòng</span>
                <strong>#{bookingSuccessModal.bookingId}</strong>
              </div>
              <div className="co-success-row">
                <span>Khách sạn</span>
                <strong>{bookingSuccessModal.hotelName}</strong>
              </div>
              <div className="co-success-row">
                <span>Loại phòng</span>
                <strong>{bookingSuccessModal.roomName}</strong>
              </div>
              <div className="co-success-row">
                <span>Phương thức</span>
                <strong>{bookingSuccessModal.payMethodLabel}</strong>
              </div>
              <div className="co-success-row co-success-row-total">
                <span>Tổng thanh toán</span>
                <strong>{formatCurrency(bookingSuccessModal.total)}</strong>
              </div>
            </div>

            <div className="co-success-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => navigate('/')}
              >
                Quay về trang chủ
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  navigate(`/bookings/${bookingSuccessModal.bookingId}`, {
                    state: { paymentSuccess: bookingSuccessModal.message },
                  })
                }
              >
                Xem chi tiết đơn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

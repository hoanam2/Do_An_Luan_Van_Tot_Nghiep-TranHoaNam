import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  FileText,
  Info,
  PauseCircle,
  PlayCircle,
  PowerOff,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { formatCurrency, formatPropertyType, getStatusBadge } from '../../shared/utils/format';

/**
 * Tab Hợp đồng hợp tác giữa StayWithUs và Nhà cung cấp (Vendor).
 * - Hiển thị văn bản hợp đồng điện tử đầy đủ thông tin 2 bên & 5 điều khoản.
 * - Cho phép Tạm ngưng dịch vụ (ẩn khách sạn tạm thời, có thể mở lại) hoặc Chấm dứt hợp tác.
 * - Kiểm tra bắt buộc thanh toán hết hóa đơn/đơn chưa thanh toán trước khi chấm dứt,
 *   nhưng bảo lưu toàn bộ đơn đang có để khách sạn tự tiếp tục cung cấp dịch vụ.
 */
export default function VendorContractTab({
  vendorProfile,
  hotels = [],
  bookings = [],
  overview,
  onReload,
  onGoBookings,
}) {
  const [pauseModalOpen, setPauseModalOpen] = useState(false);
  const [terminateModalOpen, setTerminateModalOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  if (!vendorProfile) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
        Chưa tìm thấy thông tin hợp đồng nhà cung cấp.
      </div>
    );
  }

  const status = String(vendorProfile.trang_thai_duyet || '').toUpperCase();
  const isActive = status === 'DA_DUYET';
  const isPaused = status === 'TAM_NGUNG';

  // Đếm hóa đơn/đơn chưa thanh toán (bắt buộc thanh toán xong trước khi chấm dứt hợp tác)
  const unpaidBookings = bookings.filter(
    (b) =>
      ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN', 'HOAN_THANH'].includes(b.trang_thai_don) &&
      b.trang_thai_thanh_toan !== 'DA_THANH_TOAN'
  );
  const unpaidTotal = unpaidBookings.reduce((sum, b) => sum + Number(b.tong_tien || 0), 0);

  // Đếm giao dịch chờ hoàn tiền
  const pendingRefundBookings = bookings.filter((b) => b.can_hoan_tien);

  // Đếm các đơn đang có (KHÔNG bị xóa khi tạm ngưng / chấm dứt — khách sạn tiếp tục tự cung cấp)
  const ongoingBookings = bookings.filter((b) =>
    ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN'].includes(b.trang_thai_don)
  );

  const canTerminateNow = unpaidBookings.length === 0 && pendingRefundBookings.length === 0;
  const contractCode = `HD-SWU-${String(vendorProfile.id_ncc).padStart(4, '0')}`;

  const handlePauseService = async () => {
    setSubmitting(true);
    setErrMsg('');
    try {
      const res = await apiClient.post('/vendors/me/pause', {
        ly_do: reason.trim() || undefined,
      });
      toast.success(
        res.data?.message || 'Đã tạm ngưng nhận đặt phòng mới. Bạn có thể mở lại bất cứ lúc nào.'
      );
      setPauseModalOpen(false);
      setReason('');
      await onReload?.();
    } catch (err) {
      setErrMsg(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResumeService = async () => {
    setSubmitting(true);
    try {
      const res = await apiClient.post('/vendors/me/resume');
      toast.success(res.data?.message || 'Đã mở lại dịch vụ nhận đặt phòng thành công!');
      await onReload?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmTerminate = async () => {
    setSubmitting(true);
    setErrMsg('');
    try {
      const res = await apiClient.post('/vendors/me/terminate', {
        ly_do: reason.trim() || undefined,
      });
      toast.success(res.data?.message || 'Đã chấm dứt hợp tác với StayWithUs.');
      setTerminateModalOpen(false);
      setReason('');
      await onReload?.();
    } catch (err) {
      setErrMsg(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const bannerTheme = isActive
    ? {
        border: '#bbf7d0',
        bg: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 60%)',
        pillBg: '#dcfce7',
        pillColor: '#166534',
        icon: <CheckCircle2 size={15} />,
        label: 'Hợp đồng đang hiệu lực — Đang nhận đặt phòng',
      }
    : isPaused
      ? {
          border: '#fde68a',
          bg: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 60%)',
          pillBg: '#fef3c7',
          pillColor: '#92400e',
          icon: <PauseCircle size={15} />,
          label: 'Đang tạm ngưng dịch vụ — Tạm ngừng nhận đơn mới',
        }
      : {
          border: '#fecaca',
          bg: 'linear-gradient(135deg, #fef2f2 0%, #ffffff 60%)',
          pillBg: '#fee2e2',
          pillColor: '#991b1b',
          icon: <PowerOff size={15} />,
          label: 'Đã chấm dứt hợp tác với StayWithUs',
        };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* 1. VĂN BẢN HỢP ĐỒNG HỢP TÁC ĐIỆN TỬ (HIỂN THỊ TRƯỚC) */}
      <div className="card" style={{ padding: '28px 32px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 800,
                padding: '5px 12px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                background: bannerTheme.pillBg,
                color: bannerTheme.pillColor,
              }}
            >
              {bannerTheme.icon} {bannerTheme.label}
            </span>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                padding: '5px 10px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                background: '#eff6ff',
                color: '#1d4ed8',
              }}
            >
              Số HĐ: {contractCode}
            </span>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                padding: '5px 10px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                background: '#ffedd5',
                color: '#c2410c',
              }}
            >
              Chiết khấu sàn: {vendorProfile.ty_le_chiet_khau}%
            </span>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => window.print()}
          >
            <Printer size={14} /> In hợp đồng
          </button>
        </div>

        <div
          style={{
            textAlign: 'center',
            borderBottom: '2px solid #e2e8f0',
            paddingBottom: 18,
            marginBottom: 22,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 0.4, color: '#334155' }}>
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
          </div>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
            Độc lập – Tự do – Hạnh phúc
          </div>
          <div
            style={{
              width: 140,
              height: 1.5,
              background: '#cbd5e1',
              margin: '10px auto 14px',
            }}
          />
          <h3
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: '#0f172a',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <FileText size={20} color="#2563eb" />
            HỢP ĐỒNG HỢP TÁC CUNG CẤP DỊCH VỤ LƯU TRÚ
          </h3>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            Số hợp đồng: <strong>{contractCode}</strong> · Hình thức: Hợp đồng điện tử xác lập
            trên nền tảng StayWithUs
          </div>
        </div>

        {/* Thông tin 2 bên */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: 16,
            marginBottom: 22,
          }}
        >
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: 16,
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: '#1d4ed8',
                marginBottom: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <ShieldCheck size={16} /> BÊN A: NỀN TẢNG STAYWITHUS
            </div>
            <div style={{ fontSize: 13.5, display: 'grid', gap: 5, color: '#334155' }}>
              <div>
                Đơn vị vận hành: <strong>Hệ thống Đặt phòng Trực tuyến StayWithUs</strong>
              </div>
              <div>
                Vai trò: Sàn thương mại điện tử trung gian kết nối khách lưu trú & đối soát thanh
                toán.
              </div>
              <div>
                Hỗ trợ đối tác: <strong>partner@staywithus.vn</strong>
              </div>
            </div>
          </div>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: 16,
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: '#0f766e',
                marginBottom: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Building2 size={16} /> BÊN B: NHÀ CUNG CẤP LƯU TRÚ
            </div>
            <div style={{ fontSize: 13.5, display: 'grid', gap: 5, color: '#334155' }}>
              <div>
                Doanh nghiệp: <strong>{vendorProfile.ten_doanh_nghiep}</strong>
              </div>
              <div>
                Mã số thuế: <strong>{vendorProfile.ma_so_thue}</strong>
              </div>
              <div>
                Tài khoản quyết toán: <strong>{vendorProfile.so_tai_khoan}</strong>
              </div>
              {vendorProfile.nguoi_dung && (
                <div>
                  Người đại diện: <strong>{vendorProfile.nguoi_dung.ho_ten}</strong> (
                  {vendorProfile.nguoi_dung.email}
                  {vendorProfile.nguoi_dung.sdt ? ` · ${vendorProfile.nguoi_dung.sdt}` : ''})
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Danh sách cơ sở lưu trú thuộc phạm vi hợp đồng */}
        <div style={{ marginBottom: 22 }}>
          <h4 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>
            Danh sách cơ sở lưu trú thuộc phạm vi hợp đồng ({hotels.length})
          </h4>
          {hotels.length === 0 ? (
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
              Chưa có khách sạn nào được đăng ký dưới hợp đồng này.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="table" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th>Mã KS</th>
                    <th>Tên cơ sở lưu trú</th>
                    <th>Loại hình</th>
                    <th>Địa chỉ</th>
                    <th>Trạng thái hiển thị</th>
                  </tr>
                </thead>
                <tbody>
                  {hotels.map((h) => {
                    const st = getStatusBadge(h.trang_thai_duyet);
                    return (
                      <tr key={h.id_khachsan}>
                        <td>
                          <strong>#{h.id_khachsan}</strong>
                        </td>
                        <td style={{ fontWeight: 700 }}>{h.ten_khachsan}</td>
                        <td>{formatPropertyType(h.loai_hinh)}</td>
                        <td>{h.dia_chi}</td>
                        <td>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Các điều khoản hợp đồng */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14, color: '#334155', lineHeight: 1.7 }}>
          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
              Điều 1. Phạm vi hợp tác & Niêm yết dịch vụ
            </h4>
            <p style={{ margin: 0 }}>
              Bên A cung cấp hạ tầng niêm yết, tìm kiếm thông minh, tiếp nhận đơn đặt phòng theo đêm
              và theo giờ, cũng như cổng thanh toán trực tuyến. Bên B cam kết cung cấp thông tin
              phòng, giá niêm yết, chính sách nhận/trả phòng và chính sách hủy phòng chính xác, minh
              bạch.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
              Điều 2. Phí hoa hồng sàn & Đối soát tài chính
            </h4>
            <p style={{ margin: 0 }}>
              Mức phí hoa hồng hiện hành áp dụng cho các đơn đặt phòng phát sinh qua nền tảng là{' '}
              <strong>{vendorProfile.ty_le_chiet_khau}%</strong> trên tổng giá trị đơn hợp lệ. Mọi
              điều chỉnh tỷ lệ chiết khấu đều phải thông qua cơ chế đề xuất và xác nhận đồng thuận 2
              chiều giữa Bên A và Bên B, chỉ có hiệu lực với các đơn phát sinh sau thời điểm xác
              nhận. Tổng doanh thu lũy kế hiện tại:{' '}
              <strong>{formatCurrency(overview?.don_dat_phong?.tong_doanh_thu || 0)}</strong>.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
              Điều 3. Tạm ngưng dịch vụ nhận đặt phòng
            </h4>
            <p style={{ margin: 0 }}>
              Khi có nhu cầu bảo trì, nghỉ lễ hoặc tạm ngừng kinh doanh, Bên B có quyền chủ động
              chọn <strong>Tạm ngưng dịch vụ</strong>. Toàn bộ cơ sở lưu trú của Bên B sẽ tạm ẩn
              khỏi hệ thống tìm kiếm để không phát sinh đơn mới; các đơn đã đặt trước đó vẫn giữ
              nguyên để Bên B phục vụ. Bên B có thể bấm <strong>Mở lại dịch vụ</strong> bất cứ lúc
              nào mà không cần ký lại hợp đồng.
            </p>
          </div>

          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
              Điều 4. Chấm dứt hợp tác, Nghĩa vụ thanh toán & Bảo lưu đơn đặt phòng
            </h4>
            <ul style={{ margin: '4px 0 0', paddingLeft: 20, display: 'grid', gap: 5 }}>
              <li>
                <strong>Nghĩa vụ thanh toán bắt buộc:</strong> Trước khi chấm dứt hợp tác, toàn bộ{' '}
                <strong>hóa đơn / đơn đặt phòng chưa thanh toán</strong> và các giao dịch chờ hoàn
                tiền (nếu có) phải được thanh toán và đối soát hoàn tất 100%.
              </li>
              <li>
                <strong>Ngừng nhận đơn mới:</strong> Ngay khi xác nhận chấm dứt hợp tác, toàn bộ
                khách sạn của Bên B được gỡ/ẩn khỏi sàn StayWithUs.
              </li>
              <li>
                <strong>Bảo lưu các đơn đang có:</strong> Các đơn đặt phòng đã phát sinh và đang
                trong quá trình thực hiện tại thời điểm chấm dứt <strong>không bị xóa hay biến mất</strong>;
                Bên B có trách nhiệm tiếp tục tự cung cấp dịch vụ lưu trú, check-in và trả phòng cho
                khách hàng đúng cam kết cho đến khi hoàn tất.
              </li>
            </ul>
          </div>

          <div>
            <h4 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
              Điều 5. Hiệu lực hợp đồng
            </h4>
            <p style={{ margin: 0 }}>
              Hợp đồng có hiệu lực kể từ thời điểm hồ sơ Nhà cung cấp của Bên B được Quản trị viên
              StayWithUs phê duyệt và duy trì hiệu lực cho đến khi một trong hai bên thực hiện thủ
              tục chấm dứt hợp tác theo Điều 4.
            </p>
          </div>
        </div>
      </div>

      {/* 2. QUẢN LÝ TRẠNG THÁI DỊCH VỤ & THAO TÁC TẠM NGƯNG / CHẤM DỨT HỢP TÁC (Ở DƯỚI) */}
      <div
        className="card"
        style={{
          border: `1.5px solid ${bannerTheme.border}`,
          background: bannerTheme.bg,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
              Quản lý trạng thái dịch vụ &amp; Hợp tác
            </h3>
            <p style={{ fontSize: 13.5, color: '#475569', marginTop: 4, marginBottom: 0 }}>
              Kiểm tra điều kiện thanh toán trước khi tạm ngưng nhận đặt phòng hoặc chấm dứt hợp tác.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {isActive && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{
                  borderColor: '#d97706',
                  color: '#b45309',
                  background: '#fffbeb',
                }}
                onClick={() => {
                  setErrMsg('');
                  setReason('');
                  setPauseModalOpen(true);
                }}
              >
                <PauseCircle size={14} /> Tạm ngưng dịch vụ
              </button>
            )}

            {isPaused && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={submitting}
                onClick={handleResumeService}
              >
                <PlayCircle size={14} /> {submitting ? 'Đang mở lại...' : 'Mở lại dịch vụ'}
              </button>
            )}

            {(isActive || isPaused) && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  setErrMsg('');
                  setReason('');
                  setTerminateModalOpen(true);
                }}
              >
                <PowerOff size={14} /> Chấm dứt hợp tác
              </button>
            )}
          </div>
        </div>

        {/* Checklist điều kiện thanh toán & bảo lưu đơn hàng */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 12,
          }}
        >
          <div
            style={{
              background: unpaidBookings.length > 0 ? '#fef2f2' : '#ffffff',
              border: `1px solid ${unpaidBookings.length > 0 ? '#fca5a5' : '#e2e8f0'}`,
              borderRadius: 12,
              padding: '12px 14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
                Hóa đơn / Đơn chưa thanh toán
              </span>
              <span
                className={`badge ${unpaidBookings.length > 0 ? 'badge-danger' : 'badge-success'}`}
              >
                {unpaidBookings.length > 0 ? `${unpaidBookings.length} chưa TT` : 'Đã hoàn tất'}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 6, lineHeight: 1.5 }}>
              {unpaidBookings.length > 0 ? (
                <>
                  Tổng giá trị <strong>{formatCurrency(unpaidTotal)}</strong> cần được thanh toán
                  trước khi chấm dứt hợp tác.{' '}
                  {onGoBookings && (
                    <button
                      type="button"
                      onClick={() => onGoBookings('')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#dc2626',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Xử lý thanh toán ngay
                    </button>
                  )}
                </>
              ) : (
                'Tất cả hóa đơn và đơn đặt phòng hợp lệ đã được thanh toán đầy đủ.'
              )}
            </div>
          </div>

          <div
            style={{
              background: pendingRefundBookings.length > 0 ? '#fffbeb' : '#ffffff',
              border: `1px solid ${pendingRefundBookings.length > 0 ? '#fcd34d' : '#e2e8f0'}`,
              borderRadius: 12,
              padding: '12px 14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
                Giao dịch chờ hoàn tiền
              </span>
              <span
                className={`badge ${pendingRefundBookings.length > 0 ? 'badge-warn' : 'badge-success'}`}
              >
                {pendingRefundBookings.length > 0
                  ? `${pendingRefundBookings.length} chờ hoàn`
                  : 'Đã đối soát'}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 6, lineHeight: 1.5 }}>
              {pendingRefundBookings.length > 0 ? (
                <>
                  Cần xác nhận hoàn tiền các đơn đã hủy/từ chối trước khi chấm dứt hợp tác.{' '}
                  {onGoBookings && (
                    <button
                      type="button"
                      onClick={() => onGoBookings('CAN_HOAN_TIEN')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: '#b45309',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Xem đơn chờ hoàn tiền
                    </button>
                  )}
                </>
              ) : (
                'Không có giao dịch nào đang chờ hoàn tiền cho khách hàng.'
              )}
            </div>
          </div>

          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: 12,
              padding: '12px 14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 700, color: '#334155' }}>
                Đơn đang có (Được bảo lưu)
              </span>
              <span className="badge badge-info">{ongoingBookings.length} đơn đang xử lý</span>
            </div>
            <div style={{ fontSize: 12.5, color: '#475569', marginTop: 6, lineHeight: 1.5 }}>
              <Info size={13} style={{ verticalAlign: '-2px', marginRight: 4, color: '#2563eb' }} />
              Khi tạm ngưng hoặc chấm dứt, các đơn này <strong>không bị biến mất</strong> mà vẫn giữ
              nguyên để khách sạn tiếp tục tự cung cấp dịch vụ.
            </div>
          </div>
        </div>
      </div>

      {/* MODAL TẠM NGƯNG DỊCH VỤ */}
      {pauseModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => !submitting && setPauseModalOpen(false)}
          style={{ zIndex: 1200 }}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 500, width: '92%', padding: 24 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: '#b45309',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <PauseCircle size={20} /> Tạm ngưng nhận đặt phòng
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setPauseModalOpen(false)}
                disabled={submitting}
              >
                <X size={15} />
              </button>
            </div>

            <ul
              style={{
                paddingLeft: 20,
                fontSize: 13.5,
                color: '#475569',
                display: 'grid',
                gap: 6,
                marginBottom: 14,
              }}
            >
              <li>
                Toàn bộ khách sạn của bạn sẽ <strong>tạm ẩn khỏi trang tìm kiếm</strong> để ngừng
                nhận đơn đặt phòng mới.
              </li>
              <li>
                <strong>{ongoingBookings.length} đơn đặt phòng hiện có</strong> vẫn giữ nguyên để
                khách sạn tiếp tục phục vụ bình thường.
              </li>
              <li>
                Hợp đồng vẫn còn hiệu lực — bạn có thể bấm <strong>Mở lại dịch vụ</strong> bất cứ
                lúc nào.
              </li>
            </ul>

            <div className="field" style={{ marginBottom: 14 }}>
              <label>Ghi chú lý do tạm ngưng (tùy chọn)</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="VD: Bảo trì cơ sở, tạm nghỉ lễ..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={submitting}
              />
            </div>

            {errMsg && (
              <div className="alert alert-error" style={{ marginBottom: 14 }}>
                {errMsg}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setPauseModalOpen(false)}
                disabled={submitting}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ background: '#d97706', borderColor: '#d97706' }}
                onClick={handlePauseService}
                disabled={submitting}
              >
                {submitting ? 'Đang xử lý...' : 'Xác nhận tạm ngưng'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CHẤM DỨT HỢP TÁC */}
      {terminateModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => !submitting && setTerminateModalOpen(false)}
          style={{ zIndex: 1200 }}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 520, width: '92%', padding: 24 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <h3
                style={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertTriangle size={20} /> Xác nhận chấm dứt hợp tác
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setTerminateModalOpen(false)}
                disabled={submitting}
              >
                <X size={15} />
              </button>
            </div>

            {!canTerminateNow ? (
              <div className="alert alert-error" style={{ marginBottom: 14, lineHeight: 1.6 }}>
                <strong>Chưa đủ điều kiện chấm dứt hợp tác:</strong>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  {unpaidBookings.length > 0 && (
                    <li>
                      Còn <strong>{unpaidBookings.length} hóa đơn / đơn chưa thanh toán</strong> (
                      {formatCurrency(unpaidTotal)}). Vui lòng hoàn tất thanh toán trước.
                    </li>
                  )}
                  {pendingRefundBookings.length > 0 && (
                    <li>
                      Còn <strong>{pendingRefundBookings.length} giao dịch chờ hoàn tiền</strong>{' '}
                      cho khách hàng.
                    </li>
                  )}
                </ul>
              </div>
            ) : (
              <ul
                style={{
                  paddingLeft: 20,
                  fontSize: 13.5,
                  color: '#475569',
                  display: 'grid',
                  gap: 6,
                  marginBottom: 14,
                }}
              >
                <li>
                  Toàn bộ khách sạn của bạn sẽ <strong>lập tức bị ẩn khỏi StayWithUs</strong> để
                  ngừng nhận đơn mới.
                </li>
                <li>
                  {ongoingBookings.length > 0 ? (
                    <>
                      <strong>{ongoingBookings.length} đơn đặt phòng đang có</strong> sẽ{' '}
                      <strong>không bị biến mất</strong> — khách sạn tiếp tục tự cung cấp dịch vụ
                      và hoàn tất trả phòng cho khách.
                    </>
                  ) : (
                    'Toàn bộ lịch sử doanh thu, hoa hồng và hóa đơn cũ vẫn được lưu giữ để đối soát.'
                  )}
                </li>
                <li>
                  Sau khi chấm dứt hợp tác, bạn không thể tự mở lại mà cần liên hệ quản trị viên nếu
                  muốn hợp tác trở lại.
                </li>
              </ul>
            )}

            {canTerminateNow && (
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Lý do chấm dứt hợp tác (tùy chọn)</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="VD: Chuyển đổi mô hình kinh doanh, ngừng vận hành cơ sở..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  disabled={submitting}
                />
              </div>
            )}

            {errMsg && (
              <div className="alert alert-error" style={{ marginBottom: 14 }}>
                {errMsg}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setTerminateModalOpen(false)}
                disabled={submitting}
              >
                Đóng
              </button>
              {!canTerminateNow && onGoBookings ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setTerminateModalOpen(false);
                    onGoBookings(unpaidBookings.length > 0 ? '' : 'CAN_HOAN_TIEN');
                  }}
                >
                  Đi tới Đơn đặt phòng để thanh toán
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleConfirmTerminate}
                  disabled={submitting || !canTerminateNow}
                >
                  {submitting ? 'Đang xử lý...' : 'Xác nhận chấm dứt hợp tác'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

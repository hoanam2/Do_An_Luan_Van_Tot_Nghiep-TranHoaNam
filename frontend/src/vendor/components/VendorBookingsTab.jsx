import { useEffect, useState } from 'react';
import { Banknote, Eye, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { useConfirm } from '../../shared/context/ConfirmContext';
import {
  formatCurrency,
  formatDate,
  formatPaymentMethod,
  getStatusBadge,
} from '../../shared/utils/format';

export default function VendorBookingsTab({
  hotels = [],
  bookings = [],
  selectedHotelId,
  externalStatusFilter = '',
  openBookingId = null,
  onClearOpenBookingId,
  onReloadCore,
  onReloadHotel,
  onError,
}) {
  const confirm = useConfirm();
  const [bookingFilterHotel, setBookingFilterHotel] = useState('');
  const [bookingFilterStatus, setBookingFilterStatus] = useState(externalStatusFilter);
  const [bookingDetailModal, setBookingDetailModal] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectForm, setRejectForm] = useState({ ly_do: '', xac_nhan_hoan_tien: true });

  useEffect(() => {
    if (externalStatusFilter) {
      setBookingFilterStatus(externalStatusFilter);
    }
  }, [externalStatusFilter]);

  const openBookingDetail = async (bookingId) => {
    setLoadingDetail(true);
    onError?.('');
    try {
      const res = await apiClient.get(`/bookings/${bookingId}`);
      setBookingDetailModal(res.data?.data);
    } catch (err) {
      onError?.(getErrorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (openBookingId) {
      openBookingDetail(openBookingId);
      onClearOpenBookingId?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openBookingId]);

  const handleBookingStatusChange = async (bookingOrId, nextStatus) => {
    const bookingId =
      typeof bookingOrId === 'object' ? bookingOrId.id_dondat : Number(bookingOrId);
    const targetBooking =
      typeof bookingOrId === 'object'
        ? bookingOrId
        : bookings.find((x) => Number(x.id_dondat) === bookingId) || bookingDetailModal;

    if (nextStatus === 'TU_CHOI' && targetBooking) {
      setRejectModal(targetBooking);
      setRejectForm({ ly_do: '', xac_nhan_hoan_tien: true });
      return;
    }

    const payload = { trang_thai_don: nextStatus };

    if (nextStatus === 'HOAN_THANH' && targetBooking) {
      const isPaid = targetBooking.trang_thai_thanh_toan === 'DA_THANH_TOAN';
      if (!isPaid) {
        const ok = await confirm({
          title: 'Xác nhận thu tiền & trả phòng',
          message: `Đơn #${bookingId} (${formatCurrency(targetBooking.tong_tien)}) chưa xác nhận thanh toán. Bạn có chắc chắn lễ tân đã thu đủ tiền mặt và muốn hoàn tất trả phòng không?`,
          confirmText: 'Có, hoàn tất',
        });
        if (!ok) return;
        payload.xac_nhan_thu_tien_mat = true;
      } else {
        const ok = await confirm({
          title: 'Hoàn thành đơn đặt phòng',
          message: `Bạn có chắc chắn khách đã trả phòng và muốn hoàn thành đơn #${bookingId} không?`,
          confirmText: 'Có, hoàn thành',
        });
        if (!ok) return;
      }
    }

    onError?.('');
    try {
      const res = await apiClient.patch(`/bookings/${bookingId}/status`, payload);
      toast.success(
        res.data?.message ||
          `Đã chuyển đơn #${bookingId} sang trạng thái ${getStatusBadge(nextStatus).label}.`
      );
      await onReloadCore?.();
      if (selectedHotelId) await onReloadHotel?.(selectedHotelId);
      if (bookingDetailModal?.id_dondat === bookingId) {
        await openBookingDetail(bookingId);
      }
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleSubmitRejectBooking = async (e) => {
    e.preventDefault();
    if (!rejectModal) return;
    const bookingId = rejectModal.id_dondat;
    const isPaid = rejectModal.trang_thai_thanh_toan === 'DA_THANH_TOAN';

    onError?.('');
    try {
      const res = await apiClient.patch(`/bookings/${bookingId}/status`, {
        trang_thai_don: 'TU_CHOI',
        ly_do: rejectForm.ly_do.trim(),
        xac_nhan_hoan_tien: isPaid ? Boolean(rejectForm.xac_nhan_hoan_tien) : false,
      });
      setRejectModal(null);
      toast.success(res.data?.message || `Đã từ chối đơn #${bookingId}.`);
      await onReloadCore?.();
      if (selectedHotelId) await onReloadHotel?.(selectedHotelId);
      if (bookingDetailModal?.id_dondat === bookingId) {
        await openBookingDetail(bookingId);
      }
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleCollectCash = async (booking) => {
    const ok = await confirm({
      title: 'Xác nhận thu tiền mặt',
      message: `Bạn có chắc chắn lễ tân đã thu đủ ${formatCurrency(booking.tong_tien)} tiền mặt tại quầy cho đơn #${booking.id_dondat} không?`,
      confirmText: 'Có, đã thu đủ',
    });
    if (!ok) return;
    onError?.('');
    try {
      const res = await apiClient.post(`/payments/booking/${booking.id_dondat}/collect-cash`);
      toast.success(res.data?.message || `Đã xác nhận thu tiền mặt cho đơn #${booking.id_dondat}.`);
      await onReloadCore?.();
      if (bookingDetailModal?.id_dondat === booking.id_dondat) {
        await openBookingDetail(booking.id_dondat);
      }
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const handleConfirmPayment = async (paymentId, status, amount = null, bookingId = null) => {
    if (status === 'DA_HOAN_TIEN') {
      const labelAmt = amount ? ` ${formatCurrency(amount)}` : '';
      const labelBk = bookingId ? ` (Đơn #${bookingId})` : '';
      const ok = await confirm({
        title: 'Xác nhận hoàn tiền',
        message: `Bạn có chắc chắn đã hoàn tiền${labelAmt}${labelBk} cho khách hàng không? Hệ thống sẽ gửi email thông báo hoàn tiền.`,
        confirmText: 'Có, đã hoàn tiền',
      });
      if (!ok) return;
    } else if (status === 'DA_THANH_TOAN') {
      const ok = await confirm({
        title: 'Xác nhận thanh toán',
        message: 'Bạn có chắc chắn đã thu đủ khoản thanh toán cho giao dịch này không?',
        confirmText: 'Có, đã thu đủ',
      });
      if (!ok) return;
    }
    onError?.('');
    try {
      const res = await apiClient.post(`/payments/${paymentId}/confirm`, {
        trang_thai_tt: status,
      });
      toast.success(
        res.data?.message ||
          `Đã cập nhật trạng thái thanh toán thành ${getStatusBadge(status).label}.`
      );
      await onReloadCore?.();
      if (bookingDetailModal) await openBookingDetail(bookingDetailModal.id_dondat);
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchHotel = !bookingFilterHotel || Number(b.id_khachsan) === Number(bookingFilterHotel);
    const matchStatus =
      !bookingFilterStatus ||
      (bookingFilterStatus === 'CAN_HOAN_TIEN'
        ? b.can_hoan_tien
        : bookingFilterStatus === 'QUA_HAN'
          ? b.qua_han_checkout
          : b.trang_thai_don === bookingFilterStatus);
    return matchHotel && matchStatus;
  });

  return (
    <>
      <div className="card">
        <div className="section-header" style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>
            Quản lý đơn đặt phòng ({filteredBookings.length})
          </h2>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <RoundedSelect
              maxWidth={220}
              value={String(bookingFilterHotel)}
              options={[
                { value: '', label: 'Tất cả khách sạn' },
                ...hotels.map((h) => ({
                  value: String(h.id_khachsan),
                  label: h.ten_khachsan,
                })),
              ]}
              onChange={(nextVal) => setBookingFilterHotel(nextVal)}
            />
            <RoundedSelect
              maxWidth={240}
              value={bookingFilterStatus}
              options={[
                { value: '', label: 'Tất cả trạng thái' },
                { value: 'QUA_HAN', label: '⚠ Quá hạn Check-out' },
                { value: 'CAN_HOAN_TIEN', label: '⚠ Chờ hoàn tiền (Hủy/Từ chối)' },
                { value: 'CHO_XAC_NHAN', label: 'Chờ xác nhận' },
                { value: 'DA_XAC_NHAN', label: 'Đã xác nhận' },
                { value: 'DA_CHECKIN', label: 'Đang lưu trú' },
                { value: 'HOAN_THANH', label: 'Hoàn thành' },
                { value: 'DA_HUY', label: 'Đã hủy' },
                { value: 'TU_CHOI', label: 'Từ chối' },
              ]}
              onChange={(nextVal) => setBookingFilterStatus(nextVal)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Đơn</th>
                <th>Khách sạn</th>
                <th>Khách hàng</th>
                <th>Nhận → Trả</th>
                <th>Tổng / Thực nhận</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Chưa có đơn đặt phòng phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => {
                  const st = getStatusBadge(b.trang_thai_don);
                  const pst = getStatusBadge(b.trang_thai_thanh_toan);
                  const isActiveBooking = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN'].includes(
                    b.trang_thai_don
                  );
                  const canCollectCash =
                    isActiveBooking && b.trang_thai_thanh_toan !== 'DA_THANH_TOAN';

                  return (
                    <tr key={b.id_dondat}>
                      <td>
                        <strong>#{b.id_dondat}</strong>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{b.ten_khachsan}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {b.so_phong} phòng
                        </div>
                      </td>
                      <td>
                        <div>{b.khach_ho_ten}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {b.khach_sdt || b.khach_email}
                        </div>
                      </td>
                      <td>
                        {b.loai_dat_phong === 'THEO_GIO' ? (
                          <div>
                            <div>{formatDate(b.ngay_nhan_phong)}</div>
                            <div style={{ fontSize: 12, color: '#0f766e', fontWeight: 700 }}>
                              ⏱ Theo giờ: {b.gio_nhan_phong} → {b.gio_tra_phong} ({b.so_gio}h)
                            </div>
                          </div>
                        ) : (
                          <>
                            {formatDate(b.ngay_nhan_phong)} → {formatDate(b.ngay_tra_phong)}
                          </>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{formatCurrency(b.tong_tien)}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--primary)' }}>
                          Thực nhận: {formatCurrency(b.tong_tien - b.phi_hoa_hong)}
                        </div>
                      </td>
                      <td>
                        <div className="status-stack">
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                          <span className={`badge ${pst.cls}`}>{pst.label}</span>
                          {b.phuong_thuc_thanh_toan && (
                            <span className="status-stack-meta">
                              {formatPaymentMethod(b.phuong_thuc_thanh_toan)}
                            </span>
                          )}
                          {b.can_hoan_tien && (
                            <span className="badge badge-warn">⚠ Chờ hoàn tiền</span>
                          )}
                          {b.qua_han_checkout && (
                            <span className="badge badge-danger">
                              ⚠ Quá hạn Check-out
                              {b.so_ngay_qua_han > 0 ? ` (+${b.so_ngay_qua_han} ngày)` : ''}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => openBookingDetail(b.id_dondat)}
                            disabled={loadingDetail}
                          >
                            <Eye size={14} /> Chi tiết
                          </button>
                          {canCollectCash && (
                            <button
                              className="btn btn-outline btn-sm"
                              style={{
                                borderColor: '#0d9488',
                                color: '#0f766e',
                                background: '#f0fdfa',
                              }}
                              onClick={() => handleCollectCash(b)}
                              title="Xác nhận lễ tân đã thu tiền mặt tại quầy"
                            >
                              <Banknote size={14} /> Thu tiền mặt
                            </button>
                          )}
                          {b.can_hoan_tien && b.id_thanhtoan && (
                            <button
                              className="btn btn-outline btn-sm"
                              style={{
                                borderColor: '#d97706',
                                color: '#92400e',
                                background: '#fffbeb',
                              }}
                              onClick={() =>
                                handleConfirmPayment(
                                  b.id_thanhtoan,
                                  'DA_HOAN_TIEN',
                                  b.tong_tien,
                                  b.id_dondat
                                )
                              }
                            >
                              <RotateCcw size={14} /> Hoàn tiền
                            </button>
                          )}
                          {b.trang_thai_don === 'CHO_XAC_NHAN' && (
                            <>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleBookingStatusChange(b, 'DA_XAC_NHAN')}
                              >
                                Xác nhận
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleBookingStatusChange(b, 'TU_CHOI')}
                              >
                                Từ chối
                              </button>
                            </>
                          )}
                          {b.trang_thai_don === 'DA_XAC_NHAN' && (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleBookingStatusChange(b, 'DA_CHECKIN')}
                            >
                              Check-in
                            </button>
                          )}
                          {b.trang_thai_don === 'DA_CHECKIN' && (
                            <button
                              className={`btn ${b.qua_han_checkout ? 'btn-danger' : 'btn-primary'} btn-sm`}
                              onClick={() => handleBookingStatusChange(b, 'HOAN_THANH')}
                            >
                              Hoàn thành (Trả phòng)
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL CHI TIẾT ĐƠN ĐẶT PHÒNG */}
      {bookingDetailModal && (
        <div className="modal-backdrop" onClick={() => setBookingDetailModal(null)}>
          <div className="modal-box" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>
                Chi tiết đơn đặt phòng #{bookingDetailModal.id_dondat}
              </h2>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                {bookingDetailModal.qua_han_checkout && (
                  <span className="badge badge-danger">
                    ⚠ Quá hạn Check-out
                    {bookingDetailModal.so_ngay_qua_han > 0
                      ? ` (+${bookingDetailModal.so_ngay_qua_han} ngày)`
                      : ''}
                  </span>
                )}
                <span className={`badge ${getStatusBadge(bookingDetailModal.trang_thai_don).cls}`}>
                  {getStatusBadge(bookingDetailModal.trang_thai_don).label}
                </span>
              </div>
            </div>

            <div className="detail-info-grid">
              <div>
                <div className="qr-lbl">Khách hàng</div>
                <strong>{bookingDetailModal.khach_hang?.ho_ten}</strong>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {bookingDetailModal.khach_hang?.email} · {bookingDetailModal.khach_hang?.sdt || '—'}
                </div>
              </div>
              <div>
                <div className="qr-lbl">Khách sạn & Lưu trú</div>
                <strong>{bookingDetailModal.khach_san?.ten_khachsan}</strong>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {formatDate(bookingDetailModal.ngay_nhan_phong)} →{' '}
                  {formatDate(bookingDetailModal.ngay_tra_phong)}
                </div>
              </div>
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, margin: '14px 0 6px' }}>Phòng đã đặt</h3>
            <div className="table-wrap">
              <table className="table" style={{ fontSize: 13 }}>
                <thead>
                  <tr>
                    <th>Phòng</th>
                    <th>Loại phòng</th>
                    <th>Đơn giá</th>
                    <th>Số đêm</th>
                    <th>Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {(bookingDetailModal.chi_tiet_phong || []).map((r) => (
                    <tr key={r.id_phong}>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <strong>{r.so_phong}</strong>
                      </td>
                      <td>{r.ten_loaiphong}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatCurrency(r.don_gia)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{r.so_dem}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatCurrency(r.thanh_tien)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {bookingDetailModal.chi_tiet_dich_vu?.length > 0 && (
              <>
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: '14px 0 6px' }}>
                  Dịch vụ đi kèm
                </h3>
                <div className="table-wrap">
                  <table className="table" style={{ fontSize: 13 }}>
                    <thead>
                      <tr>
                        <th>Dịch vụ</th>
                        <th>SL</th>
                        <th>Đơn giá</th>
                        <th>Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookingDetailModal.chi_tiet_dich_vu.map((s) => (
                        <tr key={s.id_dichvu}>
                          <td>{s.ten_dichvu}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{s.so_luong}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{formatCurrency(s.don_gia)}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>{formatCurrency(s.thanh_tien)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <div className="booking-totals-box">
              {bookingDetailModal.khuyen_mai && (
                <div>
                  Mã khuyến mãi áp dụng: <strong>{bookingDetailModal.khuyen_mai.ma_voucher}</strong>
                </div>
              )}
              <div>
                Tổng tiền đơn: <strong>{formatCurrency(bookingDetailModal.tong_tien)}</strong>
              </div>
              <div>
                Phí hoa hồng sàn:{' '}
                <strong>{formatCurrency(bookingDetailModal.phi_hoa_hong)}</strong> · Thực nhận NCC:{' '}
                <strong style={{ color: 'var(--primary)' }}>
                  {formatCurrency(bookingDetailModal.tong_tien - bookingDetailModal.phi_hoa_hong)}
                </strong>
              </div>
            </div>

            <h3 style={{ fontSize: 14, fontWeight: 700, margin: '14px 0 6px' }}>
              Lịch sử thanh toán & Hóa đơn VAT
            </h3>
            {bookingDetailModal.thanh_toan?.length > 0 ? (
              bookingDetailModal.thanh_toan.map((p) => {
                const isModalBookingCanceled = ['DA_HUY', 'TU_CHOI'].includes(
                  bookingDetailModal.trang_thai_don
                );
                const canRefundThisRow =
                  p.trang_thai_tt === 'DA_THANH_TOAN' && isModalBookingCanceled;

                return (
                  <div
                    key={p.id_thanhtoan}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: 10,
                      fontSize: 13,
                      marginBottom: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>{formatPaymentMethod(p.phuong_thuc)}</strong> ·{' '}
                        {formatCurrency(p.so_tien)} · <code>{p.ma_giao_dich}</code>
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span className={`badge ${getStatusBadge(p.trang_thai_tt).cls}`}>
                          {getStatusBadge(p.trang_thai_tt).label}
                        </span>
                        {canRefundThisRow && (
                          <span className="badge badge-warn">⚠ Chờ hoàn tiền</span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {p.trang_thai_tt === 'CHO_THANH_TOAN' && !isModalBookingCanceled && (
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ marginTop: 8 }}
                          onClick={() => handleCollectCash(bookingDetailModal)}
                        >
                          <Banknote size={14} /> Xác nhận đã thu tiền mặt tại quầy
                        </button>
                      )}
                      {canRefundThisRow && (
                        <button
                          className="btn btn-outline btn-sm"
                          style={{
                            marginTop: 8,
                            borderColor: '#d97706',
                            color: '#92400e',
                            background: '#fffbeb',
                          }}
                          onClick={() =>
                            handleConfirmPayment(
                              p.id_thanhtoan,
                              'DA_HOAN_TIEN',
                              p.so_tien,
                              bookingDetailModal.id_dondat
                            )
                          }
                        >
                          <RotateCcw size={14} /> Xác nhận đã hoàn tiền cho khách
                        </button>
                      )}
                    </div>
                    {p.hoa_don && (
                      <div style={{ marginTop: 6, color: '#0f766e', fontSize: 12.5 }}>
                        Hóa đơn VAT #{p.hoa_don.id_hoadon}: {p.hoa_don.ten_cong_ty} (MST:{' '}
                        {p.hoa_don.ma_so_thue}) — {p.hoa_don.email_nhan_hd}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div
                style={{
                  border: '1px dashed var(--border)',
                  borderRadius: 10,
                  padding: 12,
                  fontSize: 13,
                  color: 'var(--text-muted)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <span>Đơn này chưa có bản ghi thanh toán trực tuyến.</span>
                {['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_CHECKIN'].includes(
                  bookingDetailModal.trang_thai_don
                ) && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleCollectCash(bookingDetailModal)}
                  >
                    <Banknote size={14} /> Thu tiền mặt tại quầy
                  </button>
                )}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 14,
              }}
            >
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {bookingDetailModal.trang_thai_don === 'CHO_XAC_NHAN' && (
                  <>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleBookingStatusChange(bookingDetailModal, 'DA_XAC_NHAN')}
                    >
                      Xác nhận đơn
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleBookingStatusChange(bookingDetailModal, 'TU_CHOI')}
                    >
                      Từ chối đơn
                    </button>
                  </>
                )}
                {bookingDetailModal.trang_thai_don === 'DA_XAC_NHAN' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleBookingStatusChange(bookingDetailModal, 'DA_CHECKIN')}
                  >
                    Check-in nhận phòng
                  </button>
                )}
                {bookingDetailModal.trang_thai_don === 'DA_CHECKIN' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleBookingStatusChange(bookingDetailModal, 'HOAN_THANH')}
                  >
                    Hoàn thành (Trả phòng)
                  </button>
                )}
              </div>
              <button className="btn btn-outline" onClick={() => setBookingDetailModal(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TỪ CHỐI ĐƠN ĐẶT PHÒNG & XỬ LÝ HOÀN TIỀN */}
      {rejectModal && (
        <div className="modal-backdrop" onClick={() => setRejectModal(null)}>
          <div className="modal-box" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>
              Từ chối đơn đặt phòng #{rejectModal.id_dondat}
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 14 }}>
              Khách hàng:{' '}
              <strong>{rejectModal.khach_ho_ten || rejectModal.khach_hang?.ho_ten}</strong> · Tổng
              tiền: <strong>{formatCurrency(rejectModal.tong_tien)}</strong>
            </p>
            <form
              onSubmit={handleSubmitRejectBooking}
              style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              <div className="field">
                <label>Lý do từ chối gửi qua Email cho khách (tùy chọn)</label>
                <textarea
                  rows={3}
                  className="textarea"
                  placeholder="VD: Hạng phòng đang bảo trì khẩn cấp trong thời gian này..."
                  value={rejectForm.ly_do}
                  onChange={(e) => setRejectForm({ ...rejectForm, ly_do: e.target.value })}
                />
              </div>

              {rejectModal.trang_thai_thanh_toan === 'DA_THANH_TOAN' && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: 12,
                    borderRadius: 10,
                    background: '#fffbeb',
                    border: '1px solid #f59e0b',
                    color: '#92400e',
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={rejectForm.xac_nhan_hoan_tien}
                    onChange={(e) =>
                      setRejectForm({ ...rejectForm, xac_nhan_hoan_tien: e.target.checked })
                    }
                    style={{ marginTop: 3 }}
                  />
                  <span>
                    <strong>
                      Đơn này đã thanh toán ({formatCurrency(rejectModal.tong_tien)}).
                    </strong>{' '}
                    Đồng thời xác nhận chuyển giao dịch sang trạng thái{' '}
                    <strong>Đã hoàn tiền</strong> ngay (nếu bỏ chọn, đơn sẽ nằm trong danh sách{' '}
                    <em>Chờ hoàn tiền</em> để xử lý sau).
                  </span>
                </label>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setRejectModal(null)}
                >
                  Quay lại
                </button>
                <button type="submit" className="btn btn-danger">
                  Xác nhận Từ chối đơn
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

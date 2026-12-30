import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Clock,
  CreditCard,
  Eye,
  Percent,
  Receipt,
  Search,
  Ticket,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { fetchAdminBookingDetail } from '../services/admin.service.js';
import {
  formatCurrency,
  formatDate,
  formatPaymentMethod,
  getStatusBadge,
} from '../../shared/utils/format';

const BOOKING_STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'CHO_XAC_NHAN', label: 'Chờ xác nhận' },
  { value: 'DA_XAC_NHAN', label: 'Đã xác nhận' },
  { value: 'DA_CHECKIN', label: 'Đã check-in' },
  { value: 'HOAN_THANH', label: 'Hoàn thành' },
  { value: 'DA_HUY', label: 'Đã hủy' },
  { value: 'TU_CHOI', label: 'Từ chối' },
];

/**
 * Tab Giám sát Đơn đặt phòng & Phí hoa hồng cho Quản trị viên (Admin).
 * Chỉ xem chi tiết và đối soát hoa hồng toàn sàn — không can thiệp thao tác vận hành đơn của NCC.
 */
export default function AdminBookingsTab({ bookings = [] }) {
  const [keyword, setKeyword] = useState('');
  const [vendorFilter, setVendorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modal chi tiết đơn đặt phòng
  const [detailModal, setDetailModal] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Danh sách Nhà cung cấp duy nhất xuất hiện trong các đơn đặt phòng
  const vendorOptions = useMemo(() => {
    const map = new Map();
    for (const b of bookings) {
      if (b.id_ncc && !map.has(b.id_ncc)) {
        map.set(b.id_ncc, {
          id_ncc: b.id_ncc,
          ten_doanh_nghiep: b.ten_doanh_nghiep,
          ty_le_chiet_khau: b.ty_le_chiet_khau,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      String(a.ten_doanh_nghiep || '').localeCompare(String(b.ten_doanh_nghiep || ''))
    );
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return bookings.filter((b) => {
      if (vendorFilter && String(b.id_ncc) !== vendorFilter) return false;
      if (statusFilter && b.trang_thai_don !== statusFilter) return false;
      if (!q) return true;
      return (
        `#${b.id_dondat}`.includes(q) ||
        String(b.id_dondat).includes(q) ||
        String(b.ten_doanh_nghiep || '').toLowerCase().includes(q) ||
        String(b.ten_khachsan || '').toLowerCase().includes(q) ||
        String(b.khach_ho_ten || '').toLowerCase().includes(q) ||
        String(b.khach_email || '').toLowerCase().includes(q) ||
        String(b.ma_voucher || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, keyword, vendorFilter, statusFilter]);

  // Tính KPI động theo tập đơn đang lọc (loại trừ DA_HUY / TU_CHOI khỏi doanh thu & hoa hồng)
  const kpi = useMemo(() => {
    let validCount = 0;
    let canceledCount = 0;
    let totalRevenue = 0;
    let totalCommission = 0;

    for (const b of filteredBookings) {
      const isCanceled = ['DA_HUY', 'TU_CHOI'].includes(b.trang_thai_don);
      if (isCanceled) {
        canceledCount += 1;
      } else {
        validCount += 1;
        totalRevenue += Number(b.tong_tien || 0);
        totalCommission += Number(b.phi_hoa_hong || 0);
      }
    }

    return {
      totalCount: filteredBookings.length,
      validCount,
      canceledCount,
      totalRevenue,
      totalCommission,
      totalVendorNet: Math.max(0, totalRevenue - totalCommission),
    };
  }, [filteredBookings]);

  const handleOpenDetail = async (bookingId) => {
    setDetailModal({ id_dondat: bookingId });
    setDetailLoading(true);
    setDetailError('');
    try {
      const detail = await fetchAdminBookingDetail(bookingId);
      setDetailModal(detail);
    } catch (err) {
      setDetailError(getErrorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  const hasFilters = Boolean(keyword.trim() || vendorFilter || statusFilter);

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* 4 thẻ KPI tài chính tối giản */}
      <div className="kpi-grid" style={{ marginBottom: 4 }}>
        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-label">Tổng đơn đặt phòng</span>
            <Receipt size={17} color="#71717a" />
          </div>
          <div className="kpi-value">{kpi.totalCount}</div>
          <div style={{ fontSize: 12.5, color: '#71717a', marginTop: 4 }}>
            {kpi.validCount} đơn hợp lệ · {kpi.canceledCount} đơn hủy/từ chối
          </div>
        </div>

        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-label">Tổng doanh thu gộp</span>
            <CreditCard size={17} color="#71717a" />
          </div>
          <div className="kpi-value">{formatCurrency(kpi.totalRevenue)}</div>
          <div style={{ fontSize: 12.5, color: '#71717a', marginTop: 4 }}>
            Tính trên các đơn hợp lệ (không tính đơn hủy)
          </div>
        </div>

        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-label">Phí hoa hồng StayWithUs</span>
            <Percent size={17} color="#71717a" />
          </div>
          <div className="kpi-value">{formatCurrency(kpi.totalCommission)}</div>
          <div style={{ fontSize: 12.5, color: '#71717a', marginTop: 4 }}>
            Khấu trừ tự động theo % chiết khấu từng NCC
          </div>
        </div>

        <div className="kpi-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="kpi-label">Thực nhận Nhà cung cấp</span>
            <Wallet size={17} color="#71717a" />
          </div>
          <div className="kpi-value">{formatCurrency(kpi.totalVendorNet)}</div>
          <div style={{ fontSize: 12.5, color: '#71717a', marginTop: 4 }}>
            Doanh thu gộp sau khi trừ phí hoa hồng sàn
          </div>
        </div>
      </div>

      {/* Bộ lọc & Bảng danh sách đơn đặt phòng */}
      <div className="card" style={{ padding: 20 }}>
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
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 2 }}>
              Đơn đặt phòng toàn sàn &amp; Đối soát hoa hồng
            </h2>
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Chế độ giám sát dành cho Quản trị viên — Nhà cung cấp chỉ xem và xử lý các đơn thuộc khách sạn của mình.
            </p>
          </div>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setKeyword('');
                setVendorFilter('');
                setStatusFilter('');
              }}
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>

        {/* Thanh tìm kiếm & lọc 1 hàng gọn gàng */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 1.5fr) minmax(180px, 1fr) minmax(160px, 0.8fr)',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              color="#64748b"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Tìm mã đơn (#), khách hàng, khách sạn, NCC, voucher..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <RoundedSelect
            value={vendorFilter}
            options={[
              { value: '', label: `Tất cả Nhà cung cấp (${vendorOptions.length})` },
              ...vendorOptions.map((v) => ({
                value: String(v.id_ncc),
                label: `${v.ten_doanh_nghiep} (${v.ty_le_chiet_khau}%)`,
              })),
            ]}
            onChange={(nextVal) => setVendorFilter(nextVal)}
          />

          <RoundedSelect
            value={statusFilter}
            options={BOOKING_STATUS_OPTIONS}
            onChange={(nextVal) => setStatusFilter(nextVal)}
          />
        </div>

        {filteredBookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>
            Không có đơn đặt phòng nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã đơn</th>
                  <th>Khách sạn</th>
                  <th>Khách hàng</th>
                  <th>Ngày lưu trú</th>
                  <th style={{ textAlign: 'right' }}>Tổng tiền</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: 'center' }}>Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => {
                  const statusBadge = getStatusBadge(b.trang_thai_don);
                  const isCanceled = ['DA_HUY', 'TU_CHOI'].includes(b.trang_thai_don);
                  const isPaymentFailed =
                    String(b.trang_thai_thanh_toan || '').toUpperCase() === 'THAT_BAI';
                  const hideCommission = isCanceled || isPaymentFailed;

                  return (
                    <tr key={b.id_dondat}>
                      <td style={{ whiteSpace: 'nowrap', fontWeight: 800, color: '#0f172a' }}>
                        #{b.id_dondat}
                      </td>

                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{b.ten_khachsan}</div>
                        <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                          <Building2 size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                          {b.ten_doanh_nghiep}
                        </div>
                      </td>

                      <td style={{ whiteSpace: 'nowrap', fontWeight: 600, color: '#0f172a' }}>
                        {b.khach_ho_ten}
                      </td>

                      <td style={{ fontSize: 13, whiteSpace: 'nowrap', color: '#334155' }}>
                        {b.loai_dat_phong === 'THEO_GIO'
                          ? formatDate(b.ngay_nhan_phong)
                          : `${formatDate(b.ngay_nhan_phong)} → ${formatDate(b.ngay_tra_phong)}`}
                      </td>

                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div
                          style={{
                            fontWeight: 800,
                            color: hideCommission ? '#94a3b8' : '#0f172a',
                            textDecoration: hideCommission ? 'line-through' : 'none',
                          }}
                        >
                          {formatCurrency(b.tong_tien)}
                        </div>
                        {!hideCommission && (
                          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                            Hoa hồng: {formatCurrency(b.phi_hoa_hong)}
                          </div>
                        )}
                      </td>

                      <td>
                        <div className="status-stack">
                          <span className={`badge ${statusBadge.cls}`}>{statusBadge.label}</span>
                          {b.can_hoan_tien && (
                            <span className="badge badge-danger" style={{ fontSize: 11 }}>
                              <AlertTriangle size={11} /> Chờ hoàn tiền
                            </span>
                          )}
                        </div>
                      </td>

                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleOpenDetail(b.id_dondat)}
                        >
                          <Eye size={14} /> Xem chi tiết
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL CHI TIẾT ĐƠN ĐẶT PHÒNG & PHÍ HOA HỒNG */}
      {detailModal && (
        <div
          className="modal-backdrop"
          onClick={() => setDetailModal(null)}
          style={{ zIndex: 1200 }}
        >
          <div
            className="modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 780, width: '94%', maxHeight: '90vh', overflowY: 'auto', padding: 24 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottom: '1px solid #e2e8f0',
                paddingBottom: 14,
                marginBottom: 18,
              }}
            >
              <div>
                <h3 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a' }}>
                  Chi tiết đơn đặt phòng #{detailModal.id_dondat}
                </h3>
                {detailModal.khach_san && (
                  <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
                    {detailModal.khach_san.ten_khachsan} · NCC: {detailModal.khach_san.ten_doanh_nghiep}
                  </p>
                )}
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setDetailModal(null)}
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>

            {detailLoading ? (
              <div style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>
                Đang tải chi tiết đơn đặt phòng...
              </div>
            ) : detailError ? (
              <div className="alert alert-error">{detailError}</div>
            ) : (
              <div style={{ display: 'grid', gap: 18 }}>
                {/* 3 ô tóm tắt tài chính & hoa hồng */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: '#fafafa',
                      border: '1px solid #e4e4e7',
                    }}
                  >
                    <div style={{ fontSize: 12, color: '#52525b', fontWeight: 600 }}>Tổng tiền khách trả</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#18181b', marginTop: 4 }}>
                      {formatCurrency(detailModal.tong_tien)}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: '#fafafa',
                      border: '1px solid #e4e4e7',
                    }}
                  >
                    <div style={{ fontSize: 12, color: '#52525b', fontWeight: 600 }}>
                      Phí hoa hồng StayWithUs ({detailModal.ty_le_chiet_khau || 0}%)
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#18181b', marginTop: 4 }}>
                      {['DA_HUY', 'TU_CHOI'].includes(detailModal.trang_thai_don) ||
                      (detailModal.thanh_toan?.length > 0 &&
                        detailModal.thanh_toan.every((t) => t.trang_thai_tt === 'THAT_BAI'))
                        ? '—'
                        : formatCurrency(detailModal.phi_hoa_hong)}
                    </div>
                  </div>
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: '#fafafa',
                      border: '1px solid #e4e4e7',
                    }}
                  >
                    <div style={{ fontSize: 12, color: '#52525b', fontWeight: 600 }}>
                      Thực nhận Nhà cung cấp
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#166534', marginTop: 4 }}>
                      {formatCurrency(detailModal.thuc_nhan_ncc)}
                    </div>
                  </div>
                </div>

                {/* Thông tin Khách hàng + Lịch lưu trú */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                    gap: 14,
                  }}
                >
                  <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <User size={15} color="#2563eb" /> Thông tin khách hàng
                    </div>
                    <div style={{ fontSize: 13.5, display: 'grid', gap: 4 }}>
                      <div><strong>Họ tên:</strong> {detailModal.khach_hang?.ho_ten}</div>
                      <div><strong>Email:</strong> {detailModal.khach_hang?.email}</div>
                      {detailModal.khach_hang?.sdt && (
                        <div><strong>SĐT:</strong> {detailModal.khach_hang.sdt}</div>
                      )}
                    </div>
                  </div>

                  <div style={{ padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={15} color="#2563eb" /> Lịch trình &amp; Trạng thái
                    </div>
                    <div style={{ fontSize: 13.5, display: 'grid', gap: 4 }}>
                      <div>
                        <strong>Hình thức:</strong>{' '}
                        {detailModal.loai_dat_phong === 'THEO_GIO'
                          ? `Theo giờ (${detailModal.gio_nhan_phong} → ${detailModal.gio_tra_phong}, ${detailModal.so_gio}h)`
                          : 'Qua đêm / Theo ngày'}
                      </div>
                      <div>
                        <strong>Nhận – Trả:</strong> {formatDate(detailModal.ngay_nhan_phong)} →{' '}
                        {formatDate(detailModal.ngay_tra_phong)}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <strong>Trạng thái:</strong>
                        <span className={`badge ${getStatusBadge(detailModal.trang_thai_don).cls}`}>
                          {getStatusBadge(detailModal.trang_thai_don).label}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chi tiết phòng đã đặt */}
                <div>
                  <h4 style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 8 }}>
                    Danh sách phòng đã đặt ({detailModal.phong?.length || 0})
                  </h4>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Số phòng</th>
                          <th>Loại phòng</th>
                          <th style={{ textAlign: 'right' }}>Đơn giá</th>
                          <th style={{ textAlign: 'center' }}>
                            {detailModal.loai_dat_phong === 'THEO_GIO' ? 'Số giờ' : 'Số đêm'}
                          </th>
                          <th style={{ textAlign: 'right' }}>Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(detailModal.phong || []).map((r) => (
                          <tr key={r.id_phong}>
                            <td><strong>Phòng {r.so_phong}</strong>{r.tang ? ` (Tầng ${r.tang})` : ''}</td>
                            <td>{r.ten_loaiphong}</td>
                            <td style={{ textAlign: 'right' }}>{formatCurrency(r.don_gia)}</td>
                            <td style={{ textAlign: 'center' }}>{r.so_dem}</td>
                            <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(r.thanh_tien)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Dịch vụ bổ sung & Voucher nếu có */}
                {(detailModal.dich_vu?.length > 0 || detailModal.khuyen_mai) && (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {detailModal.dich_vu?.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 8 }}>
                          Dịch vụ bổ sung
                        </h4>
                        <div className="table-wrap">
                          <table>
                            <thead>
                              <tr>
                                <th>Tên dịch vụ</th>
                                <th style={{ textAlign: 'center' }}>Số lượng</th>
                                <th style={{ textAlign: 'right' }}>Đơn giá</th>
                                <th style={{ textAlign: 'right' }}>Thành tiền</th>
                              </tr>
                            </thead>
                            <tbody>
                              {detailModal.dich_vu.map((s) => (
                                <tr key={s.id_dichvu}>
                                  <td>{s.ten_dichvu} ({s.don_vi_tinh})</td>
                                  <td style={{ textAlign: 'center' }}>{s.so_luong}</td>
                                  <td style={{ textAlign: 'right' }}>{formatCurrency(s.don_gia)}</td>
                                  <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(s.thanh_tien)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {detailModal.khuyen_mai && (
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: 10,
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 13.5,
                          color: '#1e40af',
                        }}
                      >
                        <Ticket size={16} />
                        <span>
                          Áp dụng mã khuyến mãi <strong>{detailModal.khuyen_mai.ma_voucher}</strong> (
                          {detailModal.khuyen_mai.loai_giamgia === 'PHAN_TRAM'
                            ? `Giảm ${detailModal.khuyen_mai.gia_tri_giam}%`
                            : `Giảm ${formatCurrency(detailModal.khuyen_mai.gia_tri_giam)}`}
                          )
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Lịch sử giao dịch thanh toán & Hóa đơn VAT */}
                <div>
                  <h4 style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 8 }}>
                    Giao dịch thanh toán &amp; Hóa đơn VAT
                  </h4>
                  {!detailModal.thanh_toan || detailModal.thanh_toan.length === 0 ? (
                    <div style={{ fontSize: 13.5, color: '#64748b' }}>Chưa có giao dịch thanh toán.</div>
                  ) : (
                    <div style={{ display: 'grid', gap: 8 }}>
                      {detailModal.thanh_toan.map((p) => {
                        const pb = getStatusBadge(p.trang_thai_tt);
                        return (
                          <div
                            key={p.id_thanhtoan}
                            style={{
                              padding: 12,
                              borderRadius: 10,
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: 8,
                              fontSize: 13,
                            }}
                          >
                            <div>
                              <strong>{formatPaymentMethod(p.phuong_thuc)}</strong> · Mã GD:{' '}
                              <code>{p.ma_giao_dich || 'N/A'}</code>
                              {p.hoa_don && (
                                <div style={{ fontSize: 12, color: '#0369a1', marginTop: 3 }}>
                                  Hóa đơn VAT: {p.hoa_don.ten_cong_ty} (MST: {p.hoa_don.ma_so_thue})
                                </div>
                              )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <strong>{formatCurrency(p.so_tien)}</strong>
                              <span className={`badge ${pb.cls}`}>{pb.label}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    fontSize: 12.5,
                    color: '#64748b',
                    background: '#f8fafc',
                    padding: '10px 14px',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Clock size={14} />
                  <span>
                    Admin chỉ giám sát chi tiết đơn và đối soát phí hoa hồng. Quyền xác nhận, check-in, trả phòng thuộc về Nhà cung cấp sở hữu khách sạn.
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

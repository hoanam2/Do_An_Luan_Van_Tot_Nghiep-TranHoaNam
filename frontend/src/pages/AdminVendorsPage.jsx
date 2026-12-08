import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, Clock, Handshake, Mail, Percent, Search, ShieldAlert, XCircle } from 'lucide-react';
import apiClient, { getErrorMessage } from '../api/client';
import { formatPropertyType, getStatusBadge } from '../utils/format';

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [keyword, setKeyword] = useState('');
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [approvalModal, setApprovalModal] = useState(null); // { vendor, action: 'DA_DUYET' | 'TU_CHOI' | 'TAM_NGUNG', rate, reason }
  const [commissionDrafts, setCommissionDrafts] = useState({});

  const notify = (msg) => {
    setError('');
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 6000);
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [vRes, hRes] = await Promise.all([
        apiClient.get('/vendors', {
          params: {
            ...(statusFilter ? { trang_thai_duyet: statusFilter } : {}),
            ...(keyword.trim() ? { keyword: keyword.trim() } : {}),
          },
        }),
        apiClient.get('/hotels/admin/all'),
      ]);
      const vList = vRes.data?.data || [];
      setVendors(vList);
      setHotels(hRes.data?.data || []);
      setCommissionDrafts(
        Object.fromEntries(vList.map((v) => [v.id_ncc, String(v.ty_le_chiet_khau ?? 10)]))
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleUpdateVendor = async (vendorId, payload, fallbackMessage) => {
    setError('');
    setSubmitting(true);
    try {
      const res = await apiClient.patch(`/vendors/${vendorId}/approval`, payload);
      notify(res.data?.message || fallbackMessage);
      setApprovalModal(null);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const openApprovalModal = (vendor, action) => {
    setApprovalModal({
      vendor,
      action,
      rate: String(commissionDrafts[vendor.id_ncc] ?? vendor.ty_le_chiet_khau ?? 10),
      reason: '',
    });
  };

  const submitApprovalModal = async (e) => {
    e.preventDefault();
    if (!approvalModal) return;
    const { vendor, action, rate, reason } = approvalModal;
    const payload = { trang_thai_duyet: action };
    if (action === 'DA_DUYET') {
      payload.ty_le_chiet_khau = Number(rate);
    }
    if (reason.trim()) {
      payload.ly_do = reason.trim();
    }
    await handleUpdateVendor(
      vendor.id_ncc,
      payload,
      `Đã cập nhật trạng thái cho "${vendor.ten_doanh_nghiep}".`
    );
  };

  const handleApproveHotel = async (hotelId, status) => {
    setError('');
    try {
      await apiClient.patch(`/hotels/${hotelId}/approval`, { trang_thai_duyet: status });
      notify(`Đã cập nhật trạng thái hiển thị khách sạn #${hotelId} thành ${status}.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const pendingVendors = vendors.filter((v) => v.trang_thai_duyet === 'CHO_DUYET');
  const stats = {
    total: vendors.length,
    approved: vendors.filter((v) => v.trang_thai_duyet === 'DA_DUYET').length,
    pending: pendingVendors.length,
    suspended: vendors.filter((v) => ['TU_CHOI', 'TAM_NGUNG'].includes(v.trang_thai_duyet)).length,
  };

  const vendorHotels = selectedVendor
    ? hotels.filter((h) => Number(h.id_ncc) === Number(selectedVendor.id_ncc))
    : [];

  return (
    <div className="container section">
      <div className="section-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Handshake size={24} color="#0f766e" /> Quản lý Hợp tác Nhà cung cấp (Admin)
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            Phê duyệt hồ sơ đối tác, cấu hình tỷ lệ chiết khấu hoa hồng và kiểm duyệt khách sạn
            đăng ký hợp tác. <em>(Admin không can thiệp vào vận hành phòng, dịch vụ hay voucher riêng của khách sạn.)</em>
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* KPI đối tác */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setStatusFilter('')}>
          <div className="kpi-label">Tổng đối tác NCC</div>
          <div className="kpi-value">{stats.total}</div>
        </div>
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setStatusFilter('DA_DUYET')}>
          <div className="kpi-label">Đang hợp tác (Đã duyệt)</div>
          <div className="kpi-value" style={{ color: '#16a34a' }}>
            {stats.approved}
          </div>
        </div>
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setStatusFilter('CHO_DUYET')}>
          <div className="kpi-label">Hồ sơ chờ phê duyệt</div>
          <div className="kpi-value" style={{ color: '#b45309' }}>
            {stats.pending}
          </div>
        </div>
        <div className="kpi-card" style={{ cursor: 'pointer' }} onClick={() => setStatusFilter('TU_CHOI')}>
          <div className="kpi-label">Từ chối / Tạm ngưng</div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>
            {stats.suspended}
          </div>
        </div>
      </div>

      {/* Khu vực nổi bật: Đơn đăng ký đối tác chờ duyệt */}
      {pendingVendors.length > 0 && (
        <div
          className="card"
          style={{
            marginBottom: 20,
            border: '1.5px solid #99f6e4',
            background: '#f0fdfa',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
            <h2 style={{ fontSize: 16.5, fontWeight: 800, color: '#0f766e', display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
              <Clock size={18} /> Đơn đăng ký làm đối tác chờ duyệt ({pendingVendors.length})
            </h2>
            <span style={{ fontSize: 12.5, color: '#0f766e', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Mail size={14} /> Khi bấm Duyệt, hệ thống tự động gửi Email thông báo tới đối tác
            </span>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {pendingVendors.map((v) => (
              <div
                key={`pending-${v.id_ncc}`}
                style={{
                  background: '#ffffff',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '12px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    #{v.id_ncc} · {v.ten_doanh_nghiep}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
                    Người đại diện: <strong>{v.nguoi_dung?.ho_ten || '—'}</strong> · Email nhận thông báo:{' '}
                    <strong style={{ color: '#0f766e' }}>{v.nguoi_dung?.email || '—'}</strong>
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    MST: <strong>{v.ma_so_thue}</strong> · STK đối soát: <strong>{v.so_tai_khoan}</strong>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => openApprovalModal(v, 'DA_DUYET')}
                  >
                    <CheckCircle2 size={14} /> Duyệt & Gửi Email
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => openApprovalModal(v, 'TU_CHOI')}
                  >
                    <XCircle size={14} /> Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bộ lọc tìm kiếm NCC */}
      <div className="card" style={{ marginBottom: 20 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
        >
          <input
            className="input"
            style={{ flex: 1, minWidth: 240 }}
            placeholder="Tìm theo tên doanh nghiệp, mã số thuế, email người đại diện..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <select
            className="select"
            style={{ width: 200 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Tất cả trạng thái hợp tác</option>
            <option value="CHO_DUYET">Chờ duyệt</option>
            <option value="DA_DUYET">Đã duyệt</option>
            <option value="TAM_NGUNG">Tạm ngưng</option>
            <option value="TU_CHOI">Từ chối</option>
          </select>
          <button type="submit" className="btn btn-primary btn-sm" style={{ height: 40 }}>
            <Search size={15} /> Tìm kiếm
          </button>
        </form>
      </div>

      {/* Bảng danh sách hồ sơ hợp tác NCC */}
      <div className="card table-wrap" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
          Danh sách Hồ sơ Hợp tác Nhà cung cấp ({vendors.length})
        </h2>

        {loading ? (
          <p>Đang tải danh sách đối tác...</p>
        ) : vendors.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>Không có hồ sơ nhà cung cấp nào khớp bộ lọc.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Doanh nghiệp & Đại diện</th>
                <th>MST / Tài khoản đối soát</th>
                <th>Số KS</th>
                <th>Chiết khấu (%)</th>
                <th>Trạng thái hợp tác</th>
                <th>Thao tác quản trị</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v) => {
                const st = getStatusBadge(v.trang_thai_duyet);
                return (
                  <tr key={v.id_ncc}>
                    <td>#{v.id_ncc}</td>
                    <td>
                      <strong>{v.ten_doanh_nghiep}</strong>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {v.nguoi_dung?.ho_ten} · {v.nguoi_dung?.email}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 13 }}>MST: {v.ma_so_thue}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        STK: {v.so_tai_khoan}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedVendor(v)}
                      >
                        <Building2 size={13} /> {v.so_khach_san || 0} KS
                      </button>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          className="input"
                          style={{ width: 72, padding: '5px 8px', fontSize: 13 }}
                          value={commissionDrafts[v.id_ncc] ?? v.ty_le_chiet_khau}
                          onChange={(e) =>
                            setCommissionDrafts({ ...commissionDrafts, [v.id_ncc]: e.target.value })
                          }
                        />
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          title="Lưu tỷ lệ chiết khấu"
                          onClick={() =>
                            handleUpdateVendor(
                              v.id_ncc,
                              { ty_le_chiet_khau: Number(commissionDrafts[v.id_ncc]) },
                              `Đã cập nhật chiết khấu của "${v.ten_doanh_nghiep}" thành ${commissionDrafts[v.id_ncc]}%.`
                            )
                          }
                        >
                          <Percent size={13} /> Lưu
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {v.trang_thai_duyet !== 'DA_DUYET' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => openApprovalModal(v, 'DA_DUYET')}
                          >
                            <CheckCircle2 size={13} /> Duyệt
                          </button>
                        )}
                        {v.trang_thai_duyet === 'DA_DUYET' && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => openApprovalModal(v, 'TAM_NGUNG')}
                          >
                            <ShieldAlert size={13} /> Tạm ngưng
                          </button>
                        )}
                        {v.trang_thai_duyet === 'CHO_DUYET' && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => openApprovalModal(v, 'TU_CHOI')}
                          >
                            <XCircle size={13} /> Từ chối
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Xác nhận duyệt / Từ chối / Tạm ngưng & gửi Email thông báo */}
      {approvalModal && (
        <div className="modal-backdrop" onClick={() => !submitting && setApprovalModal(null)}>
          <div className="modal-box" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>
              {approvalModal.action === 'DA_DUYET'
                ? 'Xác nhận phê duyệt Đối tác Nhà cung cấp'
                : approvalModal.action === 'TU_CHOI'
                ? 'Từ chối đơn đăng ký Đối tác'
                : 'Tạm ngưng hợp tác Đối tác'}
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 14 }}>
              Doanh nghiệp: <strong>{approvalModal.vendor.ten_doanh_nghiep}</strong> (MST:{' '}
              {approvalModal.vendor.ma_so_thue})
            </p>

            <div
              className="alert alert-info"
              style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, marginBottom: 14 }}
            >
              <Mail size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                {approvalModal.action === 'DA_DUYET' ? (
                  <>
                    Hệ thống sẽ kích hoạt quyền <strong>Nhà cung cấp (VENDOR)</strong> và tự động gửi{' '}
                    <strong>Email thông báo đã duyệt</strong> đến{' '}
                    <strong>{approvalModal.vendor.nguoi_dung?.email}</strong>.
                  </>
                ) : (
                  <>
                    Hệ thống sẽ tự động gửi <strong>Email thông báo kết quả</strong> đến{' '}
                    <strong>{approvalModal.vendor.nguoi_dung?.email}</strong>.
                  </>
                )}
              </span>
            </div>

            <form onSubmit={submitApprovalModal} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {approvalModal.action === 'DA_DUYET' ? (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="label">Tỷ lệ chiết khấu hoa hồng áp dụng (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    className="input"
                    required
                    value={approvalModal.rate}
                    onChange={(e) =>
                      setApprovalModal((prev) => ({ ...prev, rate: e.target.value }))
                    }
                  />
                </div>
              ) : (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="label">Lý do gửi kèm trong Email (tùy chọn)</label>
                  <textarea
                    className="textarea"
                    rows={3}
                    placeholder="Ví dụ: Mã số thuế chưa khớp giấy phép kinh doanh, vui lòng bổ sung và gửi lại..."
                    value={approvalModal.reason}
                    onChange={(e) =>
                      setApprovalModal((prev) => ({ ...prev, reason: e.target.value }))
                    }
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={submitting}
                  onClick={() => setApprovalModal(null)}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className={
                    approvalModal.action === 'TU_CHOI' ? 'btn btn-danger' : 'btn btn-primary'
                  }
                  disabled={submitting}
                >
                  {submitting
                    ? 'Đang xử lý & gửi email...'
                    : approvalModal.action === 'DA_DUYET'
                    ? 'Xác nhận Duyệt & Gửi Email'
                    : approvalModal.action === 'TU_CHOI'
                    ? 'Xác nhận Từ chối & Gửi Email'
                    : 'Xác nhận Tạm ngưng & Gửi Email'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal kiểm duyệt danh sách khách sạn thuộc đối tác (chỉ xem & duyệt/ẩn) */}
      {selectedVendor && (
        <div className="modal-backdrop" onClick={() => setSelectedVendor(null)}>
          <div className="modal-box" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>
              Khách sạn của đối tác: {selectedVendor.ten_doanh_nghiep}
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
              Admin chỉ kiểm duyệt trạng thái hiển thị trên sàn (không chỉnh sửa phòng hay voucher của khách sạn).
            </p>

            {vendorHotels.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                Đối tác này chưa đăng ký khách sạn nào.
              </p>
            ) : (
              <table className="table" style={{ fontSize: 13.5 }}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Khách sạn</th>
                    <th>Địa điểm</th>
                    <th>Trạng thái</th>
                    <th>Kiểm duyệt</th>
                  </tr>
                </thead>
                <tbody>
                  {vendorHotels.map((h) => {
                    const st = getStatusBadge(h.trang_thai_duyet);
                    return (
                      <tr key={h.id_khachsan}>
                        <td>#{h.id_khachsan}</td>
                        <td>
                          <strong>{h.ten_khachsan}</strong> ({h.hang_sao || '—'}★)
                          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                            {formatPropertyType(h.loai_hinh)}
                            {h.cho_phep_dat_theo_gio ? ' · ⏱ Có đặt theo giờ' : ''}
                          </div>
                        </td>
                        <td>{h.tinh_thanh}</td>
                        <td>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            {h.trang_thai_duyet !== 'DA_DUYET' && (
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleApproveHotel(h.id_khachsan, 'DA_DUYET')}
                              >
                                Duyệt
                              </button>
                            )}
                            {h.trang_thai_duyet !== 'AN' && (
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => handleApproveHotel(h.id_khachsan, 'AN')}
                              >
                                Ẩn
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
              <button className="btn btn-outline" onClick={() => setSelectedVendor(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

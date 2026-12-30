import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Info,
  Percent,
  PowerOff,
  Printer,
  Send,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { useAuth } from '../../shared/context/AuthContext';
import { useConfirm } from '../../shared/context/ConfirmContext';
import PortalSidebarLayout from '../../shared/components/PortalSidebarLayout';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { formatCurrency, formatPropertyType, getStatusBadge } from '../../shared/utils/format';
import { ADMIN_NAV_ITEMS } from '../constants/adminNav';
import { updateVendorApproval } from '../services/admin.service.js';

/**
 * Trang Hồ sơ & Hợp đồng Nhà cung cấp dành cho Quản trị viên (/admin/contracts).
 * - Chọn đối tác Nhà cung cấp để xem toàn bộ hồ sơ doanh nghiệp, hợp đồng điện tử & danh sách khách sạn.
 * - Điều chỉnh mức giá hoa hồng (%) và Chấm dứt hợp tác ngay bên dưới hợp đồng.
 */
export default function AdminVendorContractsPage() {
  const { user } = useAuth();
  const confirm = useConfirm();
  const location = useLocation();

  const [vendors, setVendors] = useState([]);
  const [selectedVendorId, setSelectedVendorId] = useState(
    () => (location.state?.vendorId ? String(location.state.vendorId) : '')
  );
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detail, setDetail] = useState(null);
  const [errMsg, setErrMsg] = useState('');

  // Form điều chỉnh mức hoa hồng
  const [proposedRate, setProposedRate] = useState('');
  const [proposalReason, setProposalReason] = useState('');
  const [savingProposal, setSavingProposal] = useState(false);

  // Form chấm dứt hợp tác & xét duyệt trạng thái
  const [terminateReason, setTerminateReason] = useState('');
  const [terminating, setTerminating] = useState(false);
  const [updatingApproval, setUpdatingApproval] = useState(false);

  const loadVendorList = async () => {
    setLoadingList(true);
    setErrMsg('');
    try {
      const res = await apiClient.get('/vendors');
      const list = res.data?.data || [];
      setVendors(list);
      if (list.length > 0 && !selectedVendorId) {
        setSelectedVendorId(String(list[0].id_ncc));
      }
    } catch (err) {
      setErrMsg(getErrorMessage(err));
    } finally {
      setLoadingList(false);
    }
  };

  const loadVendorDetail = async (vendorId) => {
    if (!vendorId) return;
    setLoadingDetail(true);
    setErrMsg('');
    try {
      const res = await apiClient.get(`/vendors/${vendorId}/detail`);
      const data = res.data?.data;
      setDetail(data);
      if (data?.vendor) {
        setProposedRate(String(data.vendor.ty_le_chiet_khau));
      }
    } catch (err) {
      setErrMsg(getErrorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    loadVendorList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (location.state?.vendorId) {
      setSelectedVendorId(String(location.state.vendorId));
    }
  }, [location.state?.vendorId]);

  useEffect(() => {
    if (selectedVendorId) {
      loadVendorDetail(selectedVendorId);
    }
  }, [selectedVendorId]);

  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    if (!detail?.vendor) return;
    const rate = Number(proposedRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      toast.error('Mức chiết khấu phải nằm trong khoảng 0 - 100%.');
      return;
    }
    if (rate === Number(detail.vendor.ty_le_chiet_khau)) {
      toast.error('Mức hoa hồng mới phải khác mức hiện tại.');
      return;
    }
    if (proposalReason.trim().length < 5) {
      toast.error('Vui lòng nhập lý do điều chỉnh (tối thiểu 5 ký tự).');
      return;
    }

    setSavingProposal(true);
    setErrMsg('');
    try {
      const res = await apiClient.post(`/vendors/${selectedVendorId}/commission-proposal`, {
        chiet_khau_de_xuat: rate,
        ly_do: proposalReason.trim(),
      });
      toast.success(
        res.data?.message || `Đã gửi đề xuất điều chỉnh hoa hồng (${rate}%) tới Nhà cung cấp.`
      );
      setProposalReason('');
      await Promise.all([loadVendorList(), loadVendorDetail(selectedVendorId)]);
    } catch (err) {
      setErrMsg(getErrorMessage(err));
    } finally {
      setSavingProposal(false);
    }
  };

  const handleApprovalAction = async (nextStatus) => {
    if (!detail?.vendor) return;
    const labelMap = {
      DA_DUYET: 'phê duyệt hợp tác',
      TAM_NGUNG: 'tạm ngưng hợp tác',
      TU_CHOI: 'từ chối hồ sơ',
    };
    const ok = await confirm({
      title: `Xác nhận ${labelMap[nextStatus] || 'cập nhật trạng thái'}`,
      message: `Bạn có chắc chắn muốn ${labelMap[nextStatus] || 'cập nhật'} đối tác "${detail.vendor.ten_doanh_nghiep}"? Hệ thống sẽ tự động gửi Email thông báo.`,
      confirmText: 'Xác nhận',
      danger: nextStatus !== 'DA_DUYET',
    });
    if (!ok) return;

    setUpdatingApproval(true);
    setErrMsg('');
    try {
      const res = await updateVendorApproval(selectedVendorId, { trang_thai_duyet: nextStatus });
      toast.success(res?.message || 'Đã cập nhật trạng thái đối tác thành công.');
      await Promise.all([loadVendorList(), loadVendorDetail(selectedVendorId)]);
    } catch (err) {
      setErrMsg(getErrorMessage(err));
    } finally {
      setUpdatingApproval(false);
    }
  };

  const handleTerminateVendor = async () => {
    if (!detail?.vendor) return;
    const ok = await confirm({
      title: 'Xác nhận chấm dứt hợp tác',
      message: `Bạn có chắc chắn muốn chấm dứt hợp đồng hợp tác với "${detail.vendor.ten_doanh_nghiep}" không? Toàn bộ khách sạn của đối tác sẽ bị ẩn khỏi sàn (các đơn đang có vẫn được giữ nguyên để khách sạn phục vụ).`,
      confirmText: 'Chấm dứt hợp tác',
      danger: true,
    });
    if (!ok) return;

    setTerminating(true);
    setErrMsg('');
    try {
      const res = await apiClient.post(`/vendors/${selectedVendorId}/terminate`, {
        ly_do: terminateReason.trim() || undefined,
      });
      toast.success(res.data?.message || 'Đã chấm dứt hợp tác với Nhà cung cấp.');
      setTerminateReason('');
      await Promise.all([loadVendorList(), loadVendorDetail(selectedVendorId)]);
    } catch (err) {
      setErrMsg(getErrorMessage(err));
    } finally {
      setTerminating(false);
    }
  };

  const sidebarItems = ADMIN_NAV_ITEMS.map((item) =>
    item.id === 'vendors' ? { ...item, count: vendors.length } : item
  );

  const vendor = detail?.vendor;
  const hotels = detail?.hotels || [];
  const summary = detail?.summary || {};
  const status = String(vendor?.trang_thai_duyet || '').toUpperCase();
  const stBadge = getStatusBadge(status);
  const contractCode = vendor ? `HD-SWU-${String(vendor.id_ncc).padStart(4, '0')}` : '';
  const canTerminateNow =
    (summary.unpaid_bookings || 0) === 0 && (summary.pending_refunds || 0) === 0;
  const isTerminated = status === 'NGUNG_HOP_TAC';

  return (
    <PortalSidebarLayout
      accountName={user?.ho_ten || 'Quản trị viên'}
      accountSubtitle="Quản trị viên hệ thống"
      items={sidebarItems}
      activeId="contracts"
    >
      <div className="section-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileText size={22} color="var(--primary)" /> Hồ sơ &amp; Hợp đồng Nhà cung cấp
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            Xem chi tiết hồ sơ đối tác, hợp đồng hợp tác điện tử, điều chỉnh mức hoa hồng và thực
            hiện chấm dứt hợp tác.
          </p>
        </div>
      </div>

      {/* Thanh chọn Nhà cung cấp */}
      <div
        className="card"
        style={{
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', flex: 1 }}>
          <label style={{ fontSize: 14, fontWeight: 700, color: '#334155', whiteSpace: 'nowrap' }}>
            Chọn Nhà cung cấp ({vendors.length}):
          </label>
          <div style={{ flex: '1 1 320px', maxWidth: 520 }}>
            <RoundedSelect
              value={selectedVendorId}
              disabled={loadingList || vendors.length === 0}
              options={vendors.map((v) => ({
                value: String(v.id_ncc),
                label: `#${v.id_ncc} — ${v.ten_doanh_nghiep} (Chiết khấu ${v.ty_le_chiet_khau}%)`,
              }))}
              onChange={(val) => setSelectedVendorId(val)}
            />
          </div>
        </div>

        {vendor && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {status !== 'DA_DUYET' && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={updatingApproval}
                onClick={() => handleApprovalAction('DA_DUYET')}
              >
                <CheckCircle2 size={14} /> Duyệt hợp tác
              </button>
            )}
            {status === 'DA_DUYET' && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ borderColor: '#d97706', color: '#b45309', background: '#fffbeb' }}
                disabled={updatingApproval}
                onClick={() => handleApprovalAction('TAM_NGUNG')}
              >
                <ShieldAlert size={14} /> Tạm ngưng
              </button>
            )}
            {status === 'CHO_DUYET' && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={updatingApproval}
                onClick={() => handleApprovalAction('TU_CHOI')}
              >
                <XCircle size={14} /> Từ chối hồ sơ
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => window.print()}
            >
              <Printer size={14} /> In hợp đồng
            </button>
          </div>
        )}
      </div>

      {errMsg && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          {errMsg}
        </div>
      )}

      {loadingList || loadingDetail ? (
        <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
          Đang tải chi tiết hồ sơ và hợp đồng nhà cung cấp...
        </div>
      ) : !vendor ? (
        <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
          Chưa có hồ sơ nhà cung cấp nào trong hệ thống.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* 1. VĂN BẢN HỢP ĐỒNG & CHI TIẾT HỒ SƠ NHÀ CUNG CẤP */}
          <div className="card" style={{ padding: '28px 32px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className={`badge ${stBadge.cls}`}>{stBadge.label}</span>
                <span className="badge badge-info">Số HĐ: {contractCode}</span>
                <span
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: '#ffedd5',
                    color: '#c2410c',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Chiết khấu sàn: {vendor.ty_le_chiet_khau}%
                </span>
              </div>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Mã đối tác: <strong>#{vendor.id_ncc}</strong>
              </span>
            </div>

            <div
              style={{
                textAlign: 'center',
                borderBottom: '2px solid #e2e8f0',
                paddingBottom: 16,
                marginBottom: 20,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                Độc lập – Tự do – Hạnh phúc
              </div>
              <h2
                style={{
                  fontSize: 20,
                  fontWeight: 800,
                  color: '#0f172a',
                  marginTop: 12,
                  marginBottom: 4,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <FileText size={20} color="#2563eb" />
                HỢP ĐỒNG HỢP TÁC CUNG CẤP DỊCH VỤ LƯU TRÚ
              </h2>
              <div style={{ fontSize: 13, color: '#64748b' }}>
                Số hợp đồng: <strong>{contractCode}</strong> · Hợp đồng điện tử nền tảng StayWithUs
              </div>
            </div>

            {/* Thông tin 2 bên */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: 16,
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 13.5,
                  display: 'grid',
                  gap: 5,
                }}
              >
                <div style={{ fontWeight: 800, color: '#1d4ed8', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <ShieldCheck size={16} /> BÊN A: NỀN TẢNG STAYWITHUS
                </div>
                <div>Đơn vị vận hành: <strong>Hệ thống Đặt phòng Trực tuyến StayWithUs</strong></div>
                <div>Email hỗ trợ &amp; đối soát: <strong>partner@staywithus.vn</strong></div>
                <div>Phí hoa hồng áp dụng: <strong>{vendor.ty_le_chiet_khau}%</strong></div>
              </div>

              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: 16,
                  fontSize: 13.5,
                  display: 'grid',
                  gap: 5,
                }}
              >
                <div style={{ fontWeight: 800, color: '#0f766e', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Building2 size={16} /> BÊN B: NHÀ CUNG CẤP LƯU TRÚ
                </div>
                <div>Doanh nghiệp: <strong>{vendor.ten_doanh_nghiep}</strong></div>
                <div>Mã số thuế: <strong>{vendor.ma_so_thue}</strong></div>
                <div>Tài khoản quyết toán: <strong>{vendor.so_tai_khoan}</strong></div>
                {vendor.nguoi_dung && (
                  <div>
                    Người đại diện: <strong>{vendor.nguoi_dung.ho_ten}</strong> (
                    {vendor.nguoi_dung.email}
                    {vendor.nguoi_dung.sdt ? ` · ${vendor.nguoi_dung.sdt}` : ''})
                  </div>
                )}
              </div>
            </div>

            {/* Thống kê tài chính hợp tác */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#64748b' }}>
                  <span>Tổng doanh thu gộp</span>
                  <CreditCard size={15} color="#2563eb" />
                </div>
                <div style={{ fontSize: 19, fontWeight: 800, color: '#0369a1', marginTop: 4 }}>
                  {formatCurrency(summary.total_revenue || 0)}
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{summary.total_bookings || 0} đơn đặt phòng</div>
              </div>

              <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#9a3412', fontWeight: 700 }}>
                  <span>Tổng hoa hồng sàn</span>
                  <Percent size={15} color="#ea580c" />
                </div>
                <div style={{ fontSize: 19, fontWeight: 800, color: '#c2410c', marginTop: 4 }}>
                  {formatCurrency(summary.total_commission || 0)}
                </div>
              </div>

              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#166534', fontWeight: 700 }}>
                  <span>Thực nhận Nhà cung cấp</span>
                  <Wallet size={15} color="#16a34a" />
                </div>
                <div style={{ fontSize: 19, fontWeight: 800, color: '#15803d', marginTop: 4 }}>
                  {formatCurrency(summary.net_revenue || 0)}
                </div>
              </div>
            </div>

            {/* Danh sách cơ sở lưu trú trực thuộc hợp đồng */}
            <div style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, marginBottom: 10 }}>
                Danh sách cơ sở lưu trú thuộc hợp đồng ({hotels.length})
              </h3>
              {hotels.length === 0 ? (
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)', margin: 0 }}>
                  Đối tác này chưa đăng ký khách sạn nào.
                </p>
              ) : (
                <div className="table-wrap">
                  <table className="table" style={{ fontSize: 13 }}>
                    <thead>
                      <tr>
                        <th>Mã KS</th>
                        <th>Tên khách sạn</th>
                        <th>Loại hình</th>
                        <th>Địa điểm</th>
                        <th>Trạng thái hiển thị</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hotels.map((h) => {
                        const hst = getStatusBadge(h.trang_thai_duyet);
                        return (
                          <tr key={h.id_khachsan}>
                            <td><strong>#{h.id_khachsan}</strong></td>
                            <td style={{ fontWeight: 700 }}>{h.ten_khachsan}</td>
                            <td>{formatPropertyType(h.loai_hinh)}</td>
                            <td>{h.quan_huyen ? `${h.quan_huyen}, ${h.tinh_thanh}` : h.tinh_thanh || '—'}</td>
                            <td><span className={`badge ${hst.cls}`}>{hst.label}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Điều khoản hợp đồng */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14, color: '#334155', lineHeight: 1.7 }}>
              <div>
                <strong>Điều 1. Phạm vi hợp tác:</strong> Bên A cung cấp nền tảng niêm yết, đặt
                phòng theo đêm/theo giờ và cổng thanh toán; Bên B đảm bảo cung cấp phòng, giá và
                chính sách lưu trú chính xác.
              </div>
              <div>
                <strong>Điều 2. Phí hoa hồng &amp; Điều chỉnh:</strong> Tỷ lệ hoa hồng hiện hành là{' '}
                <strong>{vendor.ty_le_chiet_khau}%</strong>. Mọi điều chỉnh chiết khấu đều thực hiện
                theo cơ chế gửi đề xuất qua Email và xác nhận đồng thuận 2 chiều từ Nhà cung cấp.
              </div>
              <div>
                <strong>Điều 3. Chấm dứt hợp tác &amp; Bảo lưu đơn hàng:</strong> Toàn bộ hóa
                đơn/đơn chưa thanh toán và giao dịch chờ hoàn tiền phải được đối soát hoàn tất trước
                khi chấm dứt. Các đơn đặt phòng đang có sẽ <strong>không bị biến mất</strong> mà
                khách sạn tiếp tục tự cung cấp dịch vụ đến khi hoàn thành.
              </div>
            </div>
          </div>

          {/* 2. ĐIỀU CHỈNH MỨC GIÁ HOA HỒNG VỚI NHÀ CUNG CẤP */}
          {status === 'DA_DUYET' && (
            <div className="card" style={{ border: '1.5px solid #bfdbfe', background: '#f8fbff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <h3 style={{ fontSize: 17, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8, color: '#1d4ed8' }}>
                  <Percent size={18} /> Điều chỉnh mức hoa hồng với {vendor.ten_doanh_nghiep}
                </h3>
                {vendor.trang_thai_de_xuat === 'CHO_NCC_XAC_NHAN' && vendor.chiet_khau_de_xuat != null && (
                  <span className="badge badge-warn">
                    Đang chờ NCC xác nhận mức {vendor.chiet_khau_de_xuat}%
                  </span>
                )}
                {vendor.trang_thai_de_xuat === 'DA_TU_CHOI' && (
                  <span className="badge badge-danger">NCC đã từ chối đề xuất trước</span>
                )}
              </div>

              <form onSubmit={handleSubmitProposal} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 12 }}>
                  <div className="field">
                    <label>Mức hoa hồng đề xuất (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      className="input"
                      required
                      value={proposedRate}
                      onChange={(e) => setProposedRate(e.target.value)}
                      disabled={savingProposal}
                    />
                  </div>
                  <div className="field">
                    <label>Lý do điều chỉnh (gửi kèm Email thông báo cho NCC)</label>
                    <input
                      className="input"
                      required
                      placeholder="VD: Điều chỉnh theo chính sách chiết khấu đối tác quý tới..."
                      value={proposalReason}
                      onChange={(e) => setProposalReason(e.target.value)}
                      disabled={savingProposal}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: 13, color: '#64748b' }}>
                    Mức hiện tại: <strong>{vendor.ty_le_chiet_khau}%</strong> · Mức mới áp dụng cho
                    các đơn phát sinh sau khi Nhà cung cấp bấm Đồng ý.
                  </span>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={savingProposal}
                  >
                    <Send size={14} />{' '}
                    {savingProposal ? 'Đang gửi...' : 'Gửi đề xuất điều chỉnh hoa hồng'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 3. CHẤM DỨT HỢP TÁC (ADMIN) */}
          {!isTerminated && (
            <div className="card" style={{ border: '1.5px solid #fecaca', background: '#fffafa' }}>
              <h3 style={{ fontSize: 17, fontWeight: 800, margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 8, color: '#dc2626' }}>
                <PowerOff size={18} /> Chấm dứt hợp tác với Nhà cung cấp
              </h3>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div
                  style={{
                    background: (summary.unpaid_bookings || 0) > 0 ? '#fef2f2' : '#ffffff',
                    border: `1px solid ${(summary.unpaid_bookings || 0) > 0 ? '#fca5a5' : '#e2e8f0'}`,
                    borderRadius: 12,
                    padding: '12px 14px',
                    fontSize: 13,
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Hóa đơn / Đơn chưa thanh toán
                  </div>
                  {(summary.unpaid_bookings || 0) > 0 ? (
                    <span style={{ color: '#dc2626', fontWeight: 700 }}>
                      ⚠ Còn {summary.unpaid_bookings} đơn ({formatCurrency(summary.unpaid_amount || 0)})
                    </span>
                  ) : (
                    <span style={{ color: '#15803d', fontWeight: 700 }}>✓ Đã thanh toán hết</span>
                  )}
                </div>

                <div
                  style={{
                    background: (summary.pending_refunds || 0) > 0 ? '#fffbeb' : '#ffffff',
                    border: `1px solid ${(summary.pending_refunds || 0) > 0 ? '#fcd34d' : '#e2e8f0'}`,
                    borderRadius: 12,
                    padding: '12px 14px',
                    fontSize: 13,
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Giao dịch chờ hoàn tiền
                  </div>
                  {(summary.pending_refunds || 0) > 0 ? (
                    <span style={{ color: '#b45309', fontWeight: 700 }}>
                      ⚠ Còn {summary.pending_refunds} giao dịch
                    </span>
                  ) : (
                    <span style={{ color: '#15803d', fontWeight: 700 }}>✓ Đã đối soát xong</span>
                  )}
                </div>

                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: 12,
                    padding: '12px 14px',
                    fontSize: 13,
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Đơn đang có (Được bảo lưu)
                  </div>
                  <span style={{ color: '#1d4ed8', fontWeight: 700 }}>
                    <Info size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    {summary.active_bookings || 0} đơn — giữ nguyên để KS tự phục vụ
                  </span>
                </div>
              </div>

              {!canTerminateNow && (
                <div className="alert alert-error" style={{ fontSize: 13.5, marginBottom: 12 }}>
                  <AlertTriangle size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                  Chưa đủ điều kiện chấm dứt: cần thanh toán xong các hóa đơn chưa thanh toán / giao
                  dịch chờ hoàn tiền trước.
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  className="input"
                  style={{ flex: 1, minWidth: 260, background: '#ffffff' }}
                  placeholder="Nhập lý do chấm dứt hợp tác gửi qua Email cho đối tác (tùy chọn)..."
                  value={terminateReason}
                  onChange={(e) => setTerminateReason(e.target.value)}
                  disabled={terminating || !canTerminateNow}
                />
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={terminating || !canTerminateNow}
                  onClick={handleTerminateVendor}
                >
                  <PowerOff size={14} />{' '}
                  {terminating ? 'Đang xử lý...' : 'Chấm dứt hợp tác'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </PortalSidebarLayout>
  );
}

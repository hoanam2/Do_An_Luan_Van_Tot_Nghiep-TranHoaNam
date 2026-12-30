import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, CheckCircle2, Clock, Handshake, Search, ShieldAlert } from 'lucide-react';
import { getErrorMessage } from '../../shared/api/client';
import { useAuth } from '../../shared/context/AuthContext';
import PortalSidebarLayout from '../../shared/components/PortalSidebarLayout';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { getStatusBadge } from '../../shared/utils/format';
import { ADMIN_NAV_ITEMS } from '../constants/adminNav';
import { fetchAdminVendorsAndHotels } from '../services/admin.service.js';

const VENDOR_STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái hợp tác' },
  { value: 'CHO_DUYET', label: 'Chờ duyệt' },
  { value: 'DA_DUYET', label: 'Đã duyệt' },
  { value: 'TAM_NGUNG', label: 'Tạm ngưng dịch vụ' },
  { value: 'NGUNG_HOP_TAC', label: 'Đã chấm dứt hợp tác' },
  { value: 'TU_CHOI', label: 'Từ chối' },
];

/**
 * Trang danh sách Đối tác Nhà cung cấp (chế độ xem tổng quan).
 * Bấm vào bất kỳ Nhà cung cấp nào sẽ chuyển thẳng sang trang Hồ sơ & Hợp đồng (/admin/contracts).
 */
export default function AdminVendorsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [allVendors, setAllVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('');
  const [keyword, setKeyword] = useState('');
  const [appliedKeyword, setAppliedKeyword] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const { vendors: vList } = await fetchAdminVendorsAndHotels('', '');
      setAllVendors(vList);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setAppliedKeyword(keyword.trim().toLowerCase());
  };

  // Thống kê KPI luôn tính trên toàn bộ danh sách NCC (không bị thay đổi khi lọc)
  const stats = {
    total: allVendors.length,
    pending: allVendors.filter((v) => v.trang_thai_duyet === 'CHO_DUYET').length,
    approved: allVendors.filter((v) => v.trang_thai_duyet === 'DA_DUYET').length,
    suspended: allVendors.filter((v) =>
      ['TU_CHOI', 'TAM_NGUNG', 'NGUNG_HOP_TAC'].includes(v.trang_thai_duyet)
    ).length,
  };

  // Danh sách hiển thị trong bảng được lọc theo trạng thái & từ khóa
  const vendors = allVendors.filter((v) => {
    const matchStatus =
      !statusFilter ||
      String(v.trang_thai_duyet || '').toUpperCase() === statusFilter.toUpperCase();
    const kw = (appliedKeyword || keyword.trim()).toLowerCase();
    const matchKw =
      !kw ||
      String(v.ten_doanh_nghiep || '').toLowerCase().includes(kw) ||
      String(v.ma_so_thue || '').toLowerCase().includes(kw) ||
      String(v.nguoi_dung?.ho_ten || '').toLowerCase().includes(kw) ||
      String(v.nguoi_dung?.email || '').toLowerCase().includes(kw);
    return matchStatus && matchKw;
  });

  const sidebarItems = ADMIN_NAV_ITEMS.map((item) =>
    item.id === 'vendors' ? { ...item, count: allVendors.length } : item
  );

  return (
    <PortalSidebarLayout
      accountName={user?.ho_ten || 'Quản trị viên'}
      accountSubtitle="Quản trị viên hệ thống"
      items={sidebarItems}
      activeId="vendors"
    >
      <div className="section-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Handshake size={22} color="var(--primary)" /> Quản lý Đối tác Nhà cung cấp
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>
            Danh sách đối tác trên hệ thống — bấm vào bất kỳ Nhà cung cấp nào để xem chi tiết hồ sơ,
            hợp đồng và xử lý duyệt / chiết khấu / chấm dứt hợp tác.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Thống kê nhanh */}
      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <div className="kpi-card">
          <div className="kpi-label">Tổng hồ sơ NCC</div>
          <div className="kpi-value">{stats.total}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={15} color="#d97706" /> Chờ xét duyệt
          </div>
          <div className="kpi-value" style={{ color: '#d97706' }}>
            {stats.pending}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={15} color="#16a34a" /> Đang hợp tác
          </div>
          <div className="kpi-value" style={{ color: '#16a34a' }}>
            {stats.approved}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={15} color="#dc2626" /> Tạm ngưng / Chấm dứt
          </div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>
            {stats.suspended}
          </div>
        </div>
      </div>

      {/* Bộ lọc tìm kiếm */}
      <div className="card" style={{ marginBottom: 20 }}>
        <form
          onSubmit={handleSearch}
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
        >
          <input
            className="input"
            style={{ flex: '1 1 260px' }}
            placeholder="Tìm theo tên doanh nghiệp, mã số thuế, tên hoặc email đại diện..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <RoundedSelect
            maxWidth={230}
            value={statusFilter}
            options={VENDOR_STATUS_FILTER_OPTIONS}
            onChange={(nextVal) => setStatusFilter(nextVal)}
          />
          <button type="submit" className="btn btn-primary btn-sm" style={{ height: 40 }}>
            <Search size={15} /> Tìm kiếm
          </button>
        </form>
      </div>

      {/* Bảng danh sách hồ sơ hợp tác NCC (Chỉ xem — bấm vào dòng để sang trang Hồ sơ & Hợp đồng) */}
      <div className="card table-wrap" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
          Danh sách Nhà cung cấp ({vendors.length})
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
                <th>Doanh nghiệp &amp; Đại diện</th>
                <th>MST / Tài khoản đối soát</th>
                <th>Số KS</th>
                <th>Chiết khấu (%)</th>
                <th>Trạng thái hợp tác</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v) => {
                const st = getStatusBadge(v.trang_thai_duyet);
                return (
                  <tr
                    key={v.id_ncc}
                    style={{ cursor: 'pointer' }}
                    title="Bấm để mở trang Hồ sơ & Hợp đồng của nhà cung cấp này"
                    onClick={() =>
                      navigate('/admin/contracts', { state: { vendorId: v.id_ncc } })
                    }
                  >
                    <td style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>#{v.id_ncc}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                        {v.ten_doanh_nghiep}
                      </div>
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
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="badge badge-info">
                        <Building2 size={12} style={{ marginRight: 4 }} />
                        {v.so_khach_san || 0} KS
                      </span>
                    </td>
                    <td>
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                          alignItems: 'flex-start',
                        }}
                      >
                        <strong style={{ fontSize: 14, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {v.ty_le_chiet_khau}%
                        </strong>
                        {v.trang_thai_de_xuat === 'CHO_NCC_XAC_NHAN' &&
                          v.chiet_khau_de_xuat != null && (
                            <span className="badge badge-warning" title={v.ly_do_de_xuat || ''}>
                              Đề xuất {v.chiet_khau_de_xuat}% · Chờ NCC duyệt
                            </span>
                          )}
                        {v.trang_thai_de_xuat === 'DA_TU_CHOI' && (
                          <span className="badge badge-danger" title={v.ly_do_de_xuat || ''}>
                            NCC đã từ chối đề xuất
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </PortalSidebarLayout>
  );
}

import RevenueBarChart from '../../shared/components/RevenueBarChart';
import { formatCurrency } from '../../shared/utils/format';

export default function AdminOverviewTab({ overview, revenue }) {
  return (
    <>
      {overview && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Tổng doanh thu sàn</div>
            <div className="kpi-value" style={{ color: 'var(--primary)' }}>
              {formatCurrency(overview.don_dat_phong.tong_doanh_thu)}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Tổng {overview.don_dat_phong.tong_don} đơn đặt phòng
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Phí hoa hồng sàn</div>
            <div className="kpi-value">{formatCurrency(overview.don_dat_phong.tong_hoa_hong)}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Đã thanh toán: {formatCurrency(overview.thanh_toan.tong_da_thanh_toan)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Đối tác NCC</div>
            <div className="kpi-value">{overview.nha_cung_cap.tong_ncc}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Đã duyệt: {overview.nha_cung_cap.da_duyet} · Chờ duyệt: {overview.nha_cung_cap.cho_duyet}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Khách sạn toàn hệ thống</div>
            <div className="kpi-value">{overview.khach_san.tong_khach_san}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Đã duyệt: {overview.khach_san.da_duyet} · Chờ duyệt: {overview.khach_san.cho_duyet}
            </div>
          </div>
        </div>
      )}

      {revenue && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>
            Biểu đồ Doanh thu sàn 12 tháng (Năm {revenue.nam})
          </h2>
          <RevenueBarChart data={revenue.theo_thang} mode="admin" />
        </div>
      )}

      {revenue?.top_khach_san?.length > 0 && (
        <div className="card table-wrap">
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
            Top Khách sạn có doanh thu cao nhất
          </h2>
          <table className="table">
            <thead>
              <tr>
                <th>Khách sạn</th>
                <th>Địa điểm</th>
                <th>Số đơn</th>
                <th>Doanh thu</th>
                <th>Hoa hồng sàn</th>
              </tr>
            </thead>
            <tbody>
              {revenue.top_khach_san.map((h) => (
                <tr key={h.id_khachsan}>
                  <td>
                    <strong>{h.ten_khachsan}</strong>
                  </td>
                  <td>{h.tinh_thanh}</td>
                  <td>{h.so_don}</td>
                  <td style={{ fontWeight: 700 }}>{formatCurrency(h.doanh_thu)}</td>
                  <td style={{ color: 'var(--primary)', fontWeight: 700 }}>
                    {formatCurrency(h.phi_hoa_hong)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

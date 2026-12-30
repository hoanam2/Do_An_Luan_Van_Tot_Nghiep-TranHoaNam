import RevenueBarChart from '../../shared/components/RevenueBarChart';
import { formatCurrency } from '../../shared/utils/format';
import VendorCooperationCard from './VendorCooperationCard';

export default function VendorOverviewTab({ vendorProfile, overview, revenue, onReload }) {
  return (
    <>
      <VendorCooperationCard
        vendorProfile={vendorProfile}
        overview={overview}
        onTerminated={onReload}
      />

      {overview && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Khách sạn đang vận hành</div>
            <div className="kpi-value">{overview.khach_san.tong_khach_san}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Đã duyệt: {overview.khach_san.da_duyet} · Chờ duyệt: {overview.khach_san.cho_duyet}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Tình trạng phòng toàn hệ thống</div>
            <div className="kpi-value">{overview.phong.tong_so_phong} phòng</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Trống: {overview.phong.phong_trong} · Đang dùng: {overview.phong.dang_su_dung} · Bảo
              trì: {overview.phong.bao_tri}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Doanh thu thực nhận</div>
            <div className="kpi-value" style={{ color: 'var(--primary)' }}>
              {formatCurrency(overview.don_dat_phong.doanh_thu_thuc_nhan)}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Tổng: {formatCurrency(overview.don_dat_phong.tong_doanh_thu)} · Hoa hồng:{' '}
              {formatCurrency(overview.don_dat_phong.tong_hoa_hong)}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Đánh giá trung bình</div>
            <div className="kpi-value">{overview.danh_gia.diem_trung_binh} ★</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Tổng {overview.danh_gia.tong_danh_gia} lượt đánh giá
            </div>
          </div>
        </div>
      )}

      {revenue && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>
            Biểu đồ doanh thu 12 tháng (Năm {revenue.nam})
          </h2>
          <RevenueBarChart data={revenue.theo_thang} mode="vendor" />
        </div>
      )}

      {revenue?.theo_khach_san?.length > 0 && (
        <div className="card table-wrap">
          <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>
            Hiệu quả doanh thu theo từng khách sạn
          </h2>
          <table className="table">
            <thead>
              <tr>
                <th>Khách sạn</th>
                <th>Số đơn</th>
                <th>Tổng doanh thu</th>
                <th>Phí hoa hồng sàn</th>
                <th>Thực nhận</th>
              </tr>
            </thead>
            <tbody>
              {revenue.theo_khach_san.map((item) => (
                <tr key={item.id_khachsan}>
                  <td>
                    <strong>{item.ten_khachsan}</strong>
                  </td>
                  <td>{item.so_don}</td>
                  <td>{formatCurrency(item.doanh_thu)}</td>
                  <td style={{ color: '#b45309' }}>{formatCurrency(item.phi_hoa_hong)}</td>
                  <td style={{ fontWeight: 800, color: 'var(--primary)' }}>
                    {formatCurrency(item.thuc_nhan)}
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

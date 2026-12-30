import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../utils/format';

const formatAxisVnd = (val) => {
  const num = Number(val) || 0;
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(num % 1_000_000 === 0 ? 0 : 1)}tr`;
  if (num >= 1_000) return `${Math.round(num / 1_000)}k`;
  return `${num}`;
};

/**
 * Biểu đồ cột doanh thu 12 tháng dùng thư viện Recharts.
 * Tái sử dụng cho cả Kênh Nhà cung cấp (VendorDashboardPage) và Quản trị viên (AdminDashboardPage).
 */
export default function RevenueBarChart({ data = [], mode = 'vendor' }) {
  const chartData = (data || []).map((m) => ({
    label: `T${m.thang}`,
    thang: m.thang,
    doanh_thu: Number(m.doanh_thu) || 0,
    thuc_nhan_ncc: Number(m.thuc_nhan_ncc) || 0,
    phi_hoa_hong: Number(m.phi_hoa_hong) || 0,
    so_don: Number(m.so_don) || 0,
  }));

  return (
    <div style={{ width: '100%', height: 250, marginTop: 12 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#64748b', fontWeight: 600 }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={formatAxisVnd}
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            cursor={{ fill: 'rgba(37, 99, 235, 0.06)' }}
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #e2e8f0',
              boxShadow: '0 10px 24px rgba(15, 23, 42, 0.12)',
              fontSize: 13,
            }}
            labelFormatter={(label) => `Tháng ${String(label).replace('T', '')}`}
            formatter={(value, name) => {
              if (name === 'doanh_thu') return [formatCurrency(value), 'Tổng doanh thu'];
              if (name === 'thuc_nhan_ncc') return [formatCurrency(value), 'Thực nhận NCC'];
              if (name === 'phi_hoa_hong') return [formatCurrency(value), 'Hoa hồng sàn'];
              return [value, name];
            }}
          />
          <Bar
            dataKey="doanh_thu"
            name="doanh_thu"
            fill="#2563eb"
            radius={[8, 8, 0, 0]}
            maxBarSize={38}
          />
          {mode === 'vendor' ? (
            <Bar
              dataKey="thuc_nhan_ncc"
              name="thuc_nhan_ncc"
              fill="#60a5fa"
              radius={[8, 8, 0, 0]}
              maxBarSize={38}
            />
          ) : (
            <Bar
              dataKey="phi_hoa_hong"
              name="phi_hoa_hong"
              fill="#10b981"
              radius={[8, 8, 0, 0]}
              maxBarSize={38}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

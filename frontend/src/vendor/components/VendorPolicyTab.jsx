import { useEffect, useState } from 'react';
import { RotateCcw, Save, ScrollText } from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import HotelPolicySection from '../../shared/components/HotelPolicySection';

const DEFAULT_POLICY = {
  gio_theo_gio_tu: '09:00',
  gio_theo_gio_den: '22:00',
  gio_qua_dem_nhan: '22:00',
  gio_qua_dem_tra: '12:00',
  gio_theo_ngay_nhan: '14:00',
  gio_theo_ngay_tra: '12:00',
  huy_theo_gio_truoc_gio: 1,
  huy_qua_dem_truoc_gio: '20:00',
  quy_dinh_phu_thu:'',
  quy_dinh_chung: '',
};

export default function VendorPolicyTab({ hotel, renderHotelSelector, onUpdated, onError }) {
  const [form, setForm] = useState(DEFAULT_POLICY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      ...DEFAULT_POLICY,
      ...(hotel?.chinh_sach || {}),
    });
  }, [hotel]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!hotel) return;
    setSaving(true);
    onError?.('');
    try {
      const res = await apiClient.put(`/hotels/${hotel.id_khachsan}/policy`, {
        ...form,
        huy_theo_gio_truoc_gio: Number(form.huy_theo_gio_truoc_gio),
      });
      toast.success(res.data?.message || 'Đã lưu chính sách khách sạn!');
      await onUpdated?.();
    } catch (err) {
      onError?.(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    setForm({ ...DEFAULT_POLICY });
    toast.info('Đã khôi phục mẫu chính sách mặc định.');
  };

  return (
    <div className="card">
      <div className="section-header" style={{ marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ScrollText size={19} color="#0f766e" /> Tùy chỉnh Chính sách Khách sạn
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 2 }}>
            Thiết lập khung giờ nhận/trả phòng, mốc hủy phòng miễn phí, phụ thu và nội quy riêng cho
            từng cơ sở lưu trú. Thay đổi sẽ hiển thị ngay trên trang chi tiết và trang thanh toán.
          </p>
        </div>
      </div>

      {renderHotelSelector?.({ centered: true })}

      {!hotel ? (
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 14 }}>
          Vui lòng chọn một khách sạn để tùy chỉnh chính sách.
        </p>
      ) : (
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20, marginTop: 18 }}>
          {/* 1. Khung giờ nhận / trả phòng */}
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>
              1. Giờ nhận / trả phòng
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <div className="field">
                <label>Theo giờ — Bắt đầu từ</label>
                <input
                  type="time"
                  className="input"
                  required
                  value={form.gio_theo_gio_tu}
                  onChange={(e) => setForm({ ...form, gio_theo_gio_tu: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Theo giờ — Kết thúc lúc</label>
                <input
                  type="time"
                  className="input"
                  required
                  value={form.gio_theo_gio_den}
                  onChange={(e) => setForm({ ...form, gio_theo_gio_den: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Qua đêm — Giờ nhận phòng</label>
                <input
                  type="time"
                  className="input"
                  required
                  value={form.gio_qua_dem_nhan}
                  onChange={(e) => setForm({ ...form, gio_qua_dem_nhan: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Qua đêm — Giờ trả phòng</label>
                <input
                  type="time"
                  className="input"
                  required
                  value={form.gio_qua_dem_tra}
                  onChange={(e) => setForm({ ...form, gio_qua_dem_tra: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Theo ngày — Giờ nhận phòng</label>
                <input
                  type="time"
                  className="input"
                  required
                  value={form.gio_theo_ngay_nhan}
                  onChange={(e) => setForm({ ...form, gio_theo_ngay_nhan: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Theo ngày — Giờ trả phòng</label>
                <input
                  type="time"
                  className="input"
                  required
                  value={form.gio_theo_ngay_tra}
                  onChange={(e) => setForm({ ...form, gio_theo_ngay_tra: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* 2. Chính sách hủy phòng miễn phí */}
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>
              2. Chính sách hủy phòng miễn phí
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
              <div className="field">
                <label>Đặt theo giờ — Miễn phí hủy trước (số giờ)</label>
                <input
                  type="number"
                  min={0}
                  max={24}
                  className="input"
                  required
                  value={form.huy_theo_gio_truoc_gio}
                  onChange={(e) => setForm({ ...form, huy_theo_gio_truoc_gio: e.target.value })}
                />
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  VD: Nhập 1 nghĩa là khách hủy miễn phí trước 1 giờ so với giờ nhận phòng.
                </span>
              </div>
              <div className="field">
                <label>Đặt qua đêm / theo ngày — Miễn phí hủy trước giờ</label>
                <input
                  type="time"
                  className="input"
                  required
                  value={form.huy_qua_dem_truoc_gio}
                  onChange={(e) => setForm({ ...form, huy_qua_dem_truoc_gio: e.target.value })}
                />
                <span style={{ fontSize: 12, color: '#64748b' }}>
                  Mốc giờ hủy miễn phí trong ngày nhận phòng (mặc định 20:00).
                </span>
              </div>
            </div>
          </div>

          {/* 3. Phụ thu & Quy định chung */}
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid #e2e8f0', background: '#f8fafc' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 12 }}>
              3. Phụ thu &amp; Nội quy khách sạn
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label>Chính sách phụ thu</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  className="textarea"
                  value={form.quy_dinh_phu_thu}
                  onChange={(e) => setForm({ ...form, quy_dinh_phu_thu: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Quy định chung khác của khách sạn (tùy chọn)</label>
                <textarea
                  rows={3}
                  maxLength={1200}
                  className="textarea"
                  placeholder="VD: Vui lòng mang theo CCCD/Hộ chiếu khi nhận phòng. Không hút thuốc trong phòng kín. Giữ yên tĩnh sau 22:00..."
                  value={form.quy_dinh_chung}
                  onChange={(e) => setForm({ ...form, quy_dinh_chung: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline" onClick={handleResetDefault}>
              <RotateCcw size={15} /> Khôi phục mặc định
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Đang lưu...' : 'Lưu chính sách'}
            </button>
          </div>

          {/* Xem trước giao diện hiển thị cho khách */}
          <div style={{ borderTop: '1px dashed #cbd5e1', paddingTop: 12 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#64748b', marginBottom: -20 }}>
              XEM TRƯỚC HIỂN THỊ TRÊN TRANG KHÁCH HÀNG
            </div>
            <HotelPolicySection policy={form} />
          </div>
        </form>
      )}
    </div>
  );
}

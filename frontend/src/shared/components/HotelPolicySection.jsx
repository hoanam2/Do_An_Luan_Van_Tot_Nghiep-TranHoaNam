/**
 * Component hiển thị Chính sách nhận / trả phòng & nội quy riêng của từng khách sạn.
 */
export default function HotelPolicySection({ policy }) {
  const p = policy || {};
  const hourlyRange = `${p.gio_theo_gio_tu || '09:00'} – ${p.gio_theo_gio_den || '22:00'}`;
  const overnightRange = `${p.gio_qua_dem_nhan || '22:00'} – ${p.gio_qua_dem_tra || '12:00'}`;
  const dailyRange = `${p.gio_theo_ngay_nhan || '14:00'} – ${p.gio_theo_ngay_tra || '12:00'}`;
  const cancelHours = Number.isFinite(Number(p.huy_theo_gio_truoc_gio))
    ? Number(p.huy_theo_gio_truoc_gio)
    : 1;
  const cancelOvernightTime = p.huy_qua_dem_truoc_gio;
  const surchargeNote =p.quy_dinh_phu_thu;

  return (
    <section id="sec-policy" style={{ marginTop: 38, fontWeight: 700 }}>
      <h2 className="section-title" style={{ marginBottom: 16 }}>
        Chính sách nhận / trả phòng
      </h2>

      <div className="hd-policy-grid">
        <div>
          <div className="hd-policy-title">Theo giờ</div>
          <div className="hd-policy-time">{hourlyRange}</div>
        </div>
        <div>
          <div className="hd-policy-title">Qua đêm</div>
          <div className="hd-policy-time">{overnightRange}</div>
        </div>
        <div>
          <div className="hd-policy-title">Theo ngày</div>
          <div className="hd-policy-time">{dailyRange}</div>
        </div>
      </div>

      <p style={{ marginTop: 14, fontSize: 13.5, color: '#64748b', fontWeight: 500, lineHeight: 1.65 }}>
        {surchargeNote} <br/>
        Miễn phí hủy phòng đặt theo giờ trước{' '}<strong style={{ color: '#0f172a' }}>{cancelHours} giờ</strong> so với giờ nhận phòng và
        qua đêm trước <strong style={{ color: '#0f172a' }}>{cancelOvernightTime}</strong> ngày nhận
        phòng.
      </p>

      {p.quy_dinh_chung && (
        <p style={{ marginTop: 8, fontSize: 13.5, color: '#475569', fontWeight: 500, lineHeight: 1.65 }}>
          <strong style={{ color: '#0f172a' }}>Quy định chung:</strong> {p.quy_dinh_chung}
        </p>
      )}
    </section>
  );
}

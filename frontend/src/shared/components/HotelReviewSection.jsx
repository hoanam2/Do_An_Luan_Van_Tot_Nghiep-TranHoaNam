import { useState } from 'react';
import { ChevronRight, Heart, Smile, Sparkles } from 'lucide-react';

export default function HotelReviewSection({
  hotelName,
  displayScore,
  totalReviews,
  reviews = [],
  aiSummary,
  loadingSummary,
  onLoadAiSummary,
}) {
  const [showAllReviews, setShowAllReviews] = useState(false);

  const criteria = [
    { label: 'Độ sạch sẽ', val: Math.min(5, Number(displayScore) || 4.8) },
    { label: 'Tiện nghi', val: Math.min(5, Math.max(4, (Number(displayScore) || 4.8) - 0.1)) },
    { label: 'Dịch vụ', val: Math.min(5, (Number(displayScore) || 4.8) + 0.1) },
  ];

  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 3);

  return (
    <section id="sec-reviews" style={{ marginTop: 38 }}>
      <div className="section-header" style={{ marginBottom: 18 }}>
        <h2 className="section-title">Đánh giá từ khách đã lưu trú</h2>
      </div>

      <div className="hd-review-top">
        <div className="hd-score-box-wrap">
          <div className="hd-score-big">{displayScore}</div>
          <div>
            <div className="hd-score-label" fontsize="20px" style={{ fontWeight: 700, textAlign: 'center' }}>
              Xuất sắc
            </div>
          </div>
        </div>

        <div className="hd-bars-col">
          {criteria.map((item) => {
            return (
              <div className="hd-bar-row" key={item.label}>
                <span
                  className="hd-bar-name"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  {item.label}:
                </span>
                <div className="hd-bar-track">
                  <div className="hd-bar-fill" style={{ width: `${(item.val / 5) * 100}%` }} />
                </div>
                <span className="hd-bar-val">{item.val.toFixed(1)}/5</span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="hd-review-cards">
        {reviews.length === 0 ? (
          <div className="card" style={{ gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
            Chưa có đánh giá nào từ khách hàng.
          </div>
        ) : (
          visibleReviews.map((rv) => (
            <div className="hd-review-card" key={rv.id_danhgia}>
              <div className="hd-review-head">
                <div className="hd-review-avatar">
                  {(rv.ho_ten || 'K').trim().charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{rv.ho_ten}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    Khách đã lưu trú tại {hotelName}
                  </div>
                </div>
              </div>
              <div style={{ color: '#f59e0b', fontSize: 14, margin: '8px 0 6px' }}>
                {'★'.repeat(rv.so_sao)}
                {'☆'.repeat(5 - rv.so_sao)}
              </div>
              <p style={{ fontSize: 13.5, color: '#334155', lineHeight: 1.5 }}>{rv.noi_dung}</p>
              {rv.phan_hoi_ncc && (
                <div
                  style={{
                    marginTop: 10,
                    padding: '8px 10px',
                    background: '#f0fdfa',
                    borderLeft: '3px solid #0f766e',
                    borderRadius: 6,
                    fontSize: 12.5,
                  }}
                >
                  <strong>Phản hồi từ khách sạn:</strong> {rv.phan_hoi_ncc}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {reviews.length > 3 && (
        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            onClick={() => setShowAllReviews((v) => !v)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              fontSize: 14,
              fontWeight: 700,
              color: 'var(--text)',
              textDecoration: 'underline',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            {showAllReviews ? 'Thu gọn' : `Xem thêm (${reviews.length})`} <ChevronRight size={15} />
          </button>
        </div>
      )}
    </section>
  );
}

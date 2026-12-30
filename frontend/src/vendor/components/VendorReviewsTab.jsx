import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';

export default function VendorReviewsTab({
  selectedHotelId,
  reviews = [],
  renderHotelSelector,
  onReloadHotel,
  onError,
}) {
  const [replyDrafts, setReplyDrafts] = useState({});

  useEffect(() => {
    const drafts = {};
    reviews.forEach((rv) => {
      drafts[rv.id_danhgia] = rv.phan_hoi_ncc || '';
    });
    setReplyDrafts(drafts);
  }, [reviews]);

  const handleReplyReview = async (reviewId) => {
    const text = String(replyDrafts[reviewId] || '').trim();
    if (!text) return;
    onError?.('');
    try {
      await apiClient.patch(`/reviews/${reviewId}/reply`, { phan_hoi_ncc: text });
      toast.success('Đã gửi phản hồi đánh giá của khách hàng!');
      await onReloadHotel?.(selectedHotelId);
    } catch (err) {
      onError?.(getErrorMessage(err));
    }
  };

  return (
    <div className="card">
      <div
        className="section-header"
        style={{ marginBottom: 16, justifyContent: 'center', textAlign: 'center' }}
      >
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>Đánh giá &amp; Phản hồi khách hàng</h2>
      </div>
      <div style={{ marginBottom: 22 }}>{renderHotelSelector?.({ centered: true })}</div>

      {reviews.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          Khách sạn này chưa có đánh giá nào.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {reviews.map((rv) => (
            <div
              key={rv.id_danhgia}
              style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <strong>{rv.ho_ten}</strong>
                <span className="badge badge-warn">{rv.so_sao} ★</span>
              </div>
              <p style={{ fontSize: 14, marginBottom: 10 }}>{rv.noi_dung}</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  placeholder="Nhập lời phản hồi của khách sạn..."
                  value={replyDrafts[rv.id_danhgia] ?? ''}
                  onChange={(e) =>
                    setReplyDrafts({ ...replyDrafts, [rv.id_danhgia]: e.target.value })
                  }
                />
                <button
                  className="btn btn-primary btn-sm"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => handleReplyReview(rv.id_danhgia)}
                >
                  Gửi phản hồi
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

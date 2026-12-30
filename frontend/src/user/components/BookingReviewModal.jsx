import { useState } from 'react';
import { ChevronDown, Heart, Info, Smile, Sparkles, Star, X } from 'lucide-react';
import { getHotelCover } from '../../shared/utils/format';

const CRITERIA = [
  { key: 'cleanliness', label: 'Độ sạch sẽ', icon: Sparkles },
  { key: 'facilities', label: 'Tiện nghi', icon: Smile },
  { key: 'services', label: 'Dịch vụ', icon: Heart },
];

export default function BookingReviewModal({ booking, onClose, onSubmit, submitting = false }) {
  const [scores, setScores] = useState({ cleanliness: 5, facilities: 5, services: 5 });
  const [comment, setComment] = useState('');
  const [showPolicy, setShowPolicy] = useState(false);

  if (!booking) return null;

  const avgScore = Math.max(
    1,
    Math.min(5, Math.round((scores.cleanliness + scores.facilities + scores.services) / 3))
  );
  const canSubmit = comment.trim().length >= 10 && !submitting;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      so_sao: avgScore,
      noi_dung: comment.trim(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={() => !submitting && onClose()}>
      <div className="modal-box brv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="brv-header">
          <h2 className="brv-title">Đánh giá khách sạn</h2>
          <button
            type="button"
            className="brv-close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        <div className="brv-hotel-box">
          <img
            src={getHotelCover(booking.id_khachsan)}
            alt={booking.ten_khachsan}
            className="brv-hotel-thumb"
          />
          <div style={{ minWidth: 0 }}>
            <div className="brv-hotel-name">{booking.ten_khachsan}</div>
            <div className="brv-room-name">
              {booking.ten_loaiphong || `${booking.so_phong || 1} phòng lưu trú`}
            </div>
          </div>
        </div>

        <p className="brv-hint">
          Chia sẻ đánh giá và cảm nhận của bạn (tối thiểu 10 ký tự) để giúp khách hàng khác trên{' '}
          <strong style={{ color: '#0f766e' }}>StayWithUs</strong> chọn phòng tốt hơn.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="brv-criteria-list">
            {CRITERIA.map(({ key, label, icon: Icon }) => (
              <div className="brv-criteria-row" key={key}>
                <span className="brv-criteria-lbl">
                  <Icon size={16} color="#0f766e" />
                  <span>{label}</span>
                </span>
                <div className="brv-stars">
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const active = scores[key] >= starVal;
                    return (
                      <button
                        key={starVal}
                        type="button"
                        className="brv-star-btn"
                        onClick={() => setScores((prev) => ({ ...prev, [key]: starVal }))}
                        aria-label={`${label} ${starVal} sao`}
                      >
                        <Star
                          size={22}
                          fill={active ? '#f59e0b' : '#e2e8f0'}
                          color={active ? '#f59e0b' : '#e2e8f0'}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="brv-textarea-wrap">
            <label className="brv-textarea-lbl">Chia sẻ cảm nhận của bạn</label>
            <div className="brv-textarea-box">
              <textarea
                rows={3}
                maxLength={500}
                placeholder="Hãy chia sẻ trải nghiệm của bạn về phòng, độ sạch sẽ và thái độ phục vụ..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <span className="brv-char-count">{comment.length} / 500</span>
            </div>
          </div>

          <button
            type="button"
            className="brv-policy-toggle"
            onClick={() => setShowPolicy((v) => !v)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Info size={14} /> Chính sách đánh giá của StayWithUs
            </span>
            <ChevronDown
              size={15}
              style={{
                transform: showPolicy ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.15s',
              }}
            />
          </button>

          {showPolicy && (
            <div className="brv-policy-body">
              Chỉ khách hàng đã hoàn thành lưu trú thực tế mới có thể gửi đánh giá. Đánh giá trung
              thực sẽ giúp hệ thống AI của StayWithUs tóm tắt chất lượng khách sạn chính xác hơn.
            </div>
          )}

          <div className="brv-footer">
            <div className="brv-avg-pill">
              Điểm trung bình: <strong>{avgScore}.0 / 5 ★</strong>
            </div>
            <button type="submit" className="btn btn-primary brv-submit-btn" disabled={!canSubmit}>
              {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

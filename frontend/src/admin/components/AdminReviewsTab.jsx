import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, MessageSquare, Search, Star } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '../../shared/api/client';
import RoundedSelect from '../../shared/components/RoundedSelect';
import { getStatusBadge } from '../../shared/utils/format';
import { moderateReviewStatus } from '../services/admin.service';

const INITIAL_VISIBLE = 15;

/**
 * Tab Kiểm duyệt Đánh giá khách hàng cho Quản trị viên (Admin).
 * Cho phép xem toàn bộ nhận xét trên sàn và ẩn/hiện các đánh giá vi phạm hoặc spam.
 */
export default function AdminReviewsTab({ reviews = [], onUpdated }) {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [starFilter, setStarFilter] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return reviews
      .filter((r) => {
        if (statusFilter === 'VI_PHAM') {
          if (!r.vi_pham_tu_dong && r.trang_thai_duyet !== 'CHO_DUYET') return false;
        } else if (statusFilter && r.trang_thai_duyet !== statusFilter) {
          return false;
        }
        if (starFilter && String(r.so_sao) !== starFilter) return false;
        if (!q) return true;
        return (
          String(r.ten_khachsan || '').toLowerCase().includes(q) ||
          String(r.khach_ho_ten || '').toLowerCase().includes(q) ||
          String(r.khach_email || '').toLowerCase().includes(q) ||
          String(r.noi_dung || '').toLowerCase().includes(q)
        );
      })
      // Ưu tiên đưa các đánh giá nghi vi phạm / chờ duyệt lên đầu danh sách
      .sort((a, b) => {
        const aFlag = a.trang_thai_duyet === 'CHO_DUYET' || a.vi_pham_tu_dong ? 1 : 0;
        const bFlag = b.trang_thai_duyet === 'CHO_DUYET' || b.vi_pham_tu_dong ? 1 : 0;
        if (aFlag !== bFlag) return bFlag - aFlag;
        return Number(b.id_danhgia) - Number(a.id_danhgia);
      });
  }, [reviews, keyword, statusFilter, starFilter]);

  const visibleList = showAll ? filtered : filtered.slice(0, INITIAL_VISIBLE);
  const visibleCount = reviews.filter((r) => r.trang_thai_duyet === 'HIEN_THI').length;
  const flaggedCount = reviews.filter(
    (r) => r.trang_thai_duyet === 'CHO_DUYET' || r.vi_pham_tu_dong
  ).length;
  const hiddenCount = reviews.filter((r) => r.trang_thai_duyet === 'AN').length;

  const handleSetModerationStatus = async (review, nextStatus) => {
    setBusyId(review.id_danhgia);
    try {
      const res = await moderateReviewStatus(review.id_danhgia, nextStatus);
      toast.success(
        res?.message ||
          `Đã chuyển đánh giá #${review.id_danhgia} sang "${getStatusBadge(nextStatus).label}".`
      );
      if (onUpdated) await onUpdated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="kpi-card" style={{ borderLeft: '4px solid #2563eb' }}>
          <div className="kpi-label">Tổng đánh giá toàn sàn</div>
          <div className="kpi-value">{reviews.length}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #16a34a' }}>
          <div className="kpi-label">Đang hiển thị</div>
          <div className="kpi-value" style={{ color: '#15803d' }}>{visibleCount}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #d97706' }}>
          <div className="kpi-label">Nghi vi phạm / Chờ duyệt</div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{flaggedCount}</div>
        </div>
        <div className="kpi-card" style={{ borderLeft: '4px solid #64748b' }}>
          <div className="kpi-label">Đang ẩn (vi phạm/spam)</div>
          <div className="kpi-value" style={{ color: '#475569' }}>{hiddenCount}</div>
        </div>
      </div>

      {flaggedCount > 0 && statusFilter !== 'VI_PHAM' && (
        <div
          className="alert"
          style={{
            background: '#fffbeb',
            border: '1px solid #fcd34d',
            color: '#92400e',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={17} style={{ flexShrink: 0, color: '#d97706' }} />
            <span>
              Bộ lọc tự động phát hiện <strong>{flaggedCount}</strong> đánh giá nghi vi phạm hoặc
              đang chờ duyệt (đã được ưu tiên đưa lên đầu danh sách).
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ borderColor: '#d97706', color: '#92400e', background: '#ffffff' }}
            onClick={() => setStatusFilter('VI_PHAM')}
          >
            Chỉ xem đánh giá nghi vi phạm
          </button>
        </div>
      )}

      <div className="card" style={{ padding: 20 }}>
        <div style={{ marginBottom: 14 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={18} color="#2563eb" /> Kiểm duyệt Đánh giá khách hàng ({filtered.length})
          </h2>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
            Ẩn các nhận xét spam, ngôn từ không phù hợp hoặc đánh giá vi phạm chính sách nền tảng.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 1.5fr) minmax(150px, 0.8fr) minmax(140px, 0.7fr)',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              color="#64748b"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Tìm theo tên khách sạn, khách hàng, nội dung..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <RoundedSelect
            value={statusFilter}
            options={[
              { value: '', label: 'Tất cả trạng thái' },
              { value: 'VI_PHAM', label: '⚠ Nghi vi phạm / Chờ duyệt' },
              { value: 'CHO_DUYET', label: 'Chờ duyệt' },
              { value: 'HIEN_THI', label: 'Hiển thị' },
              { value: 'AN', label: 'Đang ẩn' },
            ]}
            onChange={(nextVal) => setStatusFilter(nextVal)}
          />

          <RoundedSelect
            value={starFilter}
            options={[
              { value: '', label: 'Tất cả số sao' },
              ...[5, 4, 3, 2, 1].map((s) => ({
                value: String(s),
                label: `${s} sao`,
              })),
            ]}
            onChange={(nextVal) => setStarFilter(nextVal)}
          />
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 32, color: '#64748b' }}>
            Không có đánh giá nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Khách hàng</th>
                    <th>Khách sạn</th>
                    <th>Đánh giá &amp; Nội dung</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: 'center' }}>Kiểm duyệt</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleList.map((r) => {
                    const st = getStatusBadge(r.trang_thai_duyet);
                    const isHidden = r.trang_thai_duyet === 'AN';
                    const isPending = r.trang_thai_duyet === 'CHO_DUYET';
                    const isFlagged = Boolean(r.vi_pham_tu_dong || isPending);
                    return (
                      <tr
                        key={r.id_danhgia}
                        style={isFlagged && !isHidden ? { background: '#fffbeb' } : undefined}
                      >
                        <td style={{ whiteSpace: 'nowrap' }}>#{r.id_danhgia}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{r.khach_ho_ten}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{r.khach_email}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{r.ten_khachsan}</div>
                          {r.ten_doanh_nghiep && (
                            <div style={{ fontSize: 12, color: '#64748b' }}>{r.ten_doanh_nghiep}</div>
                          )}
                        </td>
                        <td style={{ maxWidth: 360 }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: '#b45309', marginBottom: 4 }}>
                            <Star size={13} fill="#f59e0b" color="#f59e0b" /> {r.so_sao} / 5
                          </div>
                          <div style={{ fontSize: 13.5, color: '#1e293b', lineHeight: 1.45 }}>
                            {r.noi_dung || <span style={{ color: '#94a3b8' }}>(Không có nhận xét)</span>}
                          </div>
                          {r.vi_pham_tu_dong && r.ly_do_vi_pham?.length > 0 && (
                            <div
                              style={{
                                marginTop: 6,
                                fontSize: 12,
                                color: '#b91c1c',
                                background: '#fef2f2',
                                border: '1px solid #fecaca',
                                borderRadius: 8,
                                padding: '4px 8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                              }}
                            >
                              <AlertTriangle size={12} style={{ flexShrink: 0 }} />
                              <span>Tự động phát hiện: {r.ly_do_vi_pham.join(' · ')}</span>
                            </div>
                          )}
                          {r.phan_hoi_ncc && (
                            <div style={{ fontSize: 12, color: '#0369a1', marginTop: 4 }}>
                              Phản hồi KS: {r.phan_hoi_ncc}
                            </div>
                          )}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                        </td>
                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: 6 }}>
                            {isPending ? (
                              <>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={busyId === r.id_danhgia}
                                  onClick={() => handleSetModerationStatus(r, 'HIEN_THI')}
                                >
                                  <CheckCircle2 size={13} /> Duyệt hiện
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  disabled={busyId === r.id_danhgia}
                                  onClick={() => handleSetModerationStatus(r, 'AN')}
                                >
                                  <EyeOff size={13} /> Ẩn đi
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                className={`btn btn-sm ${isHidden ? 'btn-primary' : 'btn-outline'}`}
                                disabled={busyId === r.id_danhgia}
                                onClick={() =>
                                  handleSetModerationStatus(r, isHidden ? 'HIEN_THI' : 'AN')
                                }
                              >
                                {isHidden ? (
                                  <>
                                    <Eye size={13} /> Hiện lại
                                  </>
                                ) : (
                                  <>
                                    <EyeOff size={13} /> Ẩn đi
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filtered.length > INITIAL_VISIBLE && (
              <div style={{ textAlign: 'center', marginTop: 16 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ borderRadius: 999, padding: '7px 22px' }}
                  onClick={() => setShowAll((prev) => !prev)}
                >
                  {showAll
                    ? 'Thu gọn danh sách'
                    : `Xem thêm ${filtered.length - INITIAL_VISIBLE} đánh giá`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Mail,
  PauseCircle,
  Percent,
  PowerOff,
  Wallet,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import apiClient, { getErrorMessage } from '../../shared/api/client';
import { formatCurrency } from '../../shared/utils/format';

/**
 * Thẻ Trạng thái Hợp tác với StayWithUs ở tab Tổng quan của Nhà cung cấp.
 * Hiển thị trạng thái hợp tác, đề xuất hoa hồng 2 chiều, đối soát tài chính & lối tắt sang trang Hợp đồng.
 */
export default function VendorCooperationCard({
  vendorProfile,
  overview,
  onTerminated,
}) {
  const [proposalLoading, setProposalLoading] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  if (!vendorProfile) return null;

  const status = String(vendorProfile.trang_thai_duyet || '').toUpperCase();
  const isCooperating = status === 'DA_DUYET';
  const isPaused = status === 'TAM_NGUNG';
  const hasPendingProposal =
    String(vendorProfile.trang_thai_de_xuat || '').toUpperCase() === 'CHO_NCC_XAC_NHAN' &&
    vendorProfile.chiet_khau_de_xuat != null;

  const totalRevenue = Number(overview?.don_dat_phong?.tong_doanh_thu || 0);
  const totalCommission = Number(overview?.don_dat_phong?.tong_hoa_hong || 0);
  const totalNet = Number(overview?.don_dat_phong?.doanh_thu_thuc_nhan || 0);
  const onlineRevenue = Number(overview?.don_dat_phong?.doanh_thu_online || 0);
  const onlineNet = Number(overview?.don_dat_phong?.thuc_nhan_online || 0);
  const cashRevenue = Number(overview?.don_dat_phong?.doanh_thu_tien_mat || 0);
  const cashCommission = Number(overview?.don_dat_phong?.hoa_hong_tien_mat || 0);
  const settlementBalance = Number(
    overview?.don_dat_phong?.so_du_quyet_toan ?? onlineNet - cashCommission
  );

  const handleRespondProposal = async (action) => {
    setProposalLoading(true);
    try {
      const res = await apiClient.post('/vendors/me/commission-proposal/respond', {
        hanh_dong: action,
        ly_do_tu_choi: action === 'REJECT' ? rejectReason.trim() || undefined : undefined,
      });
      toast.success(
        res.data?.message ||
          (action === 'ACCEPT'
            ? 'Đã đồng ý áp dụng tỷ lệ chiết khấu mới.'
            : 'Đã từ chối đề xuất thay đổi chiết khấu.')
      );
      setShowRejectBox(false);
      setRejectReason('');
      if (onTerminated) await onTerminated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setProposalLoading(false);
    }
  };

  const cardTheme = isCooperating
    ? {
        border: '#bbf7d0',
        bg: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 55%)',
        pillBg: '#dcfce7',
        pillColor: '#166534',
        icon: <CheckCircle2 size={14} />,
        label: 'Đang hợp tác với StayWithUs',
      }
    : isPaused
      ? {
          border: '#fde68a',
          bg: 'linear-gradient(135deg, #fffbeb 0%, #ffffff 55%)',
          pillBg: '#fef3c7',
          pillColor: '#92400e',
          icon: <PauseCircle size={14} />,
          label: 'Đang tạm ngưng dịch vụ',
        }
      : {
          border: '#fecaca',
          bg: 'linear-gradient(135deg, #fef2f2 0%, #ffffff 55%)',
          pillBg: '#fee2e2',
          pillColor: '#991b1b',
          icon: <PowerOff size={14} />,
          label: 'Đã chấm dứt hợp tác với StayWithUs',
        };

  return (
    <div
      className="card"
      style={{
        marginBottom: 24,
        border: `1px solid ${cardTheme.border}`,
        background: cardTheme.bg,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                fontWeight: 800,
                padding: '4px 12px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                background: cardTheme.pillBg,
                color: cardTheme.pillColor,
              }}
            >
              {cardTheme.icon}
              {cardTheme.label}
            </span>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: '#c2410c',
                background: '#ffedd5',
                padding: '4px 10px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
              }}
            >
              Chiết khấu sàn: {vendorProfile.ty_le_chiet_khau}%
            </span>
          </div>

          <h2
            style={{
              fontSize: 18,
              fontWeight: 800,
              color: '#0f172a',
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Building2 size={18} color="#0284c7" />
            {vendorProfile.ten_doanh_nghiep}
          </h2>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
            MST: <strong>{vendorProfile.ma_so_thue}</strong> · Tài khoản nhận tiền:{' '}
            <strong>{vendorProfile.so_tai_khoan}</strong>
          </p>
        </div>

        <Link
          to="/vendor/contract"
          className="btn btn-outline btn-sm"
          style={{
            background: '#ffffff',
            borderRadius: 10,
          }}
        >
          <FileText size={14} /> Xem hợp đồng & Quản lý hợp tác
        </Link>
      </div>

      {/* Thông báo Đề xuất điều chỉnh tỷ lệ chiết khấu từ Admin */}
      {hasPendingProposal && (
        <div
          style={{
            background: '#fffbeb',
            border: '1.5px solid #fcd34d',
            borderRadius: 12,
            padding: '14px 16px',
            marginBottom: 16,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ flex: 1, minWidth: 240 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontWeight: 800,
                  color: '#92400e',
                  fontSize: 14,
                }}
              >
                <Mail size={16} /> Đề xuất điều chỉnh chiết khấu từ Quản trị viên StayWithUs
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 6,
                  fontSize: 14,
                }}
              >
                <span style={{ color: '#64748b' }}>Mức hiện tại:</span>
                <strong>{vendorProfile.ty_le_chiet_khau}%</strong>
                <ArrowRight size={14} color="#b45309" />
                <span style={{ color: '#64748b' }}>Mức đề xuất mới:</span>
                <strong style={{ color: '#b45309', fontSize: 15 }}>
                  {vendorProfile.chiet_khau_de_xuat}%
                </strong>
              </div>
              {vendorProfile.ly_do_de_xuat && (
                <p style={{ fontSize: 13, color: '#78350f', marginTop: 6, marginBottom: 0 }}>
                  <strong>Lý do:</strong> {vendorProfile.ly_do_de_xuat}
                </p>
              )}
              <p style={{ fontSize: 12, color: '#92400e', marginTop: 4, marginBottom: 0 }}>
                Mức chiết khấu mới chỉ có hiệu lực cho các đơn phát sinh sau khi bạn bấm Đồng ý.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={proposalLoading}
                onClick={() => handleRespondProposal('ACCEPT')}
              >
                <CheckCircle2 size={14} /> Đồng ý áp dụng
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ borderColor: '#dc2626', color: '#dc2626', background: '#fff' }}
                disabled={proposalLoading}
                onClick={() => setShowRejectBox((v) => !v)}
              >
                <XCircle size={14} /> Từ chối
              </button>
            </div>
          </div>

          {showRejectBox && (
            <div
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTop: '1px dashed #fcd34d',
                display: 'flex',
                gap: 8,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <input
                className="input"
                style={{ flex: 1, minWidth: 220, background: '#fff' }}
                placeholder="Nhập lý do từ chối đề xuất (tùy chọn)..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                disabled={proposalLoading}
              />
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={proposalLoading}
                onClick={() => handleRespondProposal('REJECT')}
              >
                {proposalLoading ? 'Đang gửi...' : 'Xác nhận từ chối'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3 ô tổng hợp tài chính hợp tác */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 12,
        }}
      >
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            padding: '12px 14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12.5,
              color: '#64748b',
            }}
          >
            <span>Tổng doanh thu gộp</span>
            <CreditCard size={15} color="#0284c7" />
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#0369a1', marginTop: 4 }}>
            {formatCurrency(totalRevenue)}
          </div>
        </div>

        <div
          style={{
            background: '#fff7ed',
            border: '1px solid #fed7aa',
            borderRadius: 12,
            padding: '12px 14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12.5,
              color: '#9a3412',
              fontWeight: 700,
            }}
          >
            <span>Tổng tiền hoa hồng sàn</span>
            <Percent size={15} color="#ea580c" />
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#c2410c', marginTop: 4 }}>
            {formatCurrency(totalCommission)}
          </div>
        </div>

        <div
          style={{
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: 12,
            padding: '12px 14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12.5,
              color: '#166534',
              fontWeight: 700,
            }}
          >
            <span>Tổng thực lãnh Nhà cung cấp</span>
            <Wallet size={15} color="#16a34a" />
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#15803d', marginTop: 4 }}>
            {formatCurrency(totalNet)}
          </div>
        </div>
      </div>

      {/* Đối soát bù trừ dòng tiền Online & Tiền mặt tại khách sạn */}
      <div
        style={{
          marginTop: 12,
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: '12px 14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 10,
          fontSize: 12.5,
        }}
      >
        <div>
          <div style={{ color: '#64748b' }}>Đơn thanh toán Online (Sàn thu hộ)</div>
          <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
            {formatCurrency(onlineRevenue)}
            <span style={{ fontWeight: 500, color: '#15803d' }}>
              {' '}
              · Thực nhận: {formatCurrency(onlineNet)}
            </span>
          </div>
        </div>
        <div>
          <div style={{ color: '#64748b' }}>Đơn Tiền mặt (NCC tự thu tại quầy)</div>
          <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
            {formatCurrency(cashRevenue)}
            <span style={{ fontWeight: 500, color: '#c2410c' }}>
              {' '}
              · Trừ hoa hồng sàn: -{formatCurrency(cashCommission)}
            </span>
          </div>
        </div>
        <div>
          <div style={{ color: '#64748b' }}>
            {settlementBalance >= 0
              ? 'Số dư quyết toán sàn chuyển về STK'
              : 'Công nợ hoa hồng đơn tiền mặt cần thanh toán'}
          </div>
          <div
            style={{
              fontWeight: 800,
              fontSize: 14,
              marginTop: 2,
              color: settlementBalance >= 0 ? '#0f766e' : '#dc2626',
            }}
          >
            {formatCurrency(Math.abs(settlementBalance))}
          </div>
        </div>
      </div>
    </div>
  );
}

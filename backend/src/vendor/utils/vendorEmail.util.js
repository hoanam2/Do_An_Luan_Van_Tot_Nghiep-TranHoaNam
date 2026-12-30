const { sendMail } = require('../../shared/utils/mailer');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

/**
 * Gửi Email thông báo kết quả xét duyệt hồ sơ đối tác Nhà cung cấp (NCC).
 * Tách riêng thành module độc lập theo nguyên tắc Single Responsibility.
 */
const sendVendorApprovalEmail = async ({
  to,
  ownerName,
  businessName,
  taxCode,
  commissionRate,
  status,
  reason = '',
}) => {
  if (!to) {
    return { sent: false, to: null, reason: 'Nhà cung cấp chưa có địa chỉ email.' };
  }

  const normalizedStatus = String(status || '').trim().toUpperCase();
  const displayName = ownerName || 'Quý đối tác';
  const bizName = businessName || 'Doanh nghiệp của bạn';
  const rateText = `${Number(commissionRate ?? 10)}%`;
  const cleanReason = String(reason || '').trim();

  let subject;
  let text;
  let html;

  if (normalizedStatus === 'DA_DUYET') {
    subject = `[StayWithUs] Chúc mừng! Hồ sơ đối tác "${bizName}" đã được phê duyệt`;
    text =
      `Xin chào ${displayName},\n\n` +
      `Chúc mừng! Đơn đăng ký trở thành đối tác Nhà cung cấp "${bizName}" (MST: ${taxCode || 'N/A'}) trên nền tảng StayWithUs đã được Quản trị viên phê duyệt.\n` +
      `- Tỷ lệ chiết khấu hoa hồng áp dụng: ${rateText}\n` +
      `- Quyền truy cập: Tài khoản của bạn đã được kích hoạt vai trò Nhà cung cấp (VENDOR).\n\n` +
      `Bạn có thể đăng nhập vào Kênh Nhà cung cấp tại ${FRONTEND_URL}/vendor để tạo khách sạn, thiết lập loại phòng và bắt đầu đón khách.\n\n` +
      `Trân trọng,\nĐội ngũ StayWithUs (hoanamtran68@gmail.com)`;

    html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
        <div style="background:#0f766e;color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">
          <h2 style="margin:0;font-size:20px;">StayWithUs · Thông báo Phê duyệt Đối tác</h2>
        </div>
        <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 12px 12px;background:#ffffff;">
          <p>Xin chào <strong>${displayName}</strong>,</p>
          <p>Chúc mừng! Đơn đăng ký hợp tác làm Nhà cung cấp trên hệ thống <strong>StayWithUs</strong> của bạn đã được <strong>Quản trị viên phê duyệt thành công</strong>.</p>
          <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:14px 16px;margin:16px 0;">
            <div><strong>Doanh nghiệp:</strong> ${bizName}</div>
            <div><strong>Mã số thuế:</strong> ${taxCode || '—'}</div>
            <div><strong>Trạng thái hợp tác:</strong> <span style="color:#0f766e;font-weight:700;">Đã duyệt (Đang hợp tác)</span></div>
            <div><strong>Tỷ lệ chiết khấu hoa hồng:</strong> ${rateText}</div>
          </div>
          <p>Tài khoản của bạn đã được kích hoạt quyền <strong>Nhà cung cấp (VENDOR)</strong>. Bạn có thể đăng nhập lại vào hệ thống để bắt đầu quản lý khách sạn, tạo hạng phòng, cấu hình đặt theo giờ/qua đêm và tiếp nhận đơn đặt phòng.</p>
          <p style="margin:22px 0;">
            <a href="${FRONTEND_URL}/vendor" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:700;">
              Truy cập Kênh Nhà cung cấp
            </a>
          </p>
          <p style="font-size:13px;color:#64748b;margin-top:20px;">
            Nếu cần hỗ trợ trong quá trình thiết lập khách sạn, vui lòng liên hệ <a href="mailto:hoanamtran68@gmail.com" style="color:#0f766e;">hoanamtran68@gmail.com</a>.
          </p>
        </div>
      </div>
    `;
  } else if (normalizedStatus === 'TU_CHOI') {
    subject = `[StayWithUs] Thông báo kết quả xét duyệt hồ sơ đối tác "${bizName}"`;
    text =
      `Xin chào ${displayName},\n\n` +
      `Rất tiếc, hồ sơ đăng ký đối tác Nhà cung cấp "${bizName}" chưa được phê duyệt tại thời điểm này.` +
      `${cleanReason ? `\nLý do từ Quản trị viên: ${cleanReason}` : ''}\n\n` +
      `Bạn có thể kiểm tra lại thông tin doanh nghiệp và gửi lại hồ sơ tại ${FRONTEND_URL}/partner hoặc liên hệ hoanamtran68@gmail.com để được hỗ trợ.\n\n` +
      `Trân trọng,\nĐội ngũ StayWithUs`;

    html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
        <div style="background:#dc2626;color:#ffffff;padding:18px 24px;border-radius:12px 12px 0 0;">
          <h2 style="margin:0;font-size:19px;">StayWithUs · Kết quả xét duyệt Hồ sơ Đối tác</h2>
        </div>
        <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 12px 12px;background:#ffffff;">
          <p>Xin chào <strong>${displayName}</strong>,</p>
          <p>Rất tiếc, hồ sơ đăng ký đối tác Nhà cung cấp <strong>${bizName}</strong> (MST: ${taxCode || '—'}) hiện <strong>chưa được phê duyệt</strong>.</p>
          ${
            cleanReason
              ? `<div style="background:#fef2f2;border-left:4px solid #dc2626;padding:12px 14px;border-radius:6px;margin:14px 0;"><strong>Lý do từ Quản trị viên:</strong> ${cleanReason}</div>`
              : ''
          }
          <p>Bạn có thể bổ sung/chỉnh sửa thông tin và nộp lại hồ sơ đối tác bất cứ lúc nào trên StayWithUs, hoặc phản hồi về <a href="mailto:hoanamtran68@gmail.com" style="color:#0f766e;">hoanamtran68@gmail.com</a>.</p>
        </div>
      </div>
    `;
  } else if (normalizedStatus === 'TAM_NGUNG') {
    subject = `[StayWithUs] Thông báo tạm ngưng hợp tác đối tác "${bizName}"`;
    text =
      `Xin chào ${displayName},\n\n` +
      `Hồ sơ đối tác "${bizName}" trên StayWithUs vừa được chuyển sang trạng thái Tạm ngưng hợp tác.` +
      `${cleanReason ? `\nLý do: ${cleanReason}` : ''}\n\n` +
      `Vui lòng liên hệ Ban quản trị qua email hoanamtran68@gmail.com để được trao đổi và kích hoạt lại.\n\n` +
      `Trân trọng,\nĐội ngũ StayWithUs`;

    html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
        <div style="background:#b45309;color:#ffffff;padding:18px 24px;border-radius:12px 12px 0 0;">
          <h2 style="margin:0;font-size:19px;">StayWithUs · Thông báo Tạm ngưng Hợp tác</h2>
        </div>
        <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 12px 12px;background:#ffffff;">
          <p>Xin chào <strong>${displayName}</strong>,</p>
          <p>Hồ sơ đối tác <strong>${bizName}</strong> hiện đã được chuyển sang trạng thái <strong>Tạm ngưng hợp tác</strong>.</p>
          ${
            cleanReason
              ? `<div style="background:#fffbeb;border-left:4px solid #b45309;padding:12px 14px;border-radius:6px;margin:14px 0;"><strong>Ghi chú từ Quản trị viên:</strong> ${cleanReason}</div>`
              : ''
          }
          <p>Vui lòng liên hệ Ban quản trị StayWithUs qua <a href="mailto:hoanamtran68@gmail.com" style="color:#0f766e;">hoanamtran68@gmail.com</a> để biết thêm chi tiết.</p>
        </div>
      </div>
    `;
  } else {
    return { sent: false, to, reason: 'Trạng thái không yêu cầu gửi email.' };
  }

  try {
    const mailResult = await sendMail({ to, subject, text, html });
    return { sent: true, to, mode: mailResult?.mode || 'smtp' };
  } catch (err) {
    console.warn('[Mailer] Không gửi được email thông báo duyệt đối tác:', err.message);
    return { sent: false, to, error: err.message };
  }
};

/**
 * Gửi Email đề xuất điều chỉnh mức phí hoa hồng từ Admin tới Nhà cung cấp (chờ NCC xác nhận).
 */
const sendCommissionProposalEmail = async ({
  to,
  ownerName,
  businessName,
  currentRate,
  proposedRate,
  reason = '',
}) => {
  if (!to) return { sent: false, reason: 'Không có email người nhận.' };
  const displayName = ownerName || 'Quý đối tác';
  const bizName = businessName || 'Doanh nghiệp của bạn';
  const cleanReason = String(reason || '').trim();

  const subject = `[StayWithUs] Đề xuất điều chỉnh mức chiết khấu hoa hồng cho "${bizName}"`;
  const text =
    `Xin chào ${displayName},\n\n` +
    `Ban quản trị StayWithUs gửi đề xuất điều chỉnh tỷ lệ chiết khấu hoa hồng cho đối tác "${bizName}":\n` +
    `- Mức hiện tại: ${currentRate}%\n` +
    `- Mức đề xuất mới: ${proposedRate}% (chỉ áp dụng cho đơn phát sinh sau khi bạn đồng ý)\n` +
    `${cleanReason ? `- Lý do đề xuất: ${cleanReason}\n` : ''}\n` +
    `Mức hoa hồng chỉ có hiệu lực sau khi bạn đăng nhập Kênh Nhà cung cấp (${FRONTEND_URL}/vendor) và bấm "Đồng ý áp dụng" hoặc "Từ chối".\n\n` +
    `Trân trọng,\nĐội ngũ StayWithUs`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
      <div style="background:#2563eb;color:#ffffff;padding:18px 24px;border-radius:12px 12px 0 0;">
        <h2 style="margin:0;font-size:19px;">StayWithUs · Đề xuất điều chỉnh Phí hoa hồng</h2>
      </div>
      <div style="border:1px solid #e2e8f0;border-top:none;padding:24px;border-radius:0 0 12px 12px;background:#ffffff;">
        <p>Xin chào <strong>${displayName}</strong>,</p>
        <p>Ban quản trị StayWithUs trân trọng gửi đề xuất điều chỉnh tỷ lệ chiết khấu hoa hồng đối với đối tác <strong>${bizName}</strong>:</p>
        <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:14px 16px;margin:14px 0;">
          <div>Mức hoa hồng hiện tại: <strong>${currentRate}%</strong></div>
          <div style="margin-top:4px;color:#c2410c;">Mức hoa hồng đề xuất mới: <strong>${proposedRate}%</strong></div>
          ${cleanReason ? `<div style="margin-top:8px;"><strong>Lý do đề xuất:</strong> ${cleanReason}</div>` : ''}
        </div>
        <p>Mức chiết khấu mới <strong>chưa tự động áp dụng</strong> cho đến khi bạn xem xét và xác nhận đồng ý trên Kênh Nhà cung cấp (chỉ áp dụng cho các đơn đặt phòng mới sau thời điểm đồng ý).</p>
        <p style="margin-top:18px;">
          <a href="${FRONTEND_URL}/vendor" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:700;">
            Xem &amp; Phản hồi đề xuất tại Kênh NCC
          </a>
        </p>
      </div>
    </div>
  `;

  try {
    const mailResult = await sendMail({ to, subject, text, html });
    return { sent: true, to, mode: mailResult?.mode || 'smtp' };
  } catch (err) {
    console.warn('[Mailer] Không gửi được email đề xuất hoa hồng:', err.message);
    return { sent: false, to, error: err.message };
  }
};

module.exports = {
  sendVendorApprovalEmail,
  sendCommissionProposalEmail,
};

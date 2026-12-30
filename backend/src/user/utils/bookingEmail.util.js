const { sendMail } = require('../../shared/utils/mailer');

/**
 * Tập trung toàn bộ mẫu Email thông báo vòng đời Đơn đặt phòng (tách khỏi booking.controller.js).
 */
const sendBookingCreatedEmail = ({ to, guestName, bookingId, hotelName, stayLabel, total }) => {
  if (!to) return;
  const totalFmt = Number(total || 0).toLocaleString('vi-VN');
  sendMail({
    to,
    subject: `[StayWithUs] Xác nhận tiếp nhận đơn đặt phòng #${bookingId}`,
    text: `Xin chào ${guestName}, đơn đặt phòng #${bookingId} tại ${hotelName} (${stayLabel}) với tổng tiền ${totalFmt} VNĐ đã được tạo thành công.`,
    html: `<p>Xin chào <strong>${guestName}</strong>,</p>
           <p>Đơn đặt phòng <strong>#${bookingId}</strong> tại <strong>${hotelName}</strong> (${stayLabel}) đã được tiếp nhận.</p>
           <p>Tổng thanh toán: <strong>${totalFmt} VNĐ</strong>.</p>`,
  }).catch((err) => console.warn('[Mailer] Không gửi được email xác nhận đơn:', err.message));
};

const sendBookingCanceledEmail = ({
  to,
  guestName,
  bookingId,
  hotelName,
  hasPaidPayment,
  paidAmount,
}) => {
  if (!to) return;
  const paidFmt = Number(paidAmount || 0).toLocaleString('vi-VN');
  const refundNoteText = hasPaidPayment
    ? ` Khoản thanh toán ${paidFmt} VNĐ của bạn đã được chuyển sang trạng thái chờ hoàn tiền từ Nhà cung cấp / Ban quản trị StayWithUs.`
    : '';
  const refundNoteHtml = hasPaidPayment
    ? `<p style="color:#b45309;"><strong>Trạng thái thanh toán:</strong> Khoản tiền <strong>${paidFmt} VNĐ</strong> đã thanh toán trước đó đang ở danh sách <strong>Chờ hoàn tiền</strong> và sẽ được Nhà cung cấp / Ban quản trị xác nhận hoàn trả.</p>`
    : '';

  sendMail({
    to,
    subject: `[StayWithUs] Xác nhận hủy đơn đặt phòng #${bookingId}`,
    text: `Xin chào ${guestName}, đơn đặt phòng #${bookingId} tại ${hotelName} đã được hủy thành công.${refundNoteText}`,
    html: `<p>Xin chào <strong>${guestName}</strong>,</p>
           <p>Đơn đặt phòng <strong>#${bookingId}</strong> tại <strong>${hotelName}</strong> đã được hủy theo yêu cầu.</p>
           ${refundNoteHtml}`,
  }).catch((err) => console.warn('[Mailer] Không gửi được email hủy đơn:', err.message));
};

const sendBookingStatusEmail = ({
  to,
  guestName,
  bookingId,
  hotelName,
  nextStatus,
  total,
  hasPaidPayment,
  cashCollectedNow,
  refundedNow,
  rejectReason,
}) => {
  if (!to) return;
  const totalFmt = Number(total || 0).toLocaleString('vi-VN');

  if (nextStatus === 'DA_XAC_NHAN') {
    sendMail({
      to,
      subject: `[StayWithUs] Khách sạn đã xác nhận đơn đặt phòng #${bookingId}`,
      text: `Xin chào ${guestName}, khách sạn ${hotelName} đã xác nhận đơn đặt phòng #${bookingId} của bạn (Tổng tiền: ${totalFmt} VNĐ).`,
      html: `<p>Xin chào <strong>${guestName}</strong>,</p>
             <p>Khách sạn <strong>${hotelName}</strong> đã chính thức <strong>Xác nhận</strong> đơn đặt phòng <strong>#${bookingId}</strong> của bạn.</p>
             <p>Tổng thanh toán: <strong>${totalFmt} VNĐ</strong> (${hasPaidPayment ? 'Đã thanh toán' : 'Thanh toán tại khách sạn'}).</p>`,
    }).catch((err) => console.warn('[Mailer] Không gửi được email xác nhận đơn NCC:', err.message));
  } else if (nextStatus === 'TU_CHOI') {
    const reasonLine = rejectReason ? `<p><strong>Lý do từ khách sạn:</strong> ${rejectReason}</p>` : '';
    const refundLine = refundedNow
      ? `<p style="color:#0f766e;"><strong>Hoàn tiền:</strong> Khoản thanh toán <strong>${totalFmt} VNĐ</strong> đã được xác nhận <strong>Đã hoàn tiền</strong>.</p>`
      : hasPaidPayment
      ? `<p style="color:#b45309;"><strong>Hoàn tiền:</strong> Khoản thanh toán <strong>${totalFmt} VNĐ</strong> của bạn đã được chuyển sang danh sách chờ hoàn trả.</p>`
      : '';
    sendMail({
      to,
      subject: `[StayWithUs] Thông báo từ chối đơn đặt phòng #${bookingId}`,
      text: `Xin chào ${guestName}, rất tiếc khách sạn ${hotelName} không thể tiếp nhận đơn đặt phòng #${bookingId}.${rejectReason ? ` Lý do: ${rejectReason}.` : ''}`,
      html: `<p>Xin chào <strong>${guestName}</strong>,</p>
             <p>Rất tiếc, khách sạn <strong>${hotelName}</strong> không thể tiếp nhận đơn đặt phòng <strong>#${bookingId}</strong>.</p>
             ${reasonLine}
             ${refundLine}`,
    }).catch((err) => console.warn('[Mailer] Không gửi được email từ chối đơn:', err.message));
  } else if (nextStatus === 'DA_CHECKIN') {
    sendMail({
      to,
      subject: `[StayWithUs] Chào mừng bạn nhận phòng (Check-in) — Đơn #${bookingId}`,
      text: `Xin chào ${guestName}, bạn đã nhận phòng thành công tại ${hotelName} cho đơn #${bookingId}. Chúc bạn có kỳ nghỉ tuyệt vời!`,
      html: `<p>Xin chào <strong>${guestName}</strong>,</p>
             <p>Lễ tân khách sạn <strong>${hotelName}</strong> đã xác nhận <strong>Check-in</strong> cho đơn đặt phòng <strong>#${bookingId}</strong>${cashCollectedNow ? ` và thu <strong>${totalFmt} VNĐ</strong> tiền mặt tại quầy` : ''}.</p>
             <p>Chúc bạn có trải nghiệm lưu trú thật thoải mái cùng StayWithUs!</p>`,
    }).catch((err) => console.warn('[Mailer] Không gửi được email check-in:', err.message));
  } else if (nextStatus === 'HOAN_THANH') {
    sendMail({
      to,
      subject: `[StayWithUs] Hoàn tất trả phòng (Check-out) & Mời đánh giá — Đơn #${bookingId}`,
      text: `Xin chào ${guestName}, đơn đặt phòng #${bookingId} tại ${hotelName} đã hoàn tất trả phòng. Hãy truy cập mục Đơn đặt phòng của tôi trên StayWithUs để đánh giá kỳ nghỉ nhé!`,
      html: `<p>Xin chào <strong>${guestName}</strong>,</p>
             <p>Khách sạn <strong>${hotelName}</strong> xác nhận bạn đã hoàn tất thủ tục trả phòng (Check-out) cho đơn <strong>#${bookingId}</strong>${cashCollectedNow ? ` (đã xác nhận thu <strong>${totalFmt} VNĐ</strong> tiền mặt tại quầy)` : ''}.</p>
             <p>Cảm ơn bạn đã lựa chọn <strong>StayWithUs</strong>! Bạn đã có thể gửi đánh giá cho khách sạn tại trang <em>Đơn đặt phòng của tôi</em>.</p>`,
    }).catch((err) => console.warn('[Mailer] Không gửi được email hoàn thành đơn:', err.message));
  }
};

module.exports = {
  sendBookingCreatedEmail,
  sendBookingCanceledEmail,
  sendBookingStatusEmail,
};

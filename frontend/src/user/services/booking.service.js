/**
 * Lớp dịch vụ (Service / Business Logic Layer) cho phân hệ Đặt phòng, Thanh toán & Đánh giá (Frontend).
 */
import apiClient from '../../shared/api/client';

export async function validateVoucherCode(payload) {
  const res = await apiClient.post('/vouchers/validate', payload);
  return res.data;
}

export async function createBookingOrder(payload) {
  const res = await apiClient.post('/bookings', payload);
  return res.data;
}

export async function createPaymentTransaction(payload) {
  const res = await apiClient.post('/payments', payload);
  return res.data;
}

export async function fetchMyBookings(limit = 30) {
  const res = await apiClient.get(`/bookings/my-bookings?limit=${limit}`);
  return res.data?.data || [];
}

export async function fetchBookingDetail(bookingId) {
  const res = await apiClient.get(`/bookings/${bookingId}`);
  return res.data?.data;
}

export async function cancelMyBooking(bookingId) {
  const res = await apiClient.patch(`/bookings/${bookingId}/cancel`);
  return res.data;
}

export async function fetchBookingPayments(bookingId) {
  const res = await apiClient.get(`/payments/booking/${bookingId}`);
  return res.data?.data || [];
}

export async function createVatInvoice(paymentId, payload) {
  const res = await apiClient.post(`/payments/${paymentId}/invoice`, payload);
  return res.data;
}

export async function createHotelReview(payload) {
  const res = await apiClient.post('/reviews', payload);
  return res.data;
}

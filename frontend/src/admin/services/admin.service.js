/**
 * Lớp dịch vụ (Service / Business Logic Layer) cho phân hệ Quản trị viên (Admin).
 */
import apiClient from '../../shared/api/client';

export async function fetchAdminDashboardBundle(year = 2026) {
  const [ovRes, revRes, vchRes, evRes, payRes, cusRes, bkgRes, rvwRes, locRes, amRes] =
    await Promise.all([
      apiClient.get('/reports/admin/overview'),
      apiClient.get(`/reports/admin/revenue?year=${year}`),
      apiClient.get('/vouchers?all=true'),
      apiClient.get('/events?all=true'),
      apiClient.get('/payments/admin/all'),
      apiClient.get('/reports/admin/customers'),
      apiClient.get('/bookings/admin/all'),
      apiClient.get('/reviews/admin/all').catch(() => ({ data: { data: [] } })),
      apiClient.get('/categories/locations').catch(() => ({ data: { data: [] } })),
      apiClient.get('/categories/amenities').catch(() => ({ data: { data: [] } })),
    ]);

  return {
    overview: ovRes.data?.data || null,
    revenue: revRes.data?.data || null,
    vouchers: vchRes.data?.data || [],
    events: evRes.data?.data || [],
    payments: payRes.data?.data || [],
    customers: cusRes.data?.data || [],
    bookings: bkgRes.data?.data || [],
    reviews: rvwRes.data?.data || [],
    locations: locRes.data?.data || [],
    amenities: amRes.data?.data || [],
  };
}

export async function moderateReviewStatus(reviewId, trang_thai_duyet) {
  const res = await apiClient.patch(`/reviews/${reviewId}/moderation`, { trang_thai_duyet });
  return res.data;
}

export async function createAdminLocation(payload) {
  const res = await apiClient.post('/categories/locations', payload);
  return res.data;
}

export async function deleteAdminLocation(id) {
  const res = await apiClient.delete(`/categories/locations/${id}`);
  return res.data;
}

export async function createAdminAmenity(payload) {
  const res = await apiClient.post('/categories/amenities', payload);
  return res.data;
}

export async function deleteAdminAmenity(id) {
  const res = await apiClient.delete(`/categories/amenities/${id}`);
  return res.data;
}

export async function fetchAdminBookingDetail(bookingId) {
  const res = await apiClient.get(`/bookings/${bookingId}`);
  return res.data?.data || null;
}

export async function syncAllAiEmbeddings(onlyMissing = false) {
  const res = await apiClient.post(
    '/ai/embeddings/sync',
    { only_missing: onlyMissing },
    { timeout: 180000 }
  );
  return res.data;
}

export async function createPlatformVoucher(payload) {
  const res = await apiClient.post('/vouchers', payload);
  return res.data;
}

export async function deleteVoucherById(id) {
  const res = await apiClient.delete(`/vouchers/${id}`);
  return res.data;
}

export async function createPrivilegeEvent(payload) {
  const res = await apiClient.post('/events', payload);
  return res.data;
}

export async function updateEventStatus(id, trang_thai) {
  const res = await apiClient.put(`/events/${id}`, { trang_thai });
  return res.data;
}

export async function deleteEventById(id) {
  const res = await apiClient.delete(`/events/${id}`);
  return res.data;
}

export async function confirmAdminPayment(paymentId, trang_thai_tt) {
  const res = await apiClient.post(`/payments/${paymentId}/confirm`, { trang_thai_tt });
  return res.data;
}

export async function fetchCustomerHistory(customerId) {
  const res = await apiClient.get(`/reports/admin/customers/${customerId}/history`);
  return res.data?.data;
}

export async function updateUserAccountStatus(userId, trang_thai_tk) {
  const res = await apiClient.patch(`/reports/admin/users/${userId}/status`, { trang_thai_tk });
  return res.data;
}

export async function fetchAdminVendorsAndHotels(statusFilter = '', keyword = '') {
  const [vendorRes, hotelRes] = await Promise.all([
    apiClient.get('/vendors', {
      params: {
        ...(statusFilter ? { trang_thai_duyet: statusFilter } : {}),
        ...(String(keyword || '').trim() ? { keyword: String(keyword).trim() } : {}),
      },
    }),
    apiClient.get('/hotels/admin/all'),
  ]);
  return {
    vendors: vendorRes.data?.data || [],
    hotels: hotelRes.data?.data || [],
  };
}

export async function updateVendorApproval(vendorId, payload) {
  const res = await apiClient.patch(`/vendors/${vendorId}/approval`, payload);
  return res.data;
}

export async function proposeVendorCommission(vendorId, payload) {
  const res = await apiClient.post(`/vendors/${vendorId}/commission-proposal`, payload);
  return res.data;
}

export async function updateHotelApproval(hotelId, trang_thai_duyet) {
  const res = await apiClient.patch(`/hotels/${hotelId}/approval`, { trang_thai_duyet });
  return res.data;
}

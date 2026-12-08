/**
 * Lớp dịch vụ (Service / Business Logic Layer) cho phân hệ Khách sạn, Khám phá & AI (Frontend).
 */
import apiClient from '../api/client';

export async function fetchHotels(params = {}) {
  const res = await apiClient.get('/hotels', { params });
  return res.data?.data || [];
}

export async function searchHotelsWithAi(query, extra = {}) {
  const res = await apiClient.post('/ai/search', { query, ...extra });
  return res.data;
}

export async function fetchHotelDetail(hotelId, params = {}) {
  const res = await apiClient.get(`/hotels/${hotelId}`, { params });
  return res.data?.data;
}

export async function fetchSimilarHotels(hotelId) {
  const res = await apiClient.get(`/ai/hotels/${hotelId}/similar`);
  return res.data?.data || [];
}

export async function fetchHotelReviewSummary(hotelId) {
  const res = await apiClient.get(`/ai/hotels/${hotelId}/review-summary`);
  return res.data?.data;
}

export async function fetchLocations() {
  const res = await apiClient.get('/categories/locations');
  return res.data?.data || [];
}

export async function fetchAmenities() {
  const res = await apiClient.get('/categories/amenities');
  return res.data?.data || [];
}

export async function fetchPublicVouchers(params = {}) {
  const res = await apiClient.get('/vouchers', { params });
  return res.data?.data || [];
}

export async function fetchPublicEvents() {
  const res = await apiClient.get('/events');
  return res.data?.data || [];
}

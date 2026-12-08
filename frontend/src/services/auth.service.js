/**
 * Lớp dịch vụ (Service / Business Logic Layer) cho phân hệ Xác thực & Hồ sơ (Frontend).
 */
import apiClient from '../api/client';

export async function loginAccount({ email, mat_khau }) {
  const res = await apiClient.post('/auth/login', {
    email: String(email || '').trim().toLowerCase(),
    mat_khau,
  });
  return res.data;
}

export async function sendRegisterOtp(email) {
  const res = await apiClient.post('/auth/register/send-otp', {
    email: String(email || '').trim().toLowerCase(),
  });
  return res.data;
}

export async function registerCustomer({ ho_ten, email, mat_khau, otp }) {
  const res = await apiClient.post('/auth/register', {
    ho_ten: String(ho_ten || '').trim(),
    email: String(email || '').trim().toLowerCase(),
    mat_khau,
    otp: String(otp || '').trim(),
  });
  return res.data;
}

export async function sendForgotPasswordOtp(email) {
  const res = await apiClient.post('/auth/forgot-password/send-otp', {
    email: String(email || '').trim().toLowerCase(),
  });
  return res.data;
}

export async function resetPasswordWithOtp({ email, otp, mat_khau_moi }) {
  const res = await apiClient.post('/auth/forgot-password/reset', {
    email: String(email || '').trim().toLowerCase(),
    otp: String(otp || '').trim(),
    mat_khau_moi,
  });
  return res.data;
}

export async function registerVendorPartner(payload) {
  const res = await apiClient.post('/auth/register-vendor', payload);
  return res.data;
}

export async function fetchMyProfile() {
  const res = await apiClient.get('/auth/me');
  return res.data?.data;
}

export async function updateMyProfile(payload) {
  const res = await apiClient.put('/auth/me', payload);
  return res.data;
}

export async function changeMyPassword({ mat_khau_cu, mat_khau_moi }) {
  const res = await apiClient.put('/auth/change-password', {
    mat_khau_cu,
    mat_khau_moi,
  });
  return res.data;
}

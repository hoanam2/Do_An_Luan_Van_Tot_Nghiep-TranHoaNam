/**
 * Lớp ràng buộc (Validation Layer) cho Đặt phòng, Hóa đơn VAT & Đánh giá (Frontend) dùng Zod.
 */
import { z } from 'zod';
import { validateEmailAddress, validateTaxCode } from './auth.validator';

const vatInvoiceSchema = z.object({
  ma_so_thue: z.string().trim().min(1, 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty.'),
  ten_cong_ty: z.string().trim().min(1, 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty.'),
  email_nhan_hd: z.string().optional(),
});

const reviewSchema = z.object({
  so_sao: z.coerce
    .number()
    .int('Vui lòng chọn số sao đánh giá từ 1 đến 5.')
    .min(1, 'Vui lòng chọn số sao đánh giá từ 1 đến 5.')
    .max(5, 'Vui lòng chọn số sao đánh giá từ 1 đến 5.'),
  binh_luan: z.string().trim().max(1000, 'Nội dung đánh giá tối đa 1000 ký tự.').optional(),
});

export function validateVatInvoiceForm(form) {
  const parsed = vatInvoiceSchema.safeParse(form || {});
  if (!parsed.success) {
    return { valid: false, error: parsed.error.issues[0].message };
  }
  const taxErr = validateTaxCode(parsed.data.ma_so_thue);
  if (taxErr) return { valid: false, error: taxErr };

  if (String(parsed.data.email_nhan_hd || '').trim()) {
    const emailErr = validateEmailAddress(parsed.data.email_nhan_hd, 'Email nhận hóa đơn');
    if (emailErr) return { valid: false, error: emailErr };
  }
  return { valid: true, error: '' };
}

export function validateReviewForm(form) {
  const parsed = reviewSchema.safeParse(form || {});
  return parsed.success
    ? { valid: true, error: '' }
    : { valid: false, error: parsed.error.issues[0].message };
}

/**
 * Lớp ràng buộc (Validation Layer) cho Đặt phòng, Hóa đơn VAT & Đánh giá (Frontend) dùng Zod.
 */
import { z } from 'zod';
import { validateEmailAddress, validateTaxCode } from '../../shared/validators/auth.validator.js';

const vatInvoiceSchema = z.object({
  ma_so_thue: z.string().trim().min(1, 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty.'),
  ten_cong_ty: z.string().trim().min(1, 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty.'),
  email_nhan_hd: z.string().optional(),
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

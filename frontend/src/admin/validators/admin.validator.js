/**
 * Lớp ràng buộc (Validation Layer) cho phân hệ Quản trị viên (Admin) dùng Zod.
 */
import { z } from 'zod';

const voucherSchema = z
  .object({
    ma_voucher: z.string().trim().min(1, 'Vui lòng nhập mã khuyến mãi.'),
    gia_tri_giam: z.coerce.number().positive('Giá trị giảm phải lớn hơn 0.'),
    ngay_batdau: z.string().optional(),
    ngay_ketthuc: z.string().optional(),
  })
  .refine((d) => !d.ngay_batdau || !d.ngay_ketthuc || d.ngay_ketthuc >= d.ngay_batdau, {
    message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
  });

const eventSchema = z
  .object({
    tieu_de: z.string().trim().min(1, 'Vui lòng nhập tiêu đề sự kiện.'),
    ngay_batdau: z.string().optional(),
    ngay_ketthuc: z.string().optional(),
  })
  .refine((d) => !d.ngay_batdau || !d.ngay_ketthuc || d.ngay_ketthuc >= d.ngay_batdau, {
    message: 'Ngày kết thúc sự kiện phải lớn hơn hoặc bằng ngày bắt đầu.',
  });

export function validateVoucherForm(form) {
  const parsed = voucherSchema.safeParse(form || {});
  return parsed.success
    ? { valid: true, error: '' }
    : { valid: false, error: parsed.error.issues[0].message };
}

export function validateEventForm(form) {
  const parsed = eventSchema.safeParse(form || {});
  return parsed.success
    ? { valid: true, error: '' }
    : { valid: false, error: parsed.error.issues[0].message };
}

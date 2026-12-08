/**
 * Lớp ràng buộc (Validation Layer) cho Thanh toán & Hóa đơn VAT (Backend) dùng Zod.
 */
const { z } = require('zod');
const {
  ALLOWED_PAYMENT_METHODS,
  ALLOWED_PAYMENT_STATUSES,
} = require('../constants/statuses');

const paymentMethodSchema = z.enum(ALLOWED_PAYMENT_METHODS, {
  error: `Phương thức thanh toán không hợp lệ. Chỉ chấp nhận: ${ALLOWED_PAYMENT_METHODS.join(', ')}`,
});

const paymentStatusSchema = z.enum(ALLOWED_PAYMENT_STATUSES, {
  error: 'Trạng thái thanh toán không hợp lệ.',
});

const invoicePayloadSchema = z.object({
  ma_so_thue: z.string().trim().min(1, 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty để xuất hóa đơn VAT.'),
  ten_cong_ty: z.string().trim().min(1, 'Vui lòng nhập đầy đủ Mã số thuế và Tên công ty để xuất hóa đơn VAT.'),
  email_nhan_hd: z
    .string()
    .trim()
    .refine((v) => !v || v.includes('@'), 'Email nhận hóa đơn không đúng định dạng.')
    .optional(),
});

const validatePaymentMethod = (method) => {
  const parsed = paymentMethodSchema.safeParse(method);
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validatePaymentStatus = (status) => {
  const parsed = paymentStatusSchema.safeParse(status);
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

const validateInvoicePayload = (payload) => {
  const parsed = invoicePayloadSchema.safeParse(payload || {});
  return parsed.success
    ? { valid: true, message: null }
    : { valid: false, message: parsed.error.issues[0].message };
};

module.exports = {
  paymentMethodSchema,
  paymentStatusSchema,
  invoicePayloadSchema,
  validatePaymentMethod,
  validatePaymentStatus,
  validateInvoicePayload,
};

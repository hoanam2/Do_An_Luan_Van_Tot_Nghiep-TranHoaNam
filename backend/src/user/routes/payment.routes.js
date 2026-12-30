const express = require('express');
const paymentController = require('../controllers/payment.controller.js');
const vnpayController = require('../controllers/vnpay.controller.js');
const { authenticate } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Hóa đơn VAT của khách hàng (đặt trước các route có param động)
router.get('/invoices/my', authenticate, paymentController.listMyInvoices);
router.get('/invoices/:id', authenticate, paymentController.getInvoiceById);

// Cổng thanh toán VNPAY Sandbox (Return & IPN xác thực bằng chữ ký HMAC-SHA512)
router.post('/vnpay/create-url', authenticate, vnpayController.createVnpayPaymentUrl);
router.get('/vnpay/return', vnpayController.handleVnpayReturn);
router.get('/vnpay/ipn', vnpayController.handleVnpayIpn);

// Thanh toán đơn đặt phòng
router.post('/', authenticate, paymentController.createPayment);
router.get('/booking/:bookingId', authenticate, paymentController.listPaymentsByBooking);
router.post('/:id/confirm', authenticate, paymentController.confirmPayment);
router.post('/:paymentId/invoice', authenticate, paymentController.createInvoice);

module.exports = router;

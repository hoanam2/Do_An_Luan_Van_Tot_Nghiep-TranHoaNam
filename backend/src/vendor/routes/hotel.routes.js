const express = require('express');
const hotelController = require('../controllers/hotel.controller.js');
const roomController = require('../controllers/room.controller.js');
const {
  authenticate,
  optionalAuth,
  requireVendor,
  requireApprovedVendor,
  requireApprovedVendorOnly,
} = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

// Danh sách khách sạn của Nhà cung cấp
router.get('/vendor/my-hotels', authenticate, requireVendor, hotelController.listMyHotels);

// Công khai tìm kiếm & xem chi tiết khách sạn
router.get('/', hotelController.searchHotels);
router.get('/:id', optionalAuth, hotelController.getHotelDetail);

// CRUD khách sạn của Nhà cung cấp
router.post('/', authenticate, requireApprovedVendorOnly, hotelController.createHotel);
router.put('/:id', authenticate, requireApprovedVendorOnly, hotelController.updateHotel);
router.put('/:id/policy', authenticate, requireApprovedVendorOnly, hotelController.updateHotelPolicy);
router.delete('/:id', authenticate, requireApprovedVendor, hotelController.deleteHotel);

// Loại phòng & Dịch vụ thuộc khách sạn (Chỉ Vendor sở hữu)
router.get('/:hotelId/room-types', roomController.listRoomTypesByHotel);
router.post('/:hotelId/room-types', authenticate, requireApprovedVendorOnly, roomController.createRoomType);
router.get('/:hotelId/services', roomController.listServicesByHotel);
router.post('/:hotelId/services', authenticate, requireApprovedVendorOnly, roomController.createService);

module.exports = router;

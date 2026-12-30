const express = require('express');
const eventController = require('../controllers/event.controller.js');
const { authenticate, optionalAuth, requireAdmin } = require('../../shared/middlewares/auth.middleware.js');

const router = express.Router();

router.get('/', optionalAuth, eventController.listEvents);
router.post('/', authenticate, requireAdmin, eventController.createEvent);
router.put('/:id', authenticate, requireAdmin, eventController.updateEvent);
router.delete('/:id', authenticate, requireAdmin, eventController.deleteEvent);

module.exports = router;

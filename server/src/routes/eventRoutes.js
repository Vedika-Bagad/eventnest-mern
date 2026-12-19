const express = require('express');
const router = express.Router();
const { createEvent, getEvents, getEventById, updateEvent, deleteEvent } = require('../controllers/eventController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

// GET /api/events - get all events
router.get('/', authenticate, getEvents);

// GET /api/events/:id - get single event
router.get('/:id', authenticate, getEventById);

// POST /api/events - create event (admin only)
router.post('/', authenticate, authorize('admin'), createEvent);

// PUT /api/events/:id - update event (admin only)
router.put('/:id', authenticate, authorize('admin'), updateEvent);

// DELETE /api/events/:id - delete event (admin only)
router.delete('/:id', authenticate, authorize('admin'), deleteEvent);

module.exports = router;
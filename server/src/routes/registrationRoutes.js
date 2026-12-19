const express = require('express');
const router = express.Router();
const {
  registerForEvent,
  cancelRegistration,
  getMyRegistrations,
  getEventRegistrations
} = require('../controllers/registrationController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

// POST /api/events/:id/register - student only
router.post('/events/:id/register', authenticate, authorize('student'), registerForEvent);

// DELETE /api/events/:id/register - student only
router.delete('/events/:id/register', authenticate, authorize('student'), cancelRegistration);

// GET /api/registrations/me - user's registrations
router.get('/registrations/me', authenticate, getMyRegistrations);

// GET /api/events/:id/registrations - admin only
router.get('/events/:id/registrations', authenticate, authorize('admin'), getEventRegistrations);

module.exports = router;
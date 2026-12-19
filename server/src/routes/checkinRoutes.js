const ApiError = require('../utils/ApiError');
const express = require('express');
const router = express.Router();
const { checkIn } = require('../controllers/registrationController');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/role');

// POST /api/checkin - admin only
router.post('/', authenticate, authorize('admin'), checkIn);

module.exports = router;
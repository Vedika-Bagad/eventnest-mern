const Event = require('../models/Event');
const Registration = require('../models/Registration');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const crypto = require('crypto');
const mongoose = require('mongoose');

// Helper: check if event exists and is in the future
const validateEvent = async (eventId, res) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(400, 'Invalid event ID format.');
  }
  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }
  if (event.date <= new Date()) {
    throw new ApiError(400, 'Cannot register for an event that has already occurred or is now.');
  }
  return event;
};

// Helper: compute registered count (registered or attended, excluding cancelled)
const getRegisteredCount = async (eventId) => {
  const result = await Registration.aggregate([
    {
      $match: {
        event: new mongoose.Types.ObjectId(eventId),
        status: { $in: ['registered', 'attended'] }
      }
    },
    { $count: 'total' }
  ]);
  return result.length > 0 ? result[0].total : 0;
};

// Helper: compute seatLimit for event
const getSeatLimit = async (eventId) => {
  const event = await Event.findById(eventId);
  return event ? event.seatLimit : 0;
};

// POST /api/events/:id/register - student only
const registerForEvent = async (req, res, next) => {
  try {
    const { id: eventId } = req.params;
    const userId = req.user._id;

    // Validate event
    await validateEvent(eventId, res);

    // Check event capacity
    const seatLimit = await getSeatLimit(eventId);
    const registeredCount = await getRegisteredCount(eventId);

    if (registeredCount >= seatLimit) {
      throw new ApiError(400, 'Event is full.');
    }

    // Check for existing registration (active or cancelled)
    const existingRegistration = await Registration.findOne({
      event: eventId,
      user: userId
    });

    if (existingRegistration) {
      if (existingRegistration.status === 'registered' || existingRegistration.status === 'attended') {
        throw new ApiError(409, 'Already registered.');
      }
      // If cancelled, reactivate it
      existingRegistration.status = 'registered';
      existingRegistration.ticketCode = crypto.randomBytes(6).toString('hex').toUpperCase();
      existingRegistration.checkedInAt = undefined;
      await existingRegistration.save();

      return res.status(200).json({
        success: true,
        message: 'Registration reactivated.',
        registration: existingRegistration
      });
    }

    // Create new registration
    const ticketCode = crypto.randomBytes(6).toString('hex').toUpperCase();

    const registration = await Registration.create({
      event: eventId,
      user: userId,
      ticketCode,
      status: 'registered'
    });

    res.status(201).json({
      success: true,
      registration
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/events/:id/register - student only
const cancelRegistration = async (req, res, next) => {
  try {
    const { id: eventId } = req.params;
    const userId = req.user._id;

    const registration = await Registration.findOneAndUpdate(
      { event: eventId, user: userId, status: 'registered' },
      { status: 'cancelled' },
      { new: true, runValidators: true }
    );

    if (!registration) {
      throw new ApiError(404, 'No active registration found for this event.');
    }

    res.status(200).json({
      success: true,
      message: 'Registration cancelled.',
      registration
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/registrations/me - user's registrations (excluding cancelled)
const getMyRegistrations = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const registrations = await Registration.find({ user: userId, status: { $ne: 'cancelled' } })
      .populate('event', 'title venue date seatLimit')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      registrations
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id/registrations - admin only
const getEventRegistrations = async (req, res, next) => {
  try {
    const { id: eventId } = req.params;

    // Verify event exists
    const eventExists = await Event.findById(eventId);
    if (!eventExists) {
      throw new ApiError(404, 'Event not found.');
    }

    const registrations = await Registration.find({ event: eventId })
      .populate('user', 'name email')
      .select('status checkedInAt ticketCode')
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      registrations
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/checkin - admin only, check in a student by ticket code
const checkIn = async (req, res, next) => {
  try {
    const { ticketCode } = req.body;

    // Validate ticketCode is a non-empty string
    if (typeof ticketCode !== 'string' || ticketCode.trim() === '') {
      throw new ApiError(400, 'Ticket code is required.');
    }

    // Find registration by ticket code, populated with user and event details
    const registration = await Registration.findOne({ ticketCode })
      .populate('user', 'name email')
      .populate('event', 'title');

    if (!registration) {
      throw new ApiError(404, 'Invalid ticket.');
    }

    // Reject if cancelled
    if (registration.status === 'cancelled') {
      throw new ApiError(400, 'Registration was cancelled.');
    }

    // Reject if already attended
    if (registration.status === 'attended') {
      throw new ApiError(409, 'Already checked in.');
    }

    // Mark as attended
    registration.status = 'attended';
    registration.checkedInAt = new Date();
    await registration.save();

    res.status(200).json({
      success: true,
      message: 'Check-in successful.',
      student: {
        name: registration.user.name,
        email: registration.user.email
      },
      event: {
        title: registration.event.title
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerForEvent, cancelRegistration, getMyRegistrations, getEventRegistrations, checkIn };
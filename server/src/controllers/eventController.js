const Event = require('../models/Event');
const Registration = require('../models/Registration');
const ApiError = require('../utils/ApiError');
const mongoose = require('mongoose');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper to compute registered count for events
const getRegisteredCounts = async (eventIds) => {
  const counts = await Registration.aggregate([
    { $match: { event: { $in: eventIds }, status: { $in: ['registered', 'attended'] } } },
    { $group: { _id: '$event', count: { $sum: 1 } } }
  ]);
  return counts.reduce((acc, c) => ({ ...acc, [c._id.toString()]: c.count }), {});
};

const createEvent = async (req, res, next) => {
  try {
    const { title, description, venue, date, seatLimit } = req.body;

    if (!title || !title.trim()) {
      throw new ApiError(400, 'Title is required.');
    }
    if (!venue || !venue.trim()) {
      throw new ApiError(400, 'Venue is required.');
    }
    if (!date) {
      throw new ApiError(400, 'Date is required.');
    }
    const eventDate = new Date(date);
    if (isNaN(eventDate.getTime()) || eventDate <= new Date()) {
      throw new ApiError(400, 'Date must be a valid future date.');
    }
    if (!Number.isInteger(seatLimit) || seatLimit < 1) {
      throw new ApiError(400, 'Seat limit must be a whole number of at least 1.');
    }

    const event = await Event.create({
      title: title.trim(),
      description: description?.trim() || '',
      venue: venue.trim(),
      date: eventDate,
      seatLimit,
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

const getEvents = async (req, res, next) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    const eventIds = events.map((e) => e._id);
    const registeredCounts = await getRegisteredCounts(eventIds);

    const eventsWithCounts = events.map((event) => {
      const registeredCount = registeredCounts[event._id.toString()] || 0;
      return {
        ...event.toObject(),
        registeredCount,
        seatsLeft: event.seatLimit - registeredCount
      };
    });

    res.status(200).json({ success: true, events: eventsWithCounts });
  } catch (error) {
    next(error);
  }
};

const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new ApiError(400, 'Invalid event ID format.');
    }

    const event = await Event.findById(id);
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }

    const registeredCounts = await getRegisteredCounts([event._id]);
    const registeredCount = registeredCounts[event._id.toString()] || 0;

    const eventWithCounts = {
      ...event.toObject(),
      registeredCount,
      seatsLeft: event.seatLimit - registeredCount
    };

    res.status(200).json({ success: true, event: eventWithCounts });
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, venue, date, seatLimit } = req.body;

    if (!isValidObjectId(id)) {
      throw new ApiError(400, 'Invalid event ID format.');
    }

    const event = await Event.findById(id);
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }

    // Validate fields if provided
    if (title !== undefined) {
      if (!title || !title.trim()) {
        throw new ApiError(400, 'Title is required.');
      }
    }
    if (venue !== undefined) {
      if (!venue || !venue.trim()) {
        throw new ApiError(400, 'Venue is required.');
      }
    }
    if (date !== undefined) {
      const eventDate = new Date(date);
      if (isNaN(eventDate.getTime()) || eventDate <= new Date()) {
        throw new ApiError(400, 'Date must be a valid future date.');
      }
    }
    if (seatLimit !== undefined) {
      if (!Number.isInteger(seatLimit) || seatLimit < 1) {
        throw new ApiError(400, 'Seat limit must be a whole number of at least 1.');
      }
      // Check current registered count
      const registeredCounts = await getRegisteredCounts([event._id]);
      const registeredCount = registeredCounts[event._id.toString()] || 0;
      if (seatLimit < registeredCount) {
        throw new ApiError(400, `Seat limit cannot be below current registered count (${registeredCount}).`);
      }
    }

    // Update fields
    if (title !== undefined) event.title = title.trim();
    if (description !== undefined) event.description = description?.trim() || '';
    if (venue !== undefined) event.venue = venue.trim();
    if (date !== undefined) event.date = new Date(date);
    if (seatLimit !== undefined) event.seatLimit = seatLimit;

    await event.save();

    const registeredCounts = await getRegisteredCounts([event._id]);
    const registeredCount = registeredCounts[event._id.toString()] || 0;

    res.status(200).json({
      success: true,
      event: {
        ...event.toObject(),
        registeredCount,
        seatsLeft: event.seatLimit - registeredCount
      }
    });
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new ApiError(400, 'Invalid event ID format.');
    }

    const event = await Event.findById(id);
    if (!event) {
      throw new ApiError(404, 'Event not found.');
    }

    // Delete associated registrations
    await Registration.deleteMany({ event: event._id });

    await event.deleteOne();

    res.status(200).json({ success: true, message: 'Event and its registrations deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = { createEvent, getEvents, getEventById, updateEvent, deleteEvent };
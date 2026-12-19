
const ApiError = require('../utils/ApiError');

// Centralized Express error handler
const errorHandler = (err, req, res, next) => {
  if (!err.statusCode || err.statusCode >= 500) console.error(err);
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid identifier format.';
  }

  res.status(statusCode).json({ success: false, message });
};

module.exports = errorHandler;

const ApiError = require('../utils/ApiError');

// Only allow admin users
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'User not authenticated.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Access denied. Admin role required.'));
    }
    next();
  };
};

module.exports = authorize;

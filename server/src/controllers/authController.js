const User = require('../models/User');
const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const { body, param, validationResult } = require('express-validator');

// Helper to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((e) => e.msg);
    throw new ApiError(400, errorMessages);
  }
  next();
};

// Signup: always creates role "student"
const signup = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { name, email, password } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        throw new ApiError(400, 'User already exists with this email.');
      }

      // Hash password with bcryptjs
      const saltRounds = 12;
      const hashedPassword = await new Promise((resolve, reject) => {
        require('bcryptjs').hash(password, saltRounds, (err, hash) => {
          if (err) reject(err);
          else resolve(hash);
        });
      });

      // Always role = student
      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'student'
      });

      // Generate JWT (7 days expiry)
      const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      // Return user without password and the token
      const userObj = user.toObject();
      delete userObj.password;

      res.status(201).json({
        success: true,
        token,
        user: userObj
      });
    } catch (error) {
      next(error);
    }
  }
];

// Login: check email and password
const login = [
  body('email').trim().notEmpty().withMessage('Email is required').isEmail().withMessage('Please provide a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;

      // Find user by email
      const user = await User.findOne({ email }).select('+password');
      if (!user) {
        throw new ApiError(401, 'Invalid email or password.');
      }

      // Compare password
      const isMatch = await new Promise((resolve, reject) => {
        require('bcryptjs').compare(password, user.password, (err, match) => {
          if (err) reject(err);
          else resolve(match);
        });
      });

      if (!isMatch) {
        throw new ApiError(401, 'Invalid email or password.');
      }

      // Generate JWT (7 days expiry)
      const token = jwt.sign(
        { id: user._id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      // Return user without password and the token
      const userObj = user.toObject();
      delete userObj.password;

      res.status(200).json({
        success: true,
        token,
        user: userObj
      });
    } catch (error) {
      next(error);
    }
  }
];

// GET /api/auth/me - get current user
const getMe = async (req, res, next) => {
  try {
    if (!req.user) {
      throw new ApiError(401, 'User not authenticated.');
    }
    const user = await User.findById(req.user._id).select('-password');
    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { signup, login, getMe };

const { check } = require('express-validator');

exports.signupValidation = [
  check('firstName')
    .notEmpty().withMessage('First name is required')
    .trim()
    .isLength({ min: 2 }).withMessage('First name must be at least 2 characters')
    .matches(/^[a-zA-Z\s]+$/).withMessage('First name must contain only letters'),

  check('lastName')
    .notEmpty().withMessage('Last name is required')
    .trim()
    .isLength({ min: 2 }).withMessage('Last name must be at least 2 characters')
    .matches(/^[a-zA-Z\s]+$/).withMessage('Last name must contain only letters'),

  check('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),

  check('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/).withMessage('Password must contain at least one letter and one number'),

  check('confirmPassword')
    .trim()
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    })
];

exports.loginValidation = [
  check('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email')
    .normalizeEmail(),

  check('password')
    .notEmpty().withMessage('Password is required')
];

exports.homeValidation = [
  check('houseName')
    .notEmpty().withMessage('House name is required')
    .trim()
    .isLength({ min: 3 }).withMessage('House name must be at least 3 characters'),

  check('price')
    .notEmpty().withMessage('Price is required')
    .isFloat({ min: 0 }).withMessage('Price must be a positive number'),

  check('location')
    .notEmpty().withMessage('Location is required')
    .trim(),

  check('rating')
    .optional()
    .isFloat({ min: 0, max: 5 }).withMessage('Rating must be between 0 and 5'),

  check('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters')
];

exports.bookingValidation = [
  check('checkIn')
    .notEmpty().withMessage('Check-in date is required')
    .isISO8601().withMessage('Invalid check-in date'),

  check('checkOut')
    .notEmpty().withMessage('Check-out date is required')
    .isISO8601().withMessage('Invalid check-out date')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.checkIn)) {
        throw new Error('Check-out must be after check-in');
      }
      return true;
    }),

  check('guests')
    .optional()
    .isInt({ min: 1 }).withMessage('At least 1 guest required')
];

exports.reportValidation = [
  check('reason')
    .notEmpty().withMessage('Reason is required')
    .isIn(['inappropriate', 'misleading', 'scam', 'safety', 'discrimination', 'other'])
    .withMessage('Invalid reason'),

  check('description')
    .notEmpty().withMessage('Description is required')
    .trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Description must be 10-1000 characters')
];

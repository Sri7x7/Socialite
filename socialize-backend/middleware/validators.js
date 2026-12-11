// Input Validation Middleware using express-validator
const { body, param, query, validationResult } = require('express-validator');

// Middleware to check validation results
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      }))
    });
  }
  next();
};

// Auth Validators
const signupValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('fullName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Full name must be between 2 and 50 characters'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  validate
];

const loginValidator = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  validate
];

// Post Validators
const isValidMediaPathOrUrl = (value) => {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  if (value.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const createPostValidator = [
  body('caption')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 2200 })
    .withMessage('Caption cannot exceed 2200 characters'),
  body('imageUrl')
    .optional({ values: 'falsy' })
    .custom(isValidMediaPathOrUrl)
    .withMessage('Please provide a valid image URL'),
  body('location')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 120 })
    .withMessage('Location cannot exceed 120 characters'),
  validate
];

const changePasswordValidator = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters'),
  validate
];

const commentValidator = [
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Comment text is required')
    .isLength({ max: 500 })
    .withMessage('Comment cannot exceed 500 characters'),
  validate
];

// User Validators
const updateProfileValidator = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Full name must be between 2 and 50 characters'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 150 })
    .withMessage('Bio cannot exceed 150 characters'),
  body('username')
    .optional()
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  validate
];

// Message Validators
const sendMessageValidator = [
  body('recipientId')
    .notEmpty()
    .withMessage('Recipient ID is required')
    .isMongoId()
    .withMessage('Invalid recipient ID'),
  body('text')
    .trim()
    .notEmpty()
    .withMessage('Message text is required')
    .isLength({ max: 1000 })
    .withMessage('Message cannot exceed 1000 characters'),
  validate
];

// Pagination Validators
const paginationValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  validate
];

// ID Validators
const mongoIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ID format'),
  validate
];

const postIdValidator = [
  param('postId')
    .isMongoId()
    .withMessage('Invalid post ID format'),
  validate
];

const userIdValidator = [
  param('userId')
    .isMongoId()
    .withMessage('Invalid user ID format'),
  validate
];

module.exports = {
  validate,
  signupValidator,
  loginValidator,
  createPostValidator,
  changePasswordValidator,
  commentValidator,
  updateProfileValidator,
  sendMessageValidator,
  paginationValidator,
  mongoIdValidator,
  postIdValidator,
  userIdValidator
};
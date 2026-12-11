// Rate Limiting to prevent abuse
const rateLimit = require('express-rate-limit');

// General API limiter - 1000 requests per 15 minutes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  message: {
    success: false,
    message: 'Too many requests, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter limiter for auth routes - 5 attempts per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes'
  }
});

// Create post limiter - 10 posts per hour
const createPostLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: {
    success: false,
    message: 'You can only create 10 posts per hour'
  }
});

// Comment limiter - 30 comments per 15 minutes
const commentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: {
    success: false,
    message: 'Too many comments, please slow down'
  }
});

// Message limiter - 50 messages per 15 minutes
const messageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: {
    success: false,
    message: 'Too many messages, please slow down'
  }
});

// Follow limiter - 20 follows per hour
const followLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: {
    success: false,
    message: 'You can only follow 20 users per hour'
  }
});

module.exports = {
  apiLimiter,
  authLimiter,
  createPostLimiter,
  commentLimiter,
  messageLimiter,
  followLimiter
};
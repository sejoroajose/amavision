import rateLimit from 'express-rate-limit'
import { RateLimitError } from '../utils/errorResponse.js'

// Create a limiter for general API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res, next) => {
    next(new RateLimitError('Too many requests, please try again later.'))
  },
})

// Create a stricter limiter for authentication attempts
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit each IP to 10 login attempts per hour
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(
      new RateLimitError(
        'Too many login attempts, please try again after an hour.'
      )
    )
  },
})

module.exports = {
  apiLimiter,
  authLimiter,
}

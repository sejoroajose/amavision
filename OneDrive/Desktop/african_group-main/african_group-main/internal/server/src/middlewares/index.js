import { protect, authorize } from './auth.middleware.js'
import errorHandler from './error.middleware.js'
import { upload } from './upload.middleware.js'
import logger from './logger.middleware.js'
import { apiLimiter, authLimiter } from './rateLimit.middleware.js'

module.exports = {
  protect,
  authorize,
  errorHandler,
  upload,
  logger,
  apiLimiter,
  authLimiter,
}

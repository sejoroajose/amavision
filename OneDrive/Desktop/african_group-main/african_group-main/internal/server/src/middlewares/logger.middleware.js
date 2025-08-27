import morgan from 'morgan'
import fs from 'fs'
import path from 'path'

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs')
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true })
}

// Create write stream for access logs
const accessLogStream = fs.createWriteStream(path.join(logsDir, 'access.log'), {
  flags: 'a',
})

// Custom morgan token for request body (sanitized)
morgan.token('body', (req) => {
  if (req.body) {
    const sanitizedBody = { ...req.body }

    // Remove sensitive fields
    if (sanitizedBody.password) sanitizedBody.password = '[REDACTED]'
    if (sanitizedBody.confirmPassword)
      sanitizedBody.confirmPassword = '[REDACTED]'

    return JSON.stringify(sanitizedBody)
  }
  return ''
})

// Custom format
const customFormat =
  ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time ms :body'

// Development logger
const devLogger = morgan('dev')

// Production logger
const prodLogger = morgan(customFormat, {
  stream: accessLogStream,
  skip: (req, res) => res.statusCode < 400, // Only log errors
})

// Export based on environment
const logger = (req, res, next) => {
  if (process.env.NODE_ENV === 'production') {
    return prodLogger(req, res, next)
  } else {
    return devLogger(req, res, next)
  }
}

module.exports = logger

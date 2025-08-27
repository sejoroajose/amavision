import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'
import ErrorResponse from '../utils/errorResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

export const protect = asyncHandler(async (req, res, next) => {
  let token

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1]
  }

  if (!token) {
    console.log('No token provided in request')
    return next(new ErrorResponse('Access denied. No token provided.', 401))
  }

  try {
    console.log(`Verifying token: ${token.substring(0, 10)}...`)

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    console.log('Token verified successfully, user ID:', decoded.id)

    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] },
    })

    if (!user) {
      console.log(`User not found for ID: ${decoded.id}`)
      return next(new ErrorResponse('Token is valid but user not found', 401))
    }

    if (!user.isActive && !req.path.includes('/refresh')) {
      console.log(`User ${decoded.id} account is deactivated`)
      return next(
        new ErrorResponse(
          'Your account has been deactivated. Please contact an administrator/HR manager.',
          403
        )
      )
    }

    req.user = user
    console.log(
      `Authentication successful for user: ${user.employeeId || user.id}`
    )
    next()
  } catch (error) {
    console.error('Token verification failed:', error.message)

    if (error.name === 'TokenExpiredError') {
      return next(new ErrorResponse('Token has expired', 401))
    } else if (error.name === 'JsonWebTokenError') {
      return next(new ErrorResponse('Invalid token', 401))
    } else if (error.name === 'NotBeforeError') {
      return next(new ErrorResponse('Token not active yet', 401))
    } else {
      return next(new ErrorResponse('Token verification failed', 401))
    }
  }
})

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new ErrorResponse('Access denied. Authentication required.', 401)
      )
    }

    if (!roles.includes(req.user.role)) {
      console.log(
        `Authorization failed: User role ${
          req.user.role
        } not in allowed roles [${roles.join(', ')}]`
      )
      return next(
        new ErrorResponse(
          `User role '${req.user.role}' is not authorized to access this route`,
          403
        )
      )
    }

    console.log(`Authorization successful for role: ${req.user.role}`)
    next()
  }
}

export const handleExpiredToken = asyncHandler(async (req, res, next) => {
  let token

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1]
  }

  if (!token) {
    return next()
  }

  try {
    // Try to verify token
    jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      try {
        const decoded = jwt.decode(token)
        if (decoded && decoded.id) {
          const user = await User.findByPk(decoded.id, {
            attributes: { exclude: ['password'] },
          })

          if (user && user.isActive) {
            req.tokenExpired = true
            req.userId = user.id
            return next()
          }
        }
      } catch (decodeError) {
        console.error('Failed to decode expired token:', decodeError)
      }
    }

    return next(new ErrorResponse('Token verification failed', 401))
  }
})

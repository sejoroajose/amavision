import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import User from '../models/User.js'

export const register = async (req, res) => {
  try {
    const { username, password, email, fullName, role, departmentId } = req.body

    const userExists = await User.findOne({ where: { email } })
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' })
    }

    const user = await User.create({
      username,
      password,
      email,
      fullName,
      role,
      departmentId,
    })

    if (user) {
      res.status(201).json({
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        token: generateToken(user.id),
      })
    } else {
      res.status(400).json({ message: 'Invalid user data' })
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const login = async (req, res) => {
  try {
    const { email, password } = req.body

    console.log('Login request received for:', email)

    if (!email) {
      return res.status(400).json({ message: 'Email is required' })
    }

    if (!password) {
      return res.status(400).json({ message: 'Password is required' })
    }

    const user = await User.findOne({ where: { email } })

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    if (!user.isActive) {
      return res.status(403).json({
        message:
          'Your account has been deactivated. Please contact an administrator/HR manager.',
      })
    }

    const isMatch = await bcrypt.compare(password, user.password)

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    const token = generateToken(user.id)

    res.json({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      employeeId: user.employeeId,
      token,
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
    })

    if (user) {
      res.json(user)
    } else {
      res.status(404).json({ message: 'User not found' })
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  })
}

export const refreshToken = async (req, res) => {
  try {
    let token = req.body.token

    if (!token && req.headers.authorization) {
      const authHeader = req.headers.authorization
      if (authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7)
      }
    }

    if (!token) {
      return res.status(401).json({
        message: 'Token is required',
        error: 'NO_TOKEN_PROVIDED',
      })
    }

    try {
      let decoded
      let isExpired = false

      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
      } catch (jwtError) {
        if (jwtError.name === 'TokenExpiredError') {
          decoded = jwt.decode(token)
          isExpired = true

          if (!decoded || !decoded.id) {
            return res.status(401).json({
              message: 'Invalid token format',
              error: 'INVALID_TOKEN_FORMAT',
            })
          }
        } else {
          return res.status(401).json({
            message: 'Invalid token',
            error: 'INVALID_TOKEN',
          })
        }
      }

      const user = await User.findByPk(decoded.id, {
        attributes: { exclude: ['password'] },
      })

      if (!user) {
        return res.status(401).json({
          message: 'User not found',
          error: 'USER_NOT_FOUND',
        })
      }

      if (!user.isActive) {
        return res.status(403).json({
          message:
            'Your account has been deactivated. Please contact an administrator/HR manager.',
          error: 'ACCOUNT_DEACTIVATED',
        })
      }

      const newToken = generateToken(user.id)

      console.log(
        `Token refreshed for user ${user.id}${
          isExpired ? ' (was expired)' : ' (preemptive refresh)'
        }`
      )

      res.json({
        token: newToken,
        user: {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          employeeId: user.employeeId,
        },
        refreshed: true,
        wasExpired: isExpired,
      })
    } catch (error) {
      console.error('Token verification/refresh failed:', error)
      return res.status(401).json({
        message: 'Invalid or expired token',
        error: 'TOKEN_REFRESH_FAILED',
      })
    }
  } catch (error) {
    console.error('Refresh token error:', error)
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    })
  }
}

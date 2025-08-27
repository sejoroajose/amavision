import { sendNotification } from '../config/notificationapi.js'
import crypto from 'crypto'
import { User, Department } from '../models/index.js'
import { Op } from 'sequelize'
import ErrorResponse from '../utils/errorResponse.js'
import asyncHandler from '../utils/asyncHandler.js'
import bcrypt from 'bcryptjs'

/**
 * @desc    Get all users
 * @route   GET /api/users
 * @access  Private
 */
export const getAllUsers = asyncHandler(async (req, res, next) => {
  const users = await User.findAll({
    attributes: { exclude: ['password'] },
    include: [
      {
        model: Department,
        attributes: ['id', 'name'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    count: users.length,
    data: users,
  })
})

/**
 * @desc    Get single user by ID
 * @route   GET /api/users/:id
 * @access  Private
 */
export const getUserById = asyncHandler(async (req, res, next) => {
  const user = await User.findByPk(req.params.id, {
    attributes: { exclude: ['password'] },
    include: [
      {
        model: Department,
        attributes: ['id', 'name'],
      },
    ],
  })

  if (!user) {
    return next(
      new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
    )
  }

  if (!req.user) {
    return next(new ErrorResponse('Authentication information missing', 401))
  }

  if (req.user.role !== 'admin' && req.user.id !== user.id) {
    return next(new ErrorResponse('Not authorized to view this user', 403))
  }

  res.status(200).json({
    success: true,
    data: user,
  })
})

/**
 * @desc    Create new user
 * @route   POST /api/users
 * @access  Private/Admin
 */
export const createUser = asyncHandler(async (req, res, next) => {
  const {
    username,
    password,
    fullName,
    email,
    role,
    departmentId,
    isActive,
    employeeId,
    leaveStatus,
  } = req.body

  const existingUser = await User.findOne({
    where: {
      [Op.or]: [
        { username },
        { email },
        ...(employeeId ? [{ employeeId }] : []),
      ],
    },
  })

  if (existingUser) {
    return next(
      new ErrorResponse('Username, email, or employee ID already exists', 400)
    )
  }

  if (departmentId) {
    const department = await Department.findByPk(departmentId)
    if (!department) {
      return next(
        new ErrorResponse(
          `Department not found with id of ${departmentId}`,
          404
        )
      )
    }
  }

  // Generate default password if not provided
  const userPassword = password || `${email.split('@')[0]}123`;

  const user = await User.create({
    username,
    password: userPassword,
    fullName,
    email,
    role,
    departmentId,
    isActive: isActive !== undefined ? isActive : true,
    employeeId,
    leaveStatus: leaveStatus !== undefined ? leaveStatus : false,
  })

  // Send account creation notification email with login credentials
  try {
    await sendNotification('account_creation', user, {
      userName: user.fullName || user.email,
      adminName: req.user.fullName || req.user.email,
      email: user.email,
      temporaryPassword: userPassword,
      loginUrl: `${process.env.FRONTEND_URL}/login`
    })
  } catch (error) {
    console.error('Failed to send account creation notification:', error)
  }

  // Fetch the created user with department information
  const userWithDepartment = await User.findByPk(user.id, {
    attributes: { exclude: ['password'] },
    include: [
      {
        model: Department,
        attributes: ['id', 'name'],
      },
    ],
  })

  res.status(201).json({
    success: true,
    data: userWithDepartment,
  })
})

/**
 * @desc    Update user
 * @route   PUT /api/users/:id
 * @access  Private
 */
export const updateUser = asyncHandler(async (req, res, next) => {
  const {
    username,
    fullName,
    email,
    role,
    departmentId,
    isActive,
    employeeId,
    leaveStatus,
  } = req.body

  let user = await User.findByPk(req.params.id)

  if (!user) {
    return next(
      new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
    )
  }

  if (req.user.role !== 'admin' && req.user.id !== user.id) {
    return next(new ErrorResponse('Not authorized to update this user', 403))
  }

  if (req.user.role !== 'admin') {
    if (role && role !== user.role) {
      return next(new ErrorResponse('Not authorized to change role', 403))
    }
    if (isActive !== undefined && isActive !== user.isActive) {
      return next(
        new ErrorResponse('Not authorized to change active status', 403)
      )
    }
    if (leaveStatus !== undefined && leaveStatus !== user.leaveStatus) {
      return next(
        new ErrorResponse('Not authorized to change leave status', 403)
      )
    }
  }

  // Check if employeeId is being changed and already exists
  if (employeeId && employeeId !== user.employeeId) {
    const existingEmployeeId = await User.findOne({
      where: { employeeId },
    })

    if (existingEmployeeId) {
      return next(new ErrorResponse('Employee ID already exists', 400))
    }
  }

  // Verify department exists if provided
  if (departmentId) {
    const department = await Department.findByPk(departmentId)
    if (!department) {
      return next(
        new ErrorResponse(
          `Department not found with id of ${departmentId}`,
          404
        )
      )
    }
  }

  // Update user
  user = await user.update({
    username: username || user.username,
    fullName: fullName || user.fullName,
    email: email || user.email,
    role: role || user.role,
    departmentId: departmentId !== undefined ? departmentId : user.departmentId,
    isActive: isActive !== undefined ? isActive : user.isActive,
    employeeId: employeeId !== undefined ? employeeId : user.employeeId,
    leaveStatus: leaveStatus !== undefined ? leaveStatus : user.leaveStatus,
  })

  // Fetch the updated user with department information
  const updatedUser = await User.findByPk(user.id, {
    attributes: { exclude: ['password'] },
    include: [
      {
        model: Department,
        attributes: ['id', 'name'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    data: updatedUser,
  })
})

/**
 * @desc    Delete user
 * @route   DELETE /api/users/:id
 * @access  Private/Admin
 */
export const deleteUser = asyncHandler(async (req, res, next) => {
  const user = await User.findByPk(req.params.id)

  if (!user) {
    return next(
      new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
    )
  }

  await user.destroy()

  res.status(200).json({
    success: true,
    data: {},
  })
})

/**
 * @desc    Change password
 * @route   PUT /api/users/password/:id
 * @access  Private
 */
export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body

  if (!currentPassword || !newPassword) {
    return next(
      new ErrorResponse('Please provide current and new password', 400)
    )
  }

  const user = await User.findByPk(req.params.id)

  if (!user) {
    return next(
      new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
    )
  }

  // Check if user is authorized to change password
  // Users can only change their own password
  if (req.user.id !== user.id) {
    return next(
      new ErrorResponse("Not authorized to change this user's password", 403)
    )
  }

  // Check if current password matches
  const isMatch = await bcrypt.compare(currentPassword, user.password)

  if (!isMatch) {
    return next(new ErrorResponse('Current password is incorrect', 401))
  }

  // Hash new password
  const salt = await bcrypt.genSalt(10)
  const hashedPassword = await bcrypt.hash(newPassword, salt)

  // Update password
  await user.update({
    password: hashedPassword,
  })

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  })
})

/**
 * @desc    Toggle user active status
 * @route   PUT /api/users/:id/toggle-status
 * @access  Private/Admin
 */
export const toggleUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findByPk(req.params.id)

  if (!user) {
    return next(
      new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
    )
  }

  // Toggle the isActive status
  user.isActive = !user.isActive

  await user.save()

  const updatedUser = await User.findByPk(user.id, {
    attributes: { exclude: ['password'] },
    include: [
      {
        model: Department,
        attributes: ['id', 'name'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    data: updatedUser,
  })
})

/**
 * @desc    Toggle user leave status
 * @route   PUT /api/users/:id/toggle-leave
 * @access  Private/Admin
 */
export const toggleLeaveStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findByPk(req.params.id)

  if (!user) {
    return next(
      new ErrorResponse(`User not found with id of ${req.params.id}`, 404)
    )
  }

  // Toggle the leaveStatus
  user.leaveStatus = !user.leaveStatus

  await user.save()

  const updatedUser = await User.findByPk(user.id, {
    attributes: { exclude: ['password'] },
    include: [
      {
        model: Department,
        attributes: ['id', 'name'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    data: updatedUser,
  })
})

/**
 * @desc    Find user by employee ID for passkey registration
 * @route   POST /api/users/find-by-id
 * @access  Public
 */
export const findUserByEmployeeId = asyncHandler(async (req, res, next) => {
  const { employee_id } = req.body

  if (!employee_id) {
    return next(new ErrorResponse('Please provide an employee ID', 400))
  }

  // Find the user by employee ID
  const user = await User.findOne({
    where: { employeeId: employee_id },
    attributes: [
      'id',
      'username',
      'fullName',
      'email',
      'isActive',
      'employeeId',
    ],
    include: [
      {
        model: Department,
        attributes: ['id', 'name'],
      },
    ],
  })

  if (!user) {
    return next(new ErrorResponse(`User not found with ID ${employee_id}`, 404))
  }

  // Check if user is active
  if (!user.isActive) {
    return next(new ErrorResponse('User account is inactive', 403))
  }

  res.status(200).json({
    success: true,
    data: user,
  })
})

/**
 * @desc    Reset user password (admin)
 * @route   POST /api/users/reset-password
 * @access  Private/Admin
 */
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { userId, newPassword } = req.body

  // Validate request
  if (!userId || !newPassword) {
    return next(new ErrorResponse('User ID and new password are required', 400))
  }

  // Check if user has admin rights
  if (req.user.role !== 'admin') {
    return next(
      new ErrorResponse('Not authorized to reset passwords', 403)
    )
  }

  // Check if password meets minimum requirements
  if (newPassword.length < 6) {
    return next(
      new ErrorResponse('Password must be at least 6 characters', 400)
    )
  }

  // Find the user
  const user = await User.findByPk(userId)

  if (!user) {
    return next(new ErrorResponse(`User not found with id of ${userId}`, 404))
  }

  // Generate a salt
  const salt = await bcrypt.genSalt(10)
  
  // Hash the new password
  const hashedPassword = await bcrypt.hash(newPassword, salt)

  // Update the password
  await user.update({
    password: hashedPassword
  })

  // Send notification to user about admin password reset
  try {
    await sendNotification('codeverse_password_recovery', user, {
      userName: user.fullName || user.email,
      adminName: req.user.name || req.user.email,
      timestamp: new Date().toLocaleString(),
    })
  } catch (error) {
    console.error('Failed to send password reset notification:', error)
  }

  res.status(200).json({
    success: true,
    message: 'Password has been reset successfully'
  })
})

/**
 * @desc    Check if reset token is valid
 * @route   GET /api/users/check-reset-token/:token
 * @access  Public
 */
export const checkResetToken = asyncHandler(async (req, res, next) => {
  const { token } = req.params
  console.log('Received token:', token)
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex')
  console.log('Hashed token:', hashedToken)
  const user = await User.findOne({
    where: {
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { [Op.gt]: Date.now() },
    },
  })
  console.log('User found:', user ? user.email : 'None')
  if (!user) {
    return next(new ErrorResponse('Invalid or expired token', 400))
  }
  res.status(200).json({ success: true, message: 'Token is valid' })
})

/**
 * @desc    Request password reset (forgot password)
 * @route   POST /api/users/forgot-password
 * @access  Public
 */
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body

  if (!email) {
    return next(new ErrorResponse('Email is required', 400))
  }

  const user = await User.findOne({ where: { email } })

  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If your email is registered, you will receive password reset instructions'
    })
  }

  // Generate a reset token
  const resetToken = crypto.randomBytes(20).toString('hex')

  // Hash the token and set expiry
  const hashedToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex')

  // Set token and expiry in user record
  await user.update({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: Date.now() + 30 * 60 * 1000,
  })
  console.log('Updated user:', {
    token: user.resetPasswordToken,
    expire: user.resetPasswordExpire,
  })

  // Create reset URL
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`

  // Send email with NotificationAPI
  try {
    await sendNotification('codeverse_password_recovery', user, {
      resetUrl,
      userName: user.fullName || user.email,
    })

    res.status(200).json({
      success: true,
      message: 'Password reset email sent'
    })
  } catch (error) {
    console.error('Failed to send password reset email:', error)
    
    // Reset the token and expiry if email fails
    await user.update({
      resetPasswordToken: null,
      resetPasswordExpire: null
    })

    return next(new ErrorResponse('Failed to send password reset email', 500))
  }
})

/**
 * @desc    Reset password with token (complete forgot password process)
 * @route   POST /api/users/reset-password/:token
 * @access  Public
 */
export const resetPasswordWithToken = asyncHandler(async (req, res, next) => {
  const { token } = req.params

  // Convert token to hashed version for database lookup
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex')

  // Find user with token and valid expiry
  const user = await User.findOne({
    where: {
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { [Op.gt]: Date.now() },
    },
  })

  // If this is a GET request (checking token validity)
  if (req.method === 'GET') {
    if (!user) {
      return next(new ErrorResponse('Invalid or expired token', 400))
    }

    return res.status(200).json({
      success: true,
      message: 'Token is valid',
    })
  }

  // If this is a POST request (resetting password)
  if (req.method === 'POST') {
    const { password } = req.body

    if (!password) {
      return next(new ErrorResponse('Password is required', 400))
    }

    if (password.length < 6) {
      return next(
        new ErrorResponse('Password must be at least 6 characters', 400)
      )
    }

    if (!user) {
      return next(new ErrorResponse('Invalid or expired token', 400))
    }

    const salt = await bcrypt.genSalt(10)
    const hashedPassword = await bcrypt.hash(password, salt)

    await user.update({
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpire: null,
    })

    try {
      await sendNotification('africangroup_reset_confirmation', user, {
        userName: user.fullName || user.email,
        timestamp: new Date().toLocaleString(),
      })
    } catch (error) {
      console.error('Failed to send password reset confirmation:', error)
    }

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully',
    })
  }
})
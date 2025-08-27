import cloudinary from 'cloudinary'
import { User } from '../models/index.js'
import asyncHandler from '../utils/asyncHandler.js'
import ErrorResponse from '../utils/errorResponse.js'

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

/**
 * @desc    Upload user avatar
 * @route   POST /api/users/:id/avatar
 * @access  Private
 */
export const uploadAvatar = asyncHandler(async (req, res, next) => {
  const userId = req.params.id

  // Check permissions - users can only update their own avatar unless admin
  if (req.user.id !== parseInt(userId) && req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to update this user', 403))
  }

  // Check if file exists in request
  if (!req.files || !req.files.avatar) {
    return next(new ErrorResponse('No file uploaded', 400))
  }

  const file = req.files.avatar

  // Check file size
  if (file.size > 5 * 1024 * 1024) {
    // 5MB
    return next(new ErrorResponse('File too large, max 5MB allowed', 400))
  }

  // Check file type
  if (!file.mimetype.startsWith('image')) {
    return next(new ErrorResponse('Please upload an image file', 400))
  }

  try {
    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(file.tempFilePath, {
      folder: 'avatars',
      width: 300,
      height: 300,
      crop: 'fill',
      gravity: 'face',
    })

    // Find user and update avatar
    const user = await User.findByPk(userId)

    if (!user) {
      return next(new ErrorResponse(`User not found with id of ${userId}`, 404))
    }

    // Update user's avatar URL
    await user.update({
      avatar: result.secure_url,
    })

    res.status(200).json({
      success: true,
      data: {
        avatar: result.secure_url,
      },
    })
  } catch (error) {
    console.error('Cloudinary upload error:', error)
    return next(new ErrorResponse('Error uploading image', 500))
  }
})

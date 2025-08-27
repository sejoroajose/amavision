import express from 'express'
const router = express.Router()
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  changePassword,
  toggleUserStatus,
  toggleLeaveStatus,
  findUserByEmployeeId,
  resetPassword,
  forgotPassword,
  resetPasswordWithToken,
} from '../controllers/user.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'
import { uploadAvatar } from '../controllers/uploadController.js'
import fileUpload from 'express-fileupload'
import User from '../models/User.js'


router.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: '/tmp/',
    limits: { fileSize: 5 * 1024 * 1024 },
  })
)

// Public routes
router.post('/forgot-password', forgotPassword)
router.post('/reset-password/:token', resetPasswordWithToken)
router.post('/find-by-id', findUserByEmployeeId)
router.get('/check-reset-token/:token', resetPasswordWithToken)

// Protected routes
router.get('/', protect, getAllUsers)
router.get('/:id', protect, getUserById)
router.post('/', protect, authorize('admin'), createUser)
router.put('/:id', protect, updateUser)
router.delete('/:id', protect, authorize('admin'), deleteUser)
router.put('/password/:id', protect, changePassword)
router.put('/:id/toggle-status', protect, authorize('admin'), toggleUserStatus)
router.put('/:id/toggle-leave', protect, authorize('admin'), toggleLeaveStatus)

// Admin-only routes
router.post('/reset-password', protect, authorize('admin'), resetPassword)

router.post('/:id/avatar', protect, uploadAvatar)


export default router

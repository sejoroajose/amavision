import express from 'express'
const router = express.Router()
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  createNotification,
  setupWebSocketConnection,
} from '../controllers/notification.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'

// Get notifications with optional filters
router.get('/', protect, getNotifications)

// Get unread notification count
router.get('/unread/count', protect, getUnreadCount)

// Mark single notification as read
router.put('/:notificationId/read', protect, markAsRead)

// Mark all notifications as read
router.put('/read-all', protect, markAllAsRead)

// Delete a notification
router.delete('/:notificationId', protect, deleteNotification)

// Create a notification (admin/system use)
router.post('/', protect, authorize('admin', 'system'), createNotification)


export default router

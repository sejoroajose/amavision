import express from 'express'
const router = express.Router()
import {
  createConversation,
  getConversations,
  sendMessage,
  getConversationMessages,
  addParticipants,
  removeParticipant,
  createAnnouncement,
  getAnnouncements,
  deleteMessage,
  updateMessage,
  markMessagesAsRead,
  updateConversation,
  deleteConversation,
} from '../controllers/communication.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'

// Conversation routes
router.post('/conversations', protect, createConversation)
router.get('/conversations', protect, getConversations)
router.put('/conversations/:conversationId', protect, updateConversation)
router.get(
  '/conversations/:conversationId/messages',
  protect,
  getConversationMessages
)
router.post(
  '/conversations/:conversationId/participants',
  protect,
  addParticipants
)
router.delete(
  '/conversations/:conversationId/participants/:userId',
  protect,
  removeParticipant
)
router.post('/conversations/:conversationId/read', protect, markMessagesAsRead)
router.delete(
  '/conversations/:conversationId',
  protect,
  authorize('admin'),
  deleteConversation
)

// Message routes
router.post('/messages', protect, sendMessage)
router.put('/messages/:messageId', protect, updateMessage)
router.delete('/messages/:messageId', protect, deleteMessage)

// Announcement routes
router.post(
  '/announcements',
  protect,
  authorize('admin', 'manager'),
  createAnnouncement
)
router.get('/announcements', protect, getAnnouncements)

export default router

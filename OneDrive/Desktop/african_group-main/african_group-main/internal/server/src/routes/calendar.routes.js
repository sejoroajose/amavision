import express from 'express'
import {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  addAttendee,
  removeAttendee,
  respondToEvent,
  getUserEvents,
  getCurrentUserEvents, 
} from '../controllers/calendar.controller.js'
import { protect } from '../middlewares/auth.middleware.js'

const router = express.Router()

router.post('/', protect, createEvent)
router.get('/', protect, getEvents)
router.get('/current-user', protect, getCurrentUserEvents) 
router.get('/user/:userId', protect, getUserEvents)
router.get('/:id', protect, getEventById)
router.put('/:id', protect, updateEvent)
router.delete('/:id', protect, deleteEvent)
router.post('/:id/attendees', protect, addAttendee)
router.delete('/:id/attendees/:userId', protect, removeAttendee)
router.put('/attendees/:eventId', protect, respondToEvent)

export default router

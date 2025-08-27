import express from 'express'
import holidayController from '../controllers/holiday.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'

const router = express.Router()

// Admin-only routes
router.post('/', protect, authorize('admin'), holidayController.addHoliday)
router.put('/:id', protect, authorize('admin'), holidayController.updateHoliday)
router.delete(
  '/:id',
  protect,
  authorize('admin'),
  holidayController.deleteHoliday
)

// Routes accessible to all authenticated users
router.get('/', protect, holidayController.getHolidays)
router.get('/check', protect, holidayController.isHoliday)

export default router

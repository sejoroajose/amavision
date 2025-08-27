import express from 'express'
const router = express.Router()
import {
  createTraining,
  getTrainings,
  getTrainingById,
  updateTraining,
  deleteTraining,
  assignTraining,
  completeTraining,
  getStaffTrainings,
  getStudentTrainings,
  getUserTrainings,
  updateUserProgress,
} from '../controllers/training.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'

router.post('/', protect, authorize('admin', 'manager'), createTraining)
router.get('/', protect, getTrainings)
router.get('/:id', protect, getTrainingById)
router.put('/:id', protect, authorize('admin', 'manager'), updateTraining)
router.delete('/:id', protect, authorize('admin', 'manager'), deleteTraining)
router.post(
  '/:id/assign',
  protect,
  authorize('admin', 'manager'),
  assignTraining
)
router.put('/:id/complete', protect, completeTraining)
router.get('/staff', protect, getStaffTrainings)
router.get('/student', protect, getStudentTrainings)
router.get('/user/:userId', protect, getUserTrainings)
router.put('/progress/:trainingId', protect, updateUserProgress)

export default router

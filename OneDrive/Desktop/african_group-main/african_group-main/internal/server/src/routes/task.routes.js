import express from 'express'
const router = express.Router()
import {
  createTask,
  getAllTasks,
  getTaskById,
  updateTask,
  deleteTask,
  assignTask,
  completeTask,
  getUserTasks,
  getDepartmentTasks,
  getCurrentUserTasks, 
} from '../controllers/task.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'

router.post('/', protect, createTask)
router.get('/', protect, getAllTasks)
router.get('/current-user', protect, getCurrentUserTasks)
router.get('/user/:userId', protect, getUserTasks)
router.get('/department/:departmentId', protect, getDepartmentTasks)
router.get('/:id', protect, getTaskById)
router.put('/:id', protect, updateTask)
router.delete('/:id', protect, deleteTask)
router.post('/:id/assign', protect, assignTask)
router.put('/:id/complete', protect, completeTask)

export default router

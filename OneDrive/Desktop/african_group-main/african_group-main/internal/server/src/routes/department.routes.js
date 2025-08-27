import express from 'express'
const router = express.Router()
import {
  getAllDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentUsers,
} from '../controllers/department.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'

router.get('/', protect, getAllDepartments)
router.get('/:id', protect, getDepartmentById)
router.post('/', protect, authorize('admin'), createDepartment)
router.put('/:id', protect, authorize('admin'), updateDepartment)
router.delete('/:id', protect, authorize('admin'), deleteDepartment)
router.get('/:id/users', protect, getDepartmentUsers)

export default router

import express from 'express'
const router = express.Router()
import {
  register,
  login,
  getMe,
  refreshToken,
} from '../controllers/auth.controller.js'
import { protect } from '../middlewares/auth.middleware.js'

router.post('/register', register)
router.post('/login', login)
router.get('/me', protect, getMe)
router.post('/refresh', refreshToken) 

export default router

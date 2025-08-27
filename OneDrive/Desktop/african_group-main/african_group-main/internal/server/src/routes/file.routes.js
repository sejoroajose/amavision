import express from 'express'
const router = express.Router()
import {
  uploadFile,
  getFiles,
  getFileById,
  deleteFile,
  createFolder,
  getFolders,
  updateFolder,
  deleteFolder,
} from '../controllers/file.controller.js'
import { protect } from '../middlewares/auth.middleware.js'
import { upload } from '../middlewares/upload.middleware.js'

router.post('/folders', protect, createFolder)
router.get('/folders', protect, getFolders)
router.put('/folders/:id', protect, updateFolder)
router.delete('/folders/:id', protect, deleteFolder)

router.post('/', protect, upload.single('file'), uploadFile)
router.get('/', protect, getFiles)
router.get('/:id', protect, getFileById)
router.delete('/:id', protect, deleteFile)

export default router

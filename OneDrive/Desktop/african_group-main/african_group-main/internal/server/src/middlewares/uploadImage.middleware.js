import multer from 'multer'
import path from 'path'
import fs from 'fs'
import crypto from 'crypto'

// Create uploads directory if it doesn't exist
const createUploadDirectories = () => {
  const avatarsDir = path.join('public', 'uploads', 'avatars')

  if (!fs.existsSync(path.join('public', 'uploads'))) {
    fs.mkdirSync(path.join('public', 'uploads'), { recursive: true })
  }

  if (!fs.existsSync(avatarsDir)) {
    fs.mkdirSync(avatarsDir, { recursive: true })
  }
}

createUploadDirectories()

// Configure avatar storage
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join('public', 'uploads', 'avatars'))
  },
  filename: (req, file, cb) => {
    // Generate unique filename
    const uniqueSuffix = crypto.randomBytes(16).toString('hex')
    cb(
      null,
      `avatar-${Date.now()}-${uniqueSuffix}${path.extname(file.originalname)}`
    )
  },
})

// Create avatar upload middleware
const uploadAvatar = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|gif|webp/
    const mimetype = filetypes.test(file.mimetype)
    const extname = filetypes.test(
      path.extname(file.originalname).toLowerCase()
    )

    if (mimetype && extname) {
      return cb(null, true)
    }

    cb(new Error('Only image files are allowed!'))
  },
})

export { uploadAvatar }

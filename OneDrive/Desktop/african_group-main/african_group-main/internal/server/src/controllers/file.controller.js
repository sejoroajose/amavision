import path from 'path'
import File from '../models/File.js'
import Folder from '../models/Folder.js'
import ErrorResponse from '../utils/errorResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

// @desc    Upload a file
// @route   POST /api/files
// @access  Protected
export const uploadFile = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new ErrorResponse('No file uploaded', 400))
  }

  // Build file data based on multer file object and optional folderId from the body
  const fileData = {
    name: req.file.originalname,
    path: req.file.path,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedBy: req.user.id,
    folderId: req.body.folderId || null,
  }

  const file = await File.create(fileData)

  res.status(201).json({
    success: true,
    data: file,
  })
})

// @desc    Get all files for the logged-in user (optionally filtered by folderPath)
// @route   GET /api/files
// @access  Protected
export const getFiles = asyncHandler(async (req, res, next) => {
  const { folderPath } = req.query
  let whereClause = { uploadedBy: req.user.id }

  // If folderPath is provided, find the corresponding folder first
  if (folderPath) {
    let folderId = null

    if (folderPath === '/' || folderPath === '') {
      // Root folder - folderId should be null
      folderId = null
    } else {
      // Find the folder by path
      const folder = await Folder.findOne({
        where: {
          userId: req.user.id,
          path: folderPath,
        },
      })

      if (folder) {
        folderId = folder.id
      } else {
        return next(
          new ErrorResponse(`Folder not found with path ${folderPath}`, 404)
        )
      }
    }

    whereClause.folderId = folderId
  }

  const files = await File.findAll({ where: whereClause })

  res.status(200).json({
    success: true,
    count: files.length,
    data: files,
  })
})

// @desc    Get a single file by ID
// @route   GET /api/files/:id
// @access  Protected
export const getFileById = asyncHandler(async (req, res, next) => {
  try {
    const file = await File.findByPk(req.params.id)

    if (!file) {
      return next(
        new ErrorResponse(`File not found with id ${req.params.id}`, 404)
      )
    }

    if (file.uploadedBy !== req.user.id) {
      return next(new ErrorResponse('Not authorized to access this file', 403))
    }

    res.status(200).json({
      success: true,
      data: file,
    })
  } catch (error) {
    console.error('Error in getFileById:', error)
    return next(new ErrorResponse('Server error retrieving file', 500))
  }
})


// @desc    Delete a file by ID
// @route   DELETE /api/files/:id
// @access  Protected
export const deleteFile = asyncHandler(async (req, res, next) => {
  const file = await File.findByPk(req.params.id)

  if (!file) {
    return next(
      new ErrorResponse(`File not found with id ${req.params.id}`, 404)
    )
  }

  // Optionally, check if the user owns the file
  if (file.uploadedBy !== req.user.id) {
    return next(new ErrorResponse('Not authorized to delete this file', 403))
  }

  await file.destroy()

  res.status(200).json({
    success: true,
    data: {},
  })
})

// @desc    Create a new folder
// @route   POST /api/files/folders
// @access  Protected
export const createFolder = asyncHandler(async (req, res, next) => {
  const { name, parentId } = req.body

  if (!name) {
    return next(new ErrorResponse('Folder name is required', 400))
  }

  // Calculate folder path
  let folderPath = '/'

  if (parentId) {
    const parentFolder = await Folder.findByPk(parentId)
    if (!parentFolder) {
      return next(
        new ErrorResponse(`Parent folder not found with id ${parentId}`, 404)
      )
    }
    folderPath = path.join(parentFolder.path, parentFolder.name, '/')
  }

  const folder = await Folder.create({
    name,
    parentId: parentId || null,
    userId: req.user.id, // associate folder with the logged-in user
    path: folderPath,
  })

  res.status(201).json({
    success: true,
    data: folder,
  })
})

// @desc    Get all folders for the logged-in user (optionally filtered by folderPath)
// @route   GET /api/files/folders
// @access  Protected
export const getFolders = asyncHandler(async (req, res, next) => {
  const { folderPath } = req.query
  let whereClause = { userId: req.user.id }

  if (folderPath) {
    if (folderPath === '/' || folderPath === '') {
      // Root level folders
      whereClause.parentId = null
    } else {
      // Find parent folder by path
      const parentFolder = await Folder.findOne({
        where: {
          userId: req.user.id,
          path: folderPath,
        },
      })

      if (parentFolder) {
        whereClause.parentId = parentFolder.id
      } else {
        return next(
          new ErrorResponse(`Folder not found with path ${folderPath}`, 404)
        )
      }
    }
  }

  const folders = await Folder.findAll({ where: whereClause })

  res.status(200).json({
    success: true,
    count: folders.length,
    data: folders,
  })
})

// @desc    Update a folder by ID
// @route   PUT /api/files/folders/:id
// @access  Protected
export const updateFolder = asyncHandler(async (req, res, next) => {
  let folder = await Folder.findByPk(req.params.id)

  if (!folder) {
    return next(
      new ErrorResponse(`Folder not found with id ${req.params.id}`, 404)
    )
  }

  // Ensure that the logged-in user owns this folder
  if (folder.userId !== req.user.id) {
    return next(new ErrorResponse('Not authorized to update this folder', 403))
  }

  folder = await folder.update(req.body)

  res.status(200).json({
    success: true,
    data: folder,
  })
})

// @desc    Delete a folder by ID
// @route   DELETE /api/files/folders/:id
// @access  Protected
export const deleteFolder = asyncHandler(async (req, res, next) => {
  const folder = await Folder.findByPk(req.params.id)

  if (!folder) {
    return next(
      new ErrorResponse(`Folder not found with id ${req.params.id}`, 404)
    )
  }

  // Ensure that the logged-in user owns this folder
  if (folder.userId !== req.user.id) {
    return next(new ErrorResponse('Not authorized to delete this folder', 403))
  }

  await folder.destroy()

  res.status(200).json({
    success: true,
    data: {},
  })
})

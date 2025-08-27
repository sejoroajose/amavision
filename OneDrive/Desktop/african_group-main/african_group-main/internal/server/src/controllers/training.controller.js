import { Training, User, UserTraining } from '../models/index.js'
import ErrorResponse from '../utils/errorResponse.js'
import asyncHandler from '../utils/asyncHandler.js'
import { Op } from 'sequelize'

/**
 * @desc    Create new training
 * @route   POST /api/trainings
 * @access  Private/Admin/Manager
 */
export const createTraining = asyncHandler(async (req, res, next) => {
  const {
    title,
    description,
    content,
    duration,
    category,
    skillLevel,
    prerequisites,
    targetAudience,
  } = req.body

  const training = await Training.create({
    title,
    description,
    content,
    duration,
    category,
    skillLevel,
    prerequisites,
    targetAudience,
    createdBy: req.user.id,
  })

  res.status(201).json({
    success: true,
    data: training,
  })
})

/**
 * @desc    Get all trainings
 * @route   GET /api/trainings
 * @access  Private
 */
export const getTrainings = asyncHandler(async (req, res, next) => {
  // Implement pagination, filtering and sorting
  const page = parseInt(req.query.page, 10) || 1
  const limit = parseInt(req.query.limit, 10) || 10
  const startIndex = (page - 1) * limit
  const endIndex = page * limit
  const total = await Training.count()

  // Filter options
  const filterOptions = {}
  if (req.query.category) {
    filterOptions.category = req.query.category
  }
  if (req.query.skillLevel) {
    filterOptions.skillLevel = req.query.skillLevel
  }

  // Sorting options
  let order = [['createdAt', 'DESC']]
  if (req.query.sort) {
    const sortField = req.query.sort.startsWith('-')
      ? req.query.sort.substring(1)
      : req.query.sort
    const sortDirection = req.query.sort.startsWith('-') ? 'DESC' : 'ASC'
    order = [[sortField, sortDirection]]
  }

  const trainings = await Training.findAll({
    where: filterOptions,
    order,
    limit,
    offset: startIndex,
    include: [
      {
        model: User,
        as: 'creator',
        attributes: ['id', 'username', 'fullName'],
      },
    ],
  })

  // Pagination result
  const pagination = {}
  if (endIndex < total) {
    pagination.next = {
      page: page + 1,
      limit,
    }
  }
  if (startIndex > 0) {
    pagination.prev = {
      page: page - 1,
      limit,
    }
  }

  res.status(200).json({
    success: true,
    count: trainings.length,
    pagination,
    data: trainings,
  })
})

/**
 * @desc    Get single training by ID
 * @route   GET /api/trainings/:id
 * @access  Private
 */
export const getTrainingById = asyncHandler(async (req, res, next) => {
  const training = await Training.findByPk(req.params.id, {
    include: [
      {
        model: User,
        as: 'creator',
        attributes: ['id', 'username', 'fullName'],
      },
    ],
  })

  if (!training) {
    return next(
      new ErrorResponse(`Training not found with id of ${req.params.id}`, 404)
    )
  }

  res.status(200).json({
    success: true,
    data: training,
  })
})

/**
 * @desc    Update training
 * @route   PUT /api/trainings/:id
 * @access  Private/Admin/Manager
 */
export const updateTraining = asyncHandler(async (req, res, next) => {
  let training = await Training.findByPk(req.params.id)

  if (!training) {
    return next(
      new ErrorResponse(`Training not found with id of ${req.params.id}`, 404)
    )
  }

  // Check if user created the training or is admin
  if (training.createdBy !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse('Not authorized to update this training', 403)
    )
  }

  training = await training.update(req.body)

  res.status(200).json({
    success: true,
    data: training,
  })
})

/**
 * @desc    Delete training
 * @route   DELETE /api/trainings/:id
 * @access  Private/Admin/Manager
 */
export const deleteTraining = asyncHandler(async (req, res, next) => {
  const training = await Training.findByPk(req.params.id)

  if (!training) {
    return next(
      new ErrorResponse(`Training not found with id of ${req.params.id}`, 404)
    )
  }

  // Check if user created the training or is admin
  if (training.createdBy !== req.user.id && req.user.role !== 'admin') {
    return next(
      new ErrorResponse('Not authorized to delete this training', 403)
    )
  }

  // Delete associated user trainings first
  await UserTraining.destroy({
    where: { trainingId: req.params.id },
  })

  // Then delete the training
  await training.destroy()

  res.status(200).json({
    success: true,
    data: {},
  })
})

/**
 * @desc    Assign training to users
 * @route   POST /api/trainings/:id/assign
 * @access  Private/Admin/Manager
 */
export const assignTraining = asyncHandler(async (req, res, next) => {
  const { userIds, dueDate } = req.body

  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
    return next(new ErrorResponse('Please provide userIds array', 400))
  }

  const training = await Training.findByPk(req.params.id)

  if (!training) {
    return next(
      new ErrorResponse(`Training not found with id of ${req.params.id}`, 404)
    )
  }

  // Validate that all users exist
  const users = await User.findAll({
    where: {
      id: {
        [Op.in]: userIds,
      },
    },
  })

  if (users.length !== userIds.length) {
    return next(new ErrorResponse('One or more users not found', 404))
  }

  // Check for existing assignments to avoid duplicates
  const existingAssignments = await UserTraining.findAll({
    where: {
      userId: {
        [Op.in]: userIds,
      },
      trainingId: req.params.id,
    },
  })

  const existingUserIds = existingAssignments.map((a) => a.userId)
  const newUserIds = userIds.filter((id) => !existingUserIds.includes(id))

  // Create assignments for new users
  const assignments = []
  for (const userId of newUserIds) {
    assignments.push({
      userId,
      trainingId: training.id,
      assignedBy: req.user.id,
      dueDate: dueDate || null,
      status: 'assigned',
      progress: 0,
    })
  }

  if (assignments.length > 0) {
    await UserTraining.bulkCreate(assignments)
  }

  res.status(200).json({
    success: true,
    message: `Training assigned to ${assignments.length} new users. ${existingAssignments.length} users were already assigned.`,
  })
})

/**
 * @desc    Mark training as completed by user
 * @route   PUT /api/trainings/:id/complete
 * @access  Private
 */
export const completeTraining = asyncHandler(async (req, res, next) => {
  const training = await Training.findByPk(req.params.id)

  if (!training) {
    return next(
      new ErrorResponse(`Training not found with id of ${req.params.id}`, 404)
    )
  }

  let userTraining = await UserTraining.findOne({
    where: {
      userId: req.user.id,
      trainingId: req.params.id,
    },
  })

  if (!userTraining) {
    return next(new ErrorResponse('You are not assigned to this training', 404))
  }

  userTraining = await userTraining.update({
    status: 'completed',
    progress: 100,
    completedAt: new Date(),
  })

  res.status(200).json({
    success: true,
    data: userTraining,
  })
})

/**
 * @desc    Get all trainings for staff (filtered by department or role)
 * @route   GET /api/trainings/staff
 * @access  Private
 */
export const getStaffTrainings = asyncHandler(async (req, res, next) => {
  const { departmentId, role } = req.query

  const filterOptions = {}
  if (departmentId) {
    filterOptions.targetAudience = {
      [Op.like]: `%department:${departmentId}%`,
    }
  }
  if (role) {
    filterOptions.targetAudience = {
      [Op.like]: `%role:${role}%`,
    }
  }

  const trainings = await Training.findAll({
    where: filterOptions,
    include: [
      {
        model: User,
        as: 'creator',
        attributes: ['id', 'username', 'fullName'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    count: trainings.length,
    data: trainings,
  })
})

/**
 * @desc    Get all trainings for students
 * @route   GET /api/trainings/student
 * @access  Private
 */
export const getStudentTrainings = asyncHandler(async (req, res, next) => {
  const trainings = await Training.findAll({
    where: {
      targetAudience: {
        [Op.like]: '%student%',
      },
    },
    include: [
      {
        model: User,
        as: 'creator',
        attributes: ['id', 'username', 'fullName'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    count: trainings.length,
    data: trainings,
  })
})

/**
 * @desc    Get trainings for specific user
 * @route   GET /api/trainings/user/:userId
 * @access  Private
 */
export const getUserTrainings = asyncHandler(async (req, res, next) => {
  const userId = req.params.userId

  // Check if user exists
  const user = await User.findByPk(userId)
  if (!user) {
    return next(new ErrorResponse(`User not found with id of ${userId}`, 404))
  }

  // Ensure user can only view their own trainings unless they're admin or manager
  if (
    req.user.id !== parseInt(userId) &&
    !['admin', 'manager'].includes(req.user.role)
  ) {
    return next(
      new ErrorResponse('Not authorized to view other users trainings', 403)
    )
  }

  const userTrainings = await UserTraining.findAll({
    where: { userId },
    include: [
      {
        model: Training,
        attributes: [
          'id',
          'title',
          'description',
          'duration',
          'category',
          'skillLevel',
        ],
      },
      {
        model: User,
        as: 'assigner',
        attributes: ['id', 'username', 'fullName'],
      },
    ],
  })

  res.status(200).json({
    success: true,
    count: userTrainings.length,
    data: userTrainings,
  })
})

/**
 * @desc    Update user progress in a training
 * @route   PUT /api/trainings/progress/:trainingId
 * @access  Private
 */
export const updateUserProgress = asyncHandler(async (req, res, next) => {
  const { progress } = req.body

  if (progress === undefined || progress < 0 || progress > 100) {
    return next(
      new ErrorResponse(
        'Please provide valid progress value between 0 and 100',
        400
      )
    )
  }

  let userTraining = await UserTraining.findOne({
    where: {
      userId: req.user.id,
      trainingId: req.params.trainingId,
    },
  })

  if (!userTraining) {
    return next(new ErrorResponse('You are not assigned to this training', 404))
  }

  // Update status based on progress
  let status = userTraining.status
  if (progress === 0) {
    status = 'assigned'
  } else if (progress === 100) {
    status = 'completed'
  } else if (progress > 0) {
    status = 'in-progress'
  }

  userTraining = await userTraining.update({
    progress,
    status,
    completedAt: progress === 100 ? new Date() : null,
  })

  res.status(200).json({
    success: true,
    data: userTraining,
  })
})

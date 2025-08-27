import Department from '../models/Department.js'
import User from '../models/User.js'
import ErrorResponse from '../utils/errorResponse.js'
import asyncHandler from '../utils/asyncHandler.js'

// @desc    Get all departments
// @route   GET /api/departments
// @access  Protected
export const getAllDepartments = asyncHandler(async (req, res, next) => {
  const departments = await Department.findAll({
    include: [{ 
      model: User,
      as: 'members'  
    }],
  })

  res.status(200).json({
    success: true,
    count: departments.length,
    data: departments,
  })
})

// @desc    Get a single department by ID
// @route   GET /api/departments/:id
// @access  Protected
export const getDepartmentById = asyncHandler(async (req, res, next) => {
  const department = await Department.findByPk(req.params.id)

  if (!department) {
    return next(
      new ErrorResponse(`Department not found with id ${req.params.id}`, 404)
    )
  }

  res.status(200).json({
    success: true,
    data: department,
  })
})

// @desc    Create a new department
// @route   POST /api/departments
// @access  Protected (admin only)
export const createDepartment = asyncHandler(async (req, res, next) => {
  const department = await Department.create(req.body)

  res.status(201).json({
    success: true,
    data: department,
  })
})

// @desc    Update a department by ID
// @route   PUT /api/departments/:id
// @access  Protected (admin only)
export const updateDepartment = asyncHandler(async (req, res, next) => {
  let department = await Department.findByPk(req.params.id)

  if (!department) {
    return next(
      new ErrorResponse(`Department not found with id ${req.params.id}`, 404)
    )
  }

  department = await department.update(req.body)

  res.status(200).json({
    success: true,
    data: department,
  })
})

// @desc    Delete a department by ID
// @route   DELETE /api/departments/:id
// @access  Protected (admin only)
export const deleteDepartment = asyncHandler(async (req, res, next) => {
  const department = await Department.findByPk(req.params.id)

  if (!department) {
    return next(
      new ErrorResponse(`Department not found with id ${req.params.id}`, 404)
    )
  }

  await department.destroy()

  res.status(200).json({
    success: true,
    data: {},
  })
})

// @desc    Get all users for a specific department
// @route   GET /api/departments/:id/users
// @access  Protected
export const getDepartmentUsers = asyncHandler(async (req, res, next) => {
  const users = await User.findAll({
    where: { departmentId: req.params.id },
  })

  if (!users || users.length === 0) {
    return next(
      new ErrorResponse(
        `No users found for department id ${req.params.id}`,
        404
      )
    )
  }

  res.status(200).json({
    success: true,
    count: users.length,
    data: users,
  })
})

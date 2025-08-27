import { Op } from 'sequelize'
import Task from '../models/Task.js'
import User from '../models/User.js'
import Department from '../models/Department.js'
import { sendNotificationToUser } from './notification.controller.js'

export const createTask = async (req, res) => {
  try {
    const { title, description, assigneeId, departmentId, dueDate, priority } =
      req.body

    const task = await Task.create({
      title,
      description,
      assigneeId,
      departmentId,
      createdBy: req.user.id,
      dueDate,
      priority,
      status: 'pending',
    })

    // Send notification to the assignee if there is one
    if (assigneeId) {
      await sendNotificationToUser(assigneeId, {
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `You have been assigned a new task: ${title}`,
        data: {
          taskId: task.id,
          priority: priority,
          dueDate: dueDate,
        },
      })
    }

    // Send notification to department members if a department task
    if (departmentId && !assigneeId) {
      const departmentUsers = await User.findAll({
        where: { departmentId: departmentId },
      })

      for (const user of departmentUsers) {
        if (user.id !== req.user.id) {
          // Don't notify the creator
          await sendNotificationToUser(user.id, {
            type: 'department_task',
            title: 'New Department Task',
            message: `A new task was added to your department: ${title}`,
            data: {
              taskId: task.id,
              departmentId: departmentId,
              priority: priority,
            },
          })
        }
      }
    }

    res.status(201).json(task)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getAllTasks = async (req, res) => {
  try {
    console.log('Request query:', req.query)
    console.log(
      'User data:',
      req.user ? { id: req.user.id, role: req.user.role } : 'No user'
    )

    const { status, priority, assigneeId, departmentId } = req.query

    const whereCondition = {}

    if (status) {
      const statusMap = {
        'to-do': 'pending',
        'in-progress': 'in_progress',
        completed: 'completed',
      }

      whereCondition.status = statusMap[status] || status
    }

    if (priority) whereCondition.priority = priority
    if (assigneeId) whereCondition.assigneeId = parseInt(assigneeId, 10) || null
    if (departmentId)
      whereCondition.departmentId = parseInt(departmentId, 10) || null

    if (req.user && req.user.role !== 'admin') {
      whereCondition[Op.or] = [
        { createdBy: req.user.id },
        { assigneeId: req.user.id },
        { departmentId: req.user.departmentId },
      ]
    }

    console.log('Final where condition:', JSON.stringify(whereCondition))

    const tasks = await Task.findAll({
      where: whereCondition,
      include: [
        {
          model: User,
          as: 'Assignee', 
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'Creator', 
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
      order: [['createdAt', 'DESC']],
    })

    const mappedTasks = tasks.map((task) => {
      const taskData = task.toJSON()

      if (taskData.Assignee) {
        taskData.assignee = taskData.Assignee
        delete taskData.Assignee
      }

      if (taskData.Creator) {
        taskData.creator = taskData.Creator
        delete taskData.Creator
      }

      if (taskData.status === 'pending') {
        taskData.status = 'to-do'
      } else if (taskData.status === 'in_progress') {
        taskData.status = 'in-progress'
      }

      return taskData
    })

    console.log(`Retrieved ${tasks.length} tasks`)
    res.status(200).json(mappedTasks)
  } catch (error) {
    console.error('Error in getAllTasks:', error)
    res.status(500).json({
      message: 'Server error',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    })
  }
}

export const getTaskById = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
    })

    if (!task) {
      return res.status(404).json({ message: 'Task not found' })
    }

    // Check if user has permission to view this task
    if (
      req.user.role !== 'admin' &&
      task.createdBy !== req.user.id &&
      task.assigneeId !== req.user.id &&
      task.departmentId !== req.user.departmentId
    ) {
      return res
        .status(403)
        .json({ message: 'Not authorized to view this task' })
    }

    res.status(200).json(task)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const updateTask = async (req, res) => {
  try {
    const {
      title,
      description,
      status,
      assigneeId,
      departmentId,
      dueDate,
      priority,
    } = req.body

    const task = await Task.findByPk(req.params.id)

    if (!task) {
      return res.status(404).json({ message: 'Task not found' })
    }

    // Check if user has permission to update this task
    if (
      req.user.role !== 'admin' &&
      task.createdBy !== req.user.id &&
      task.assigneeId !== req.user.id
    ) {
      return res
        .status(403)
        .json({ message: 'Not authorized to update this task' })
    }

    const originalAssigneeId = task.assigneeId

    // Update task
    await task.update({
      title: title || task.title,
      description: description || task.description,
      status: status || task.status,
      assigneeId: assigneeId !== undefined ? assigneeId : task.assigneeId,
      departmentId: departmentId || task.departmentId,
      dueDate: dueDate || task.dueDate,
      priority: priority || task.priority,
    })

    if (assigneeId && assigneeId !== originalAssigneeId) {
      await sendNotificationToUser(assigneeId, {
        type: 'task_assigned',
        title: 'Task Assigned to You',
        message: `You have been assigned the task: ${task.title}`,
        data: { taskId: task.id },
      })
    }

    // Notify original assignee if task was reassigned
    if (originalAssigneeId && assigneeId !== originalAssigneeId) {
      await sendNotificationToUser(originalAssigneeId, {
        type: 'task_reassigned',
        title: 'Task Reassigned',
        message: `Task "${task.title}" has been reassigned to someone else`,
        data: { taskId: task.id },
      })
    }

    // Notify assignee of status change if not made by them
    if (status && task.assigneeId && task.assigneeId !== req.user.id) {
      await sendNotificationToUser(task.assigneeId, {
        type: 'task_updated',
        title: 'Task Status Updated',
        message: `Task "${task.title}" status changed to ${status}`,
        data: { taskId: task.id, status: status },
      })
    }

    // Notify creator of completion if not made by them
    if (status === 'completed' && task.createdBy !== req.user.id) {
      await sendNotificationToUser(task.createdBy, {
        type: 'task_completed',
        title: 'Task Completed',
        message: `Task "${task.title}" was marked as completed`,
        data: { taskId: task.id },
      })
    }
    
    res.status(200).json(task)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id)

    if (!task) {
      return res.status(404).json({ message: 'Task not found' })
    }

    // Check if user has permission to delete this task
    if (req.user.role !== 'admin' && task.createdBy !== req.user.id) {
      return res
        .status(403)
        .json({ message: 'Not authorized to delete this task' })
    }

    await task.destroy()

    res.status(200).json({ message: 'Task deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const assignTask = async (req, res) => {
  try {
    const { assigneeId } = req.body
    const task = await Task.findByPk(req.params.id)

    if (!task) {
      return res.status(404).json({ message: 'Task not found' })
    }

    if (req.user.role !== 'admin' && task.createdBy !== req.user.id) {
      return res
        .status(403)
        .json({ message: 'Not authorized to assign this task' })
    }

    task.assigneeId = assigneeId
    await task.save()

    res.status(200).json({ message: 'Task assigned successfully', task })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const completeTask = async (req, res) => {
  try {
    const task = await Task.findByPk(req.params.id)

    if (!task) {
      return res.status(404).json({ message: 'Task not found' })
    }

    // Only the assignee or admin can mark as complete
    if (req.user.role !== 'admin' && task.assigneeId !== req.user.id) {
      return res
        .status(403)
        .json({ message: 'Not authorized to complete this task' })
    }

    task.status = 'completed'
    await task.save()

    res.status(200).json({ message: 'Task marked as completed', task })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getUserTasks = async (req, res) => {
  try {
    const userId = req.params.userId

    // Only allow viewing own tasks or if admin
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
      return res
        .status(403)
        .json({ message: 'Not authorized to view these tasks' })
    }

    const tasks = await Task.findAll({
      where: { assigneeId: userId },
      include: [
        { model: User, as: 'Assignee', attributes: ['id', 'fullName'] },
        { model: Department, attributes: ['id', 'name'] },
      ],
    })

    res.status(200).json(tasks)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}


export const getDepartmentTasks = async (req, res) => {
  try {
    const departmentId = req.params.departmentId

    if (
      req.user.role !== 'admin' &&
      req.user.departmentId !== parseInt(departmentId)
    ) {
      return res
        .status(403)
        .json({ message: 'Not authorized to view these tasks' })
    }

    const tasks = await Task.findAll({
      where: { departmentId },
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'fullName'] },
        { model: Department, attributes: ['id', 'name'] },
      ],
    })

    res.status(200).json(tasks)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}


export const getCurrentUserTasks = async (req, res) => {
  try {
    console.log('getCurrentUserTasks called for user:', req.user.id)

    const tasks = await Task.findAll({
      where: {
        [Op.or]: [
          { assigneeId: req.user.id },
          { createdBy: req.user.id },
          { departmentId: req.user.departmentId },
        ],
      },
      include: [
        {
          model: User,
          as: 'Assignee',
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'Creator',
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
      order: [['createdAt', 'DESC']],
    })

    const mappedTasks = tasks.map((task) => {
      const taskData = task.toJSON()

      if (taskData.Assignee) {
        taskData.assignee = taskData.Assignee
        delete taskData.Assignee
      }

      if (taskData.Creator) {
        taskData.creator = taskData.Creator
        delete taskData.Creator
      }

      if (taskData.status === 'pending') {
        taskData.status = 'to-do'
      } else if (taskData.status === 'in_progress') {
        taskData.status = 'in-progress'
      }

      return taskData
    })

    console.log(`Retrieved ${tasks.length} tasks for current user`)
    res.status(200).json(mappedTasks)
  } catch (error) {
    console.error('Error in getCurrentUserTasks:', error)
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    })
  }
}
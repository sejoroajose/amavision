import { Op } from 'sequelize'
import Notification from '../models/Notification.js'
import WebSocket from 'ws'

// Store WebSocket connections by userId
const userConnections = new Map()

/**
 * Get notifications for the current user
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id
    const { limit = 50, offset = 0, read } = req.query
    let createdAfter = req.query.createdAfter
      ? new Date(req.query.createdAfter)
      : null

    const whereClause = {
      userId,
    }

    if (read !== undefined) {
      whereClause.read = read === 'true'
    }

    if (createdAfter) {
      whereClause.createdAt = {
        [Op.gt]: createdAfter,
      }
    }

    const notifications = await Notification.findAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']],
    })

    res.status(200).json(notifications)
  } catch (error) {
    console.error('Error getting notifications:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

/**
 * Get unread notification count
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id

    const count = await Notification.count({
      where: {
        userId,
        read: false,
      },
    })

    res.status(200).json({ count })
  } catch (error) {
    console.error('Error getting unread count:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

/**
 * Mark a notification as read
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const markAsRead = async (req, res) => {
  try {
    const notificationId = req.params.notificationId
    const userId = req.user.id

    const notification = await Notification.findOne({
      where: {
        id: notificationId,
        userId,
      },
    })

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' })
    }

    notification.read = true
    await notification.save()

    res.status(200).json(notification)
  } catch (error) {
    console.error('Error marking notification as read:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

/**
 * Mark all notifications as read
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id

    await Notification.update(
      { read: true },
      {
        where: {
          userId,
          read: false,
        },
      }
    )

    res.status(200).json({ message: 'All notifications marked as read' })
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

/**
 * Delete a notification
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const deleteNotification = async (req, res) => {
  try {
    const notificationId = req.params.notificationId
    const userId = req.user.id

    const notification = await Notification.findOne({
      where: {
        id: notificationId,
        userId,
      },
    })

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' })
    }

    await notification.destroy()

    res.status(200).json({ message: 'Notification deleted successfully' })
  } catch (error) {
    console.error('Error deleting notification:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

/**
 * Create a new notification
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const createNotification = async (req, res) => {
  try {
    const { userId, type, title, message, data } = req.body

    if (!userId || !type || !title || !message) {
      return res.status(400).json({ message: 'Missing required fields' })
    }

    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      data: data || {},
      read: false,
    })

    // Send real-time notification if user is connected
    const userConnection = userConnections.get(userId)
    if (userConnection && userConnection.readyState === WebSocket.OPEN) {
      userConnection.send(JSON.stringify(notification))
    }

    res.status(201).json(notification)
  } catch (error) {
    console.error('Error creating notification:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

/**
 * Helper function to send notification to user
 * @param {string} userId - User ID
 * @param {Object} notification - Notification object
 */
export const sendNotificationToUser = async (userId, notificationData) => {
  try {
    const notification = await Notification.create({
      userId,
      ...notificationData,
      read: false,
    })

    // Send real-time notification if user is connected
    const userConnection = userConnections.get(userId)
    if (userConnection && userConnection.readyState === WebSocket.OPEN) {
      userConnection.send(JSON.stringify(notification))
    }

    return notification
  } catch (error) {
    console.error('Error sending notification:', error)
    throw error
  }
}

/**
 * WebSocket connection setup for real-time notifications
 * @param {WebSocket.Server} wss - WebSocket server instance
 * @param {Function} authenticateToken - Token authentication middleware
 */

export const setupWebSocketConnection = (wss, authenticateToken) => {
  wss.on('connection', (ws, req) => {
    console.log('New WebSocket connection attempt')
    
    try {
      const url = new URL(req.url, `http://${req.headers.host}`)
      const token = url.searchParams.get('token')
      
      if (!token) {
        console.log('No token provided for WebSocket connection')
        ws.close(4001, 'Authentication token required')
        return
      }
      
      console.log('Token received, authenticating...')
      
      authenticateToken(token)
        .then((user) => {
          if (!user) {
            console.log('Authentication failed for WebSocket')
            ws.close(4001, 'Unauthorized')
            return
          }

          const userId = user.id
          console.log(`User ${userId} authenticated for WebSocket connection`)
          
          // Store connection and set up keep-alive
          userConnections.set(userId, ws)
          
          // Set up ping/pong for connection keep-alive
          ws.isAlive = true
          ws.on('pong', () => {
            ws.isAlive = true
          })
          
          // Send immediate confirmation message to client
          ws.send(JSON.stringify({
            type: "connection_established",
            userId: userId,
            timestamp: new Date().toISOString()
          }))
          
          ws.on('close', (code, reason) => {
            console.log(`WebSocket closed for user ${userId}: code=${code}, reason=${reason}`)
            userConnections.delete(userId)
          })
          
          ws.on('error', (error) => {
            console.error(`WebSocket error for user ${userId}:`, error)
          })
        })
        .catch((err) => {
          console.error('WebSocket authentication error:', err)
          ws.close(4001, 'Authentication error')
        })
    } catch (error) {
      console.error('Error processing WebSocket connection:', error)
      ws.close(1011, 'Server error')
    }
  })
  
  // Set up interval ping for all connections
  const pingInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        console.log('Terminating inactive WebSocket connection')
        return ws.terminate()
      }
      
      ws.isAlive = false
      ws.ping()
    })
  }, 30000) // 30 seconds ping interval
  
  wss.on('close', () => {
    clearInterval(pingInterval)
  })
}

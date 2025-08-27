import api from './api'

class NotificationService {
  /**
   * Get all notifications for the current user
   * @param {Object} params - Query parameters like limit, offset, read status
   * @returns {Promise<Array>} - Array of notifications
   */
  async getNotifications(params = {}) {
    try {
      const response = await api.get('/notifications', params)
      return response.data || response
    } catch (error) {
      console.error('Error fetching notifications:', error)
      throw error
    }
  }

  /**
   * Get unread notification count
   * @returns {Promise<number>} - Number of unread notifications
   */
  async getUnreadCount() {
    try {
      const response = await api.get('/notifications/unread/count')
      return response.data?.count || 0
    } catch (error) {
      console.error('Error fetching unread count:', error)
      return 0
    }
  }

  /**
   * Mark a notification as read
   * @param {string} notificationId - The ID of the notification
   * @returns {Promise<Object>} - The updated notification
   */
  async markAsRead(notificationId) {
    try {
      const response = await api.put(`/notifications/${notificationId}/read`)
      return response.data || response
    } catch (error) {
      console.error('Error marking notification as read:', error)
      throw error
    }
  }

  /**
   * Mark all notifications as read
   * @returns {Promise<Object>} - Response from the server
   */
  async markAllAsRead() {
    try {
      const response = await api.put('/notifications/read-all')
      return response.data || response
    } catch (error) {
      console.error('Error marking all notifications as read:', error)
      throw error
    }
  }

  /**
   * Delete a notification
   * @param {string} notificationId - The ID of the notification
   * @returns {Promise<Object>} - Response from the server
   */
  async deleteNotification(notificationId) {
    try {
      const response = await api.delete(`/notifications/${notificationId}`)
      return response.data || response
    } catch (error) {
      console.error('Error deleting notification:', error)
      throw error
    }
  }

  /**
   * Set up real-time notification connection using WebSocket
   * @param {Function} onNotification - Callback function when a notification is received
   * @returns {Object} - WebSocket connection object with methods to close connection
   */
  setupRealTimeNotifications(onNotification) {
    const token = localStorage.getItem('token')
    if (!token) {
      console.error('No authentication token found for WebSocket connection')
      return null
    }

    const apiUrl = 'https://african-group-qk4l.onrender.com/api'
    const apiHostname = new URL(apiUrl).hostname

    const wsUrl = `wss://${apiHostname}/ws/notifications?token=${token}`

    console.log('Setting up WebSocket connection to:', wsUrl)

    let reconnectAttempts = 0
    const maxReconnectAttempts = 5
    const reconnectInterval = 3000

    const connect = () => {
      console.log(
        `Connecting to WebSocket (attempt ${reconnectAttempts + 1})...`
      )

      let ws = null

      try {
        ws = new WebSocket(wsUrl)

        // Set a connection timeout
        const connectionTimeout = setTimeout(() => {
          if (ws.readyState !== WebSocket.OPEN) {
            console.error('WebSocket connection timeout')
            ws.close()
          }
        }, 5000) // 5 second timeout

        ws.onopen = () => {
          console.log('WebSocket connection established')
          clearTimeout(connectionTimeout)
          reconnectAttempts = 0 // Reset on successful connection

          // Set up a heartbeat to keep the connection alive
          const heartbeatInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'heartbeat' }))
            } else {
              clearInterval(heartbeatInterval)
            }
          }, 25000) // 25 seconds heartbeat

          // Clear heartbeat on close
          ws.addEventListener('close', () => {
            clearInterval(heartbeatInterval)
          })
        }

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)

            // Handle connection confirmation message
            if (data.type === 'connection_established') {
              console.log('WebSocket connection confirmed by server')
              return
            }

            console.log('New notification received:', data)
            if (onNotification && typeof onNotification === 'function') {
              onNotification(data)
            }
          } catch (error) {
            console.error('Error parsing notification message:', error)
          }
        }

        ws.onerror = (error) => {
          console.error('WebSocket error:', error)
        }

        ws.onclose = (event) => {
          console.log(
            `WebSocket connection closed: code=${event.code}, reason=${event.reason}`
          )
          clearTimeout(connectionTimeout)

          if (reconnectAttempts < maxReconnectAttempts) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000)
            console.log(
              `Reconnecting in ${delay / 1000} seconds (attempt ${
                reconnectAttempts + 1
              }/${maxReconnectAttempts})`
            )

            reconnectAttempts++
            setTimeout(connect, delay)
          } else {
            console.error(
              'Max reconnection attempts reached. Falling back to polling.'
            )
            this.setupPolling(onNotification, 30000).start()
          }
        }
      } catch (err) {
        console.error('Error initializing WebSocket:', err)
        if (reconnectAttempts < maxReconnectAttempts) {
          reconnectAttempts++
          setTimeout(connect, reconnectInterval)
        } else {
          this.setupPolling(onNotification).start()
        }
      }

      return ws
    }

    const ws = connect()

    return {
      close: () => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.close(1000, 'Closing connection normally')
        }
      },
      connection: ws,
    }
  }

  /**
   * Set up polling for notifications as a fallback
   * @param {Function} onNotificationsReceived - Callback for new notifications
   * @param {number} interval - Polling interval in milliseconds
   * @returns {Object} - Polling controller with methods to start/stop polling
   */
  setupPolling(onNotificationsReceived, interval = 30000) {
    let lastFetchTime = new Date()
    let timerId = null

    const fetchNewNotifications = async () => {
      try {
        const params = {
          createdAfter: lastFetchTime.toISOString(),
          read: false,
        }

        const newNotifications = await this.getNotifications(params)

        if (newNotifications && newNotifications.length > 0) {
          lastFetchTime = new Date()
          onNotificationsReceived(newNotifications)
        }
      } catch (error) {
        console.error('Error polling for notifications:', error)
      }
    }

    return {
      start: () => {
        if (!timerId) {
          timerId = setInterval(fetchNewNotifications, interval)
          console.log('Notification polling started')
        }
      },
      stop: () => {
        if (timerId) {
          clearInterval(timerId)
          timerId = null
          console.log('Notification polling stopped')
        }
      },
      isActive: () => timerId !== null,
    }
  }

  /**
   * Helper function to aggregate notifications from different sources
   * This can be used when the backend doesn't have a dedicated notification system
   * @returns {Promise<Array>} - Array of aggregated notifications
   */
  async aggregateClientSideNotifications() {
    try {
      const userId = localStorage.getItem('userId')
      if (!userId) {
        throw new Error('User ID not found')
      }

      // Get data from different services
      const [tasks, events, messages] = await Promise.all([
        import('./taskService').then((module) =>
          module.default.getCurrentUserTasks({
            status: ['pending', 'in_progress', 'review'],
          })
        ),
        import('./calendarService').then((module) =>
          module.default.getUpcomingEvents(3)
        ),
        import('./communicationService').then((module) =>
          module.default.getConversations()
        ),
      ])

      // Transform tasks into notifications
      const taskNotifications = (tasks?.data || []).slice(0, 5).map((task) => ({
        id: `task-${task.id}`,
        type: 'task',
        title: 'Task Update',
        message: `Task "${task.title}" is ${task.status}`,
        data: task,
        createdAt: task.updatedAt || task.createdAt,
        read: false,
      }))

      // Transform calendar events into notifications
      const eventNotifications = (events?.data || [])
        .slice(0, 3)
        .map((event) => {
          const eventDate = new Date(event.start)
          const isToday = new Date().toDateString() === eventDate.toDateString()
          const isTomorrow =
            new Date(Date.now() + 86400000).toDateString() ===
            eventDate.toDateString()

          let timeContext = 'upcoming'
          if (isToday) timeContext = 'today'
          if (isTomorrow) timeContext = 'tomorrow'

          return {
            id: `event-${event.id}`,
            type: 'event',
            title: 'Calendar Event',
            message: `${
              event.title
            } scheduled ${timeContext} at ${eventDate.toLocaleTimeString()}`,
            data: event,
            createdAt: event.createdAt,
            read: false,
          }
        })

      // Transform unread messages into notifications
      const messageNotifications = (messages || [])
        .filter((conv) => {
          const lastMessage = conv.lastMessage
          return (
            lastMessage &&
            lastMessage.senderId !== userId &&
            !lastMessage.readAt
          )
        })
        .slice(0, 5)
        .map((conv) => ({
          id: `message-${conv.id}-${conv.lastMessage?.id}`,
          type: 'message',
          title: 'New Message',
          message: `${
            conv.lastMessage?.sender?.fullName || 'Someone'
          }: ${conv.lastMessage?.content?.substring(0, 30)}${
            conv.lastMessage?.content?.length > 30 ? '...' : ''
          }`,
          data: {
            conversationId: conv.id,
            messageId: conv.lastMessage?.id,
          },
          createdAt: conv.lastMessage?.createdAt,
          read: false,
        }))

      // Combine and sort by date (newest first)
      const combinedNotifications = [
        ...taskNotifications,
        ...eventNotifications,
        ...messageNotifications,
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

      return combinedNotifications
    } catch (error) {
      console.error('Error aggregating client-side notifications:', error)
      return []
    }
  }
}

export default new NotificationService()

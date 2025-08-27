import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import NotificationService from '../../src/services/notificationService'
import { useTheme } from '../../src/context/ThemeContext'
import { BsTrash } from 'react-icons/bs'
import { Bell, CheckCheck, Loader2 } from 'lucide-react'
import Card from '../components/common/Card'

const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { theme } = useTheme()
  const navigate = useNavigate()

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        setLoading(true)
        const response = await NotificationService.getNotifications()
        setNotifications(response)
        setLoading(false)
      } catch (err) {
        console.error('Error fetching notifications:', err)
        setError('Failed to load notifications')
        setLoading(false)
      }
    }

    fetchNotifications()
  }, [])

  const handleMarkAllAsRead = async () => {
    try {
      await NotificationService.markAllAsRead()
      setNotifications((prev) =>
        prev.map((notification) => ({ ...notification, read: true }))
      )
    } catch (error) {
      console.error('Failed to mark all as read:', error)
    }
  }

  const handleMarkAsRead = async (id) => {
    try {
      await NotificationService.markAsRead(id)
      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === id
            ? { ...notification, read: true }
            : notification
        )
      )
    } catch (error) {
      console.error(`Failed to mark notification ${id} as read:`, error)
    }
  }

  const handleDelete = async (id) => {
    try {
      await NotificationService.deleteNotification(id)
      setNotifications((prev) =>
        prev.filter((notification) => notification.id !== id)
      )
    } catch (error) {
      console.error(`Failed to delete notification ${id}:`, error)
    }
  }

  const navigateToSource = (notification) => {
    // Mark as read when navigating
    if (!notification.read) {
      handleMarkAsRead(notification.id)
    }

    const { type, data } = notification

    switch (type) {
      case 'task':
        navigate(`/tasks/${data.taskId}`)
        break
      case 'event':
        navigate(`/calendar/events/${data.eventId}`)
        break
      case 'message':
        navigate(`/messages/${data.conversationId}?messageId=${data.messageId}`)
        break
      default:
        // Don't navigate for other types
        break
    }
  }

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    // Same day format
    if (date.toDateString() === today.toDateString()) {
      return `Today at ${date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`
    }

    // Yesterday format
    if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday at ${date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`
    }

    // Other days
    return date.toLocaleDateString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Get icon based on notification type
  const getNotificationIcon = (type) => {
    switch (type) {
      case 'task':
        return '📋'
      case 'event':
        return '📅'
      case 'message':
        return '💬'
      default:
        return '🔔'
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  // Header action component for "Mark all as read" button
  const HeaderAction = unreadCount > 0 && (
    <button
      onClick={handleMarkAllAsRead}
      className="flex items-center text-sm text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-gray-800 rounded-md px-2 py-1 transition-colors"
    >
      <CheckCheck className="mr-1 h-4 w-4" />
      <span className="hidden sm:inline">Mark all as read</span>
    </button>
  )

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6">
      <Card
        title={
          <div className="flex items-center space-x-2">
            <Bell className="h-5 w-5 text-green-400" />
            <span className="text-xl sm:text-2xl font-bold text-brand-deep">
              Notifications
            </span>
            {unreadCount > 0 && (
              <span className="bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs font-medium px-2.5 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </div>
        }
        headerAction={HeaderAction}
        shadow="lg"
        className="max-w-4xl mx-auto p-4 hover:shadow-xl transition-all theme-transition"
        border={true}
        padding="none"
      >
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-10 w-10 animate-spin text-green-600 dark:text-green-400" />
          </div>
        ) : error ? (
          <div className="m-4 sm:m-6 bg-red-50 dark:bg-red-900/20 p-4 rounded-md text-red-600 dark:text-red-300">
            {error}
          </div>
        ) : notifications.length === 0 ? (
          <div className="m-4 sm:m-6 bg-bg-secondary dark:bg-bg-tertiary p-8 rounded-lg border themed-border text-center">
            <div className="flex flex-col items-center justify-center space-y-3">
              <Bell size={32} className="text-text-muted opacity-50" />
              <p className="text-text-muted">No notifications to display</p>
            </div>
          </div>
        ) : (
          <div className="p-2 sm:p-4">
            <div className="overflow-hidden rounded-lg border themed-border shadow-sm">
              <div className="bg-bg-primary divide-y themed-border">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={`transition-colors theme-transition ${
                      !notification.read
                        ? 'bg-green-50 dark:bg-green-900/20'
                        : ''
                    } hover:bg-table-row-hover`}
                  >
                    <div className="flex p-3 sm:p-4">
                      <div className="mr-3 text-xl flex-shrink-0 hidden sm:block">
                        {getNotificationIcon(notification.type)}
                      </div>

                      <div
                        className="flex-1 cursor-pointer"
                        onClick={() => navigateToSource(notification)}
                      >
                        <div className="flex flex-wrap justify-between items-start gap-1">
                          <p className="font-medium text-text-secondary text-sm sm:text-base">
                            {notification.title}
                          </p>
                          <span className="text-xs text-text-secondary whitespace-nowrap">
                            {formatDate(notification.createdAt)}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-left text-text-secondary mt-1">
                          {notification.message}
                        </p>
                      </div>

                      <div className="ml-2 sm:ml-4 flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
                        {!notification.read && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleMarkAsRead(notification.id)
                            }}
                            className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300 p-1 rounded-full hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                            aria-label="Mark as read"
                          >
                            <CheckCheck className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDelete(notification.id)
                          }}
                          className="text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          aria-label="Delete notification"
                        >
                          <BsTrash className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

export default NotificationsPage

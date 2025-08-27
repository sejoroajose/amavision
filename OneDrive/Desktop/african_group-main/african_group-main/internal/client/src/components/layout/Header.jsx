import { useEffect, useState, useRef } from 'react'
import { BiBell, BiLogOut, BiUserCircle } from 'react-icons/bi'
import { motion, AnimatePresence } from 'framer-motion'
import ThemeToggle from './ThemeToggle'
import useAuth from '../../hooks/useAuth'
import { useTheme } from '../../context/ThemeContext'
import { FaBars } from 'react-icons/fa'
import UserService from '../../services/userService'
import NotificationService from '../../services/notificationService'
import { Link, useNavigate } from 'react-router-dom'

const Header = ({ toggleSidebar }) => {
  const { user: authUser, logout } = useAuth()
  const { theme } = useTheme()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [detailedUser, setDetailedUser] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false)
  const [imageError, setImageError] = useState(false)
  const profileRef = useRef(null)

  // Add notification state
  const [unreadCount, setUnreadCount] = useState(0)
  const [isNotificationDropdownOpen, setIsNotificationDropdownOpen] =
    useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationLoading, setNotificationLoading] = useState(false)
  const notificationRef = useRef(null)
  const wsConnectionRef = useRef(null)
  const pollingRef = useRef(null)

  useEffect(() => {
    let mounted = true
    if (authUser?.id) {
      setIsLoading(true)
      setError(null)
      UserService.getUserById(authUser.id)
        .then((response) => {
          if (mounted) {
            setDetailedUser(response.data || response)
          }
        })
        .catch((err) => {
          if (mounted) {
            console.error('Failed to fetch user details:', err)
            setError('Failed to load profile')
            setDetailedUser(null)
          }
        })
        .finally(() => {
          if (mounted) {
            setIsLoading(false)
          }
        })
    } else {
      if (mounted) {
        setDetailedUser(null)
        setIsLoading(false)
        setError(null)
      }
    }
    return () => {
      mounted = false
    }
  }, [authUser?.id])

  // Add notification fetch effect
  useEffect(() => {
    let mounted = true

    const fetchNotifications = async () => {
      if (!authUser?.id) return

      setNotificationLoading(true)
      try {
        const count = await NotificationService.getUnreadCount()
        if (mounted) setUnreadCount(count)

        const recentNotifications = await NotificationService.getNotifications({
          limit: 10,
          offset: 0,
        })
        if (mounted) setNotifications(recentNotifications)
      } catch (err) {
        console.error('Failed to fetch notifications:', err)
      } finally {
        if (mounted) setNotificationLoading(false)
      }
    }

    fetchNotifications()

    if (authUser?.id) {
      const handleNewNotification = (notification) => {
        setUnreadCount((prev) => prev + 1)
        setNotifications((prev) => [notification, ...prev])
      }

      wsConnectionRef.current = NotificationService.setupRealTimeNotifications(
        handleNewNotification
      )
    }

    return () => {
      mounted = false
      // Close WebSocket connection when component unmounts
      if (wsConnectionRef.current) {
        wsConnectionRef.current.close()
      }
    }
  }, [authUser?.id])

  // Click outside for notification dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setIsNotificationDropdownOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileDropdownOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    // Function to handle new notifications
    const handleNotification = (notification) => {
      // Your notification handling code
      console.log('New notification received in Header:', notification)
      // Update UI or state as needed
    }

    // Set up WebSocket connection
    const setupConnection = () => {
      // Clean up any existing connections first
      if (wsConnectionRef.current) {
        wsConnectionRef.current.close()
        wsConnectionRef.current = null
      }

      if (pollingRef.current) {
        pollingRef.current.stop()
        pollingRef.current = null
      }

      try {
        // Attempt WebSocket connection
        wsConnectionRef.current =
          NotificationService.setupRealTimeNotifications(handleNotification)

        // If WebSocket setup failed and returned null, fall back to polling
        if (!wsConnectionRef.current) {
          console.log('WebSocket setup failed, using polling fallback')
          pollingRef.current =
            NotificationService.setupPolling(handleNotification)
          pollingRef.current.start()
        }
      } catch (error) {
        console.error('Error setting up notification system:', error)
        // Fallback to polling on error
        pollingRef.current =
          NotificationService.setupPolling(handleNotification)
        pollingRef.current.start()
      }
    }
    setupConnection()

    // Cleanup function
    return () => {
      console.log(
        'Header component unmounting, cleaning up notification connections'
      )
      if (wsConnectionRef.current) {
        wsConnectionRef.current.close()
        wsConnectionRef.current = null
      }

      if (pollingRef.current) {
        pollingRef.current.stop()
        pollingRef.current = null
      }
    }
  }, [])

  const handleSignOut = () => {
    setIsProfileDropdownOpen(false)
    logout()
    navigate('/login')
  }

  // Handle notification click
  const handleNotificationClick = async (notification) => {
    if (!notification.read) {
      try {
        await NotificationService.markAsRead(notification.id)
        // Update local state
        setUnreadCount((prev) => Math.max(0, prev - 1))
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, read: true } : n))
        )
      } catch (err) {
        console.error('Failed to mark notification as read:', err)
      }
    }

    // Handle navigation based on notification type
    if (notification.type === 'task') {
      navigate(`/tasks/${notification.data?.id || ''}`)
    } else if (notification.type === 'event') {
      navigate(`/calendar/event/${notification.data?.id || ''}`)
    } else if (notification.type === 'message') {
      navigate(`/messages/${notification.data?.conversationId || ''}`)
    }

    setIsNotificationDropdownOpen(false)
  }

  // Mark all as read
  const handleMarkAllAsRead = async () => {
    try {
      await NotificationService.markAllAsRead()
      setUnreadCount(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err)
    }
  }

  const displayName =
    detailedUser?.fullName || detailedUser?.name || authUser?.name || 'User'
  const displayRole = detailedUser?.role || authUser?.role || 'Role'
  const displayImage = detailedUser?.avatar || null
  const displayInitial = displayName?.charAt(0)?.toUpperCase() || 'U'

  // Format date for notifications
  const formatNotificationTime = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60))

    if (diffInHours < 1) {
      return 'Just now'
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  return (
    <div className="relative" ref={notificationRef}>
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        className={`sticky top-0 z-30 px-4 header sm:px-6 py-3 flex items-center justify-between 
        ${scrolled ? 'shadow-md dark:shadow-gray-900' : ''}
        ${theme === 'dark' ? 'bg-gray-800/95' : 'bg-white'} 
        backdrop-blur-sm transition-colors duration-200`}
      >
        <div className="flex items-center gap-4">
          <button
            className="lg:hidden p-2 rounded-full text-gray-700 dark:text-gray-200 
            bg-gray-100 dark:bg-gray-700 
            focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-gray-800"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
          >
            <FaBars className="h-5 w-5" />
          </button>
          <h1
            className={`hidden sm:block text-xl font-bold tracking-tight
            ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}
          >
            Enterprise Resource Planing
          </h1>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <ThemeToggle />

          {/* Notification Bell Button */}
          <div className="relative">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsNotificationDropdownOpen((prev) => !prev)}
              className="relative p-2 rounded-full text-gray-700 dark:text-gray-200
              hover:bg-gray-100 dark:hover:bg-gray-700 
              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 dark:focus:ring-offset-gray-800"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <BiBell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-5 w-5 bg-red-500 justify-center items-center">
                    {unreadCount > 9 ? (
                      <span className="text-xs text-white font-bold">9+</span>
                    ) : (
                      <span className="text-xs text-white font-bold">
                        {unreadCount}
                      </span>
                    )}
                  </span>
                </span>
              )}
            </motion.button>

            {/* Notification Dropdown */}
            <AnimatePresence>
              {isNotificationDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className={`absolute right-0 mt-2 origin-top-right 
                  ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} 
                  rounded-lg shadow-lg ring-1 ring-black/5 dark:ring-white/10 focus:outline-none py-1 z-50 
                  w-64 sm:w-80 max-h-96 overflow-y-auto
                  transition-colors duration-200`}
                  role="menu"
                >
                  <div
                    className={`flex justify-between items-center px-4 py-2 border-b ${
                      theme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                    }`}
                  >
                    <h3
                      className={`text-sm font-medium ${
                        theme === 'dark' ? 'text-white' : 'text-gray-900'
                      }`}
                    >
                      Notifications
                    </h3>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-xs text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  {notificationLoading ? (
                    <div className="p-4 flex justify-center">
                      <div
                        className={`animate-spin rounded-full h-6 w-6 border-b-2 ${
                          theme === 'dark'
                            ? 'border-green-400'
                            : 'border-green-600'
                        }`}
                      ></div>
                    </div>
                  ) : notifications.length === 0 ? (
                    <div
                      className={`p-4 text-center ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}
                    >
                      No notifications yet
                    </div>
                  ) : (
                    <>
                      {notifications.map((notification) => (
                        <button
                          key={notification.id}
                          className={`w-full text-left px-4 py-3 
                          ${
                            !notification.read
                              ? theme === 'dark'
                                ? 'bg-green-900/20'
                                : 'bg-green-50'
                              : ''
                          }
                          ${
                            theme === 'dark'
                              ? 'hover:bg-gray-700 border-gray-700'
                              : 'hover:bg-gray-50 border-gray-200'
                          } 
                          border-b last:border-b-0`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="flex justify-between items-start">
                            <p
                              className={`text-sm font-medium ${
                                theme === 'dark'
                                  ? 'text-white'
                                  : 'text-gray-900'
                              }`}
                            >
                              {notification.title}
                            </p>
                            <span
                              className={`text-xs ${
                                theme === 'dark'
                                  ? 'text-gray-400'
                                  : 'text-gray-500'
                              }`}
                            >
                              {formatNotificationTime(notification.createdAt)}
                            </span>
                          </div>
                          <p
                            className={`text-xs ${
                              theme === 'dark'
                                ? 'text-gray-300'
                                : 'text-gray-600'
                            } mt-1`}
                          >
                            {notification.message}
                          </p>
                        </button>
                      ))}
                      <div className="p-2 text-center">
                        <Link
                          to="/notifications"
                          onClick={() => setIsNotificationDropdownOpen(false)}
                          className="inline-block text-xs text-green-600 dark:text-green-400 hover:underline"
                        >
                          View all notifications
                        </Link>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative" ref={profileRef}>
            <motion.button
              id="user-menu-button"
              whileHover={{ scale: 1.02 }}
              onClick={() => setIsProfileDropdownOpen((prev) => !prev)}
              className="flex items-center gap-2.5 focus:outline-none focus:ring-2 focus:ring-offset-2 
              focus:ring-green-500 dark:focus:ring-offset-gray-800 rounded-full p-0.5"
              aria-label="Toggle user menu"
              aria-expanded={isProfileDropdownOpen}
              aria-haspopup="true"
            >
              <div
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-green-500 to-green-600 
              flex items-center justify-center overflow-hidden shadow-md"
              >
                {isLoading ? (
                  <div className="animate-pulse w-full h-full bg-gray-300 dark:bg-gray-600"></div>
                ) : displayImage && !imageError ? (
                  <img
                    src={displayImage}
                    alt="User profile"
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span className="text-white font-medium text-sm">
                    {displayInitial}
                  </span>
                )}
              </div>

              <div className="hidden md:flex flex-col items-start">
                <p className="text-sm font-medium text-gray-900 dark:text-white leading-tight">
                  {isLoading
                    ? 'Loading...'
                    : error
                    ? 'Unable to load profile'
                    : displayName}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
                  {isLoading ? '' : error ? '' : displayRole}
                </p>
              </div>
            </motion.button>

            <AnimatePresence>
              {isProfileDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className={`absolute right-0 mt-2 w-48 origin-top-right 
                  ${theme === 'dark' ? 'bg-gray-800' : 'bg-white'} 
                  rounded-lg shadow-lg ring-1 ring-black/5 dark:ring-white/10 focus:outline-none py-1 z-50
                  transition-colors duration-200`}
                  role="menu"
                  aria-orientation="vertical"
                  aria-labelledby="user-menu-button"
                >
                  <Link
                    to="/profile"
                    onClick={() => setIsProfileDropdownOpen(false)}
                    className={`flex items-center px-4 py-2.5 text-sm 
                    ${
                      theme === 'dark'
                        ? 'text-gray-200 hover:bg-gray-700'
                        : 'text-gray-700 hover:bg-gray-50'
                    } 
                    w-full text-left transition-colors duration-200`}
                    role="menuitem"
                  >
                    <BiUserCircle
                      className={`mr-3 h-5 w-5 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}
                      aria-hidden="true"
                    />
                    Profile
                  </Link>

                  <button
                    onClick={handleSignOut}
                    className={`flex items-center w-full text-left px-4 py-2.5 text-sm 
                    ${
                      theme === 'dark'
                        ? 'text-gray-200 hover:bg-gray-700'
                        : 'text-gray-700 hover:bg-gray-50'
                    }
                    transition-colors duration-200`}
                    role="menuitem"
                  >
                    <BiLogOut
                      className={`mr-3 h-5 w-5 ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                      }`}
                      aria-hidden="true"
                    />
                    Sign out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.header>
    </div>
  )
}

export default Header

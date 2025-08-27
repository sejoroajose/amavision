import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import DashboardStats from '../components/dashboard/DashboardStats'
import ActivityFeed from '../components/dashboard/ActivityFeed'
import QuickActions from '../components/dashboard/QuickActions'
import Notification from '../components/common/Notification'
import useAuth from '../hooks/useAuth'
import { Calendar1 } from 'lucide-react'

import CalendarService from '../services/calendarService'
import TaskService from '../services/taskService'

const Dashboard = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notification, setNotification] = useState(null)
  const [upcomingEvents, setUpcomingEvents] = useState([])
  const [taskUpdates, setTaskUpdates] = useState(0)

  const fetchInProgress = useRef(false)
  const lastFetchTime = useRef(0)
  const intervalRef = useRef(null)
  const retryCount = useRef(0)
  const MAX_RETRIES = 3
  const FETCH_COOLDOWN = 5000 
  const REFRESH_INTERVAL = 30000 

  const currentHour = new Date().getHours()
  let greeting = 'Good evening'
  if (currentHour < 12) {
    greeting = 'Good morning'
  } else if (currentHour < 18) {
    greeting = 'Good afternoon'
  }

  useEffect(() => {
    console.log('=== DASHBOARD AUTH DEBUG ===')
    console.log('Auth loading:', authLoading)
    console.log('Is authenticated:', isAuthenticated)
    console.log('User:', user)
    console.log('User ID:', user?.id)

    const token = localStorage.getItem('token')
    const authData = localStorage.getItem('attendance-auth')
    const userCreds = localStorage.getItem('user-credentials')

    console.log('Token exists:', !!token)
    console.log('Auth data exists:', !!authData)
    console.log('User credentials exist:', !!userCreds)

    if (authData) {
      try {
        const parsed = JSON.parse(authData)
        console.log('Parsed auth data:', parsed)
      } catch (e) {
        console.error('Failed to parse auth data:', e)
      }
    }
  }, [authLoading, isAuthenticated, user])

  const validateAuthState = () => {
    if (authLoading) {
      console.log('Auth still loading, skipping data fetch')
      return false
    }

    if (!isAuthenticated || !user?.id) {
      console.log('User not authenticated or no user ID, skipping data fetch')
      setError('Please log in to view dashboard data')
      return false
    }

    return true
  }

  const fetchData = useCallback(async () => {
    if (fetchInProgress.current) {
      console.log('Fetch already in progress, skipping...')
      return
    }

    const now = Date.now()
    if (now - lastFetchTime.current < FETCH_COOLDOWN) {
      console.log('Fetch cooldown active, skipping...')
      return
    }

    if (!validateAuthState()) {
      return
    }

    fetchInProgress.current = true
    lastFetchTime.current = now

    try {
      console.log('Starting dashboard data fetch...')

      const fetchWithTimeout = (promise, timeout = 10000) => {
        return Promise.race([
          promise,
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), timeout)
          ),
        ])
      }

      const [eventsResult, tasksResult] = await Promise.allSettled([
        fetchWithTimeout(CalendarService.getUpcomingEvents(3)),
        fetchWithTimeout(
          TaskService.getCurrentUserTasks({ updatedSince: user?.lastLogin })
        ),
      ])

      if (eventsResult.status === 'fulfilled') {
        const events = Array.isArray(eventsResult.value)
          ? eventsResult.value
          : eventsResult.value?.data || []
        setUpcomingEvents(events)
        console.log('Events loaded successfully:', events.length)
      } else {
        console.error('Events fetch failed:', eventsResult.reason)
      }

      if (tasksResult.status === 'fulfilled') {
        const tasks = Array.isArray(tasksResult.value)
          ? tasksResult.value
          : tasksResult.value?.data || []
        setTaskUpdates(tasks.length)
        console.log('Tasks loaded successfully:', tasks.length)

        retryCount.current = 0
      } else {
        console.error('Tasks fetch failed:', tasksResult.reason)

        retryCount.current++

        if (retryCount.current >= MAX_RETRIES) {
          console.error('Max retries exceeded, stopping automatic refresh')
          if (intervalRef.current) {
            clearInterval(intervalRef.current)
          }
          setError(
            'Failed to load task data after multiple attempts. Please refresh the page.'
          )
        }
      }
    } catch (err) {
      console.error('Dashboard refresh error:', err)
      retryCount.current++

      if (retryCount.current >= MAX_RETRIES) {
        setError('Failed to load dashboard data. Please refresh the page.')
        if (intervalRef.current) {
          clearInterval(intervalRef.current)
        }
      }
    } finally {
      fetchInProgress.current = false
    }
  }, [user?.lastLogin, user?.id, isAuthenticated, authLoading])

  const loadDashboard = useCallback(async () => {
    if (!validateAuthState()) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    retryCount.current = 0

    try {
      console.log('Loading dashboard for user:', user?.id)

      const fetchWithTimeout = (promise, timeout = 15000) => {
        return Promise.race([
          promise,
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Request timeout')), timeout)
          ),
        ])
      }

      const [eventsResult, tasksResult] = await Promise.allSettled([
        fetchWithTimeout(CalendarService.getUpcomingEvents(3)),
        fetchWithTimeout(
          TaskService.getCurrentUserTasks({ updatedSince: user?.lastLogin })
        ),
      ])

      if (eventsResult.status === 'fulfilled') {
        const events = Array.isArray(eventsResult.value)
          ? eventsResult.value
          : eventsResult.value?.data || []
        setUpcomingEvents(events)
      } else {
        console.error('Events load failed:', eventsResult.reason)
        setUpcomingEvents([]) 
      }

      if (tasksResult.status === 'fulfilled') {
        const tasks = Array.isArray(tasksResult.value)
          ? tasksResult.value
          : tasksResult.value?.data || []
        setTaskUpdates(tasks.length)

        if (tasks.length > 0) {
          setNotification({
            type: 'success',
            message: `Welcome back! You have ${tasks.length} task update${
              tasks.length !== 1 ? 's' : ''
            } since your last login.`,
            duration: 5000,
          })
        }
      } else {
        console.error('Tasks load failed:', tasksResult.reason)
        setTaskUpdates(0) 

        if (
          tasksResult.reason?.message?.includes('User ID not found') ||
          tasksResult.reason?.status === 401
        ) {
          setError(
            'Authentication issue detected. Please log out and log back in.'
          )
        } else {
          setError(
            'Some dashboard data failed to load, but you can still use the application.'
          )
        }
      }
    } catch (err) {
      console.error('Dashboard data loading error:', err)
      if (
        err.response?.status === 401 ||
        err.message?.includes('User ID not found')
      ) {
        setError('Your session has expired. Please log in again.')
        setTimeout(() => navigate('/login'), 3000)
      } else {
        setError('Failed to load dashboard data. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }, [user?.lastLogin, user?.id, navigate, isAuthenticated, authLoading])

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }

    if (!authLoading) {
      if (isAuthenticated && user?.id) {
        loadDashboard()

        intervalRef.current = setInterval(() => {
          if (isAuthenticated && user?.id && retryCount.current < MAX_RETRIES) {
            fetchData()
          }
        }, REFRESH_INTERVAL)
      } else {
        setLoading(false)
        setError('Please log in to access the dashboard')
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [loadDashboard, fetchData, authLoading, isAuthenticated, user?.id])

  const handleCloseNotification = () => setNotification(null)

  const handleRetry = () => {
    setError(null)
    retryCount.current = 0
    loadDashboard()
  }

  const formatEventDate = (dateString) => {
    const date = new Date(dateString)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const timeOptions = { hour: 'numeric', minute: 'numeric' }
    const timeStr = date.toLocaleTimeString(undefined, timeOptions)

    if (date.toDateString() === today.toDateString()) {
      return `Today, ${timeStr}`
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${timeStr}`
    } else {
      const dateOptions = { month: 'short', day: 'numeric' }
      return `${date.toLocaleDateString(undefined, dateOptions)}, ${timeStr}`
    }
  }

  const SkeletonLoader = () => (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)]"></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="h-32 bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)]"
          ></div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-96 bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)]"></div>
        <div className="h-96 bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)]"></div>
      </div>
    </div>
  )

  if (authLoading || loading) return <SkeletonLoader />

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto py-6">
        <div className="status-error p-6 rounded-[var(--radius-lg)] text-center">
          <p>Please log in to access the dashboard.</p>
          <button
            onClick={() => navigate('/login')}
            className="btn-primary px-6 py-2 rounded-[var(--radius-md)] mt-4"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <section
      className="container mx-auto space-y-8 py-6 theme-transition"
      aria-label="Dashboard"
    >
      {notification && (
        <Notification
          type={notification.type}
          message={notification.message}
          onClose={handleCloseNotification}
          duration={notification.duration}
          className="status-success rounded-[var(--radius-lg)]"
          role="alert"
          aria-live="polite"
        />
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="status-error p-6 rounded-[var(--radius-lg)] flex justify-between items-center"
          role="alert"
        >
          <p>{error}</p>
          <button
            onClick={handleRetry}
            className="btn-primary px-4 py-2 rounded-[var(--radius-md)]"
            aria-label="Retry loading dashboard"
          >
            Retry
          </button>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-6"
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-[var(--font-display)] font-bold text-brand-deep dark:text-[var(--color-primary-400)]">
            {greeting}, {user?.fullName || 'User'}
          </h1>
          <p className="mt-2 text-[var(--text-muted)] text-lg">
            Here's what's happening in your workspace today
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2, ease: 'easeInOut' }}
      >
        <DashboardStats />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3, ease: 'easeInOut' }}
      >
        <QuickActions />
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <motion.section
          className="lg:col-span-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4, ease: 'easeInOut' }}
          aria-label="Activity feed"
        >
          <ActivityFeed />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5, ease: 'easeInOut' }}
          className="card p-6 rounded-[var(--radius-xl)] shadow-[var(--shadow-md)]"
          aria-label="Upcoming events"
        >
          <h2 className="text-xl font-[var(--font-display)] font-semibold text-[var(--text-primary)] mb-6">
            Upcoming Events
          </h2>
          <div className="space-y-4">
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map((event) => (
                <motion.div
                  key={event.id}
                  className="flex items-start gap-3 border-l-4 border-[var(--color-info-500)] pl-4 py-3 hover:bg-[var(--bg-secondary)] rounded-[var(--radius-md)] transition-colors"
                  whileHover={{ scale: 1.02 }}
                  role="listitem"
                >
                  <Calendar1 className="h-5 w-5 text-[var(--color-info-500)] mt-1" />
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {event.title}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {formatEventDate(event.startDate || event.start)}
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="text-sm text-[var(--text-muted)] py-2">
                No upcoming events
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full text-center text-[var(--color-primary-500)] text-sm font-medium hover:text-[var(--color-primary-700)] transition-colors mt-4"
              aria-label="View calendar"
              onClick={() => navigate('/calendar')}
            >
              View Calendar
            </motion.button>
          </div>
        </motion.section>
      </div>
    </section>
  )
}

export default Dashboard

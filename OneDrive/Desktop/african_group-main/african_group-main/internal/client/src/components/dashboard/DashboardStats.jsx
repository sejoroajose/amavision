import React, { useState, useEffect } from 'react'
import Card from '../common/Card'
import Loading from '../common/Loading'

import { Users, ClipboardCheck, Calendar } from 'lucide-react'
import { OfficeBuilding, ChatAlt2 } from 'heroicons-react'


import api from '../../services/api'
import UserService from '../../services/userService'
import TaskService from '../../services/taskService'
import CalendarService from '../../services/calendarService'
import CommunicationService from '../../services/communicationService'
import departmentService from '../../services/departmentService'

// Error boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Dashboard stats error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 status-error rounded-lg">
          <h3 className="text-sm font-medium">Something went wrong</h3>
          <p className="mt-1 text-xs">
            Failed to load dashboard statistics. Please try refreshing the page.
          </p>
        </div>
      )
    }

    return this.props.children
  }
}

// Stat Card component
const StatCard = ({ title, value, subtitle, icon, delay = 0 }) => {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true)
    }, delay * 100)

    return () => clearTimeout(timer)
  }, [delay])

  return (
    <div
      className={`transform transition-all duration-500 ease-out ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <Card shadow="md" border={false} padding="normal" className="h-full">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg text-brand-deep dark:text-brand-deep font-semibold">
              {title}
            </h3>
            <p className="text-2xl text-primary dark:text-primary-dark font-bold">{value}</p>
            <p className="text-sm text-muted">{subtitle}</p>
          </div>
          <div className="p-3 rounded-full bg-gradient-to-br from-green-500 to-green-600 shadow-md">
            {icon}
          </div>
        </div>
      </Card>
    </div>
  )
}

// Updated hook for fetching real data from the server
const useStats = () => {
  const [state, setState] = useState({
    stats: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setState((prev) => ({ ...prev, loading: true }))

       let userData = []
       let taskData = []
       let eventData = []
       let messageData = []
       let departmentData = []

       try {
         userData = await UserService.getAllUsers()
       } catch (e) {
         console.error('Failed to fetch users:', e)
       }

       try {
         taskData = await TaskService.getAllTasks({ status: 'pending' })
       } catch (e) {
         console.error('Failed to fetch tasks:', e)
       }

       try {
         eventData = await CalendarService.getUpcomingEvents(5)
       } catch (e) {
         console.error('Failed to fetch events:', e)
       }

       try {
         messageData = await CommunicationService.getConversations()
       } catch (e) {
         console.error('Failed to fetch conversations:', e)
       }

       try {
         departmentData = await departmentService.getAllDepartments()
       } catch (e) {
         console.error('Failed to fetch departments:', e)
       }

       userData = Array.isArray(userData) ? userData : userData?.data || []
       taskData = Array.isArray(taskData) ? taskData : taskData?.data || []
       eventData = Array.isArray(eventData) ? eventData : eventData?.data || []
       messageData = Array.isArray(messageData)
         ? messageData
         : messageData?.data || []
       departmentData = Array.isArray(departmentData)
         ? departmentData
         : departmentData?.data || []

        
        const today = new Date().toISOString().split('T')[0]
        const presentToday = userData.filter(
          (user) => user.lastActive && user.lastActive.startsWith(today)
        ).length

        
        const newMessages = messageData.reduce((count, convo) => {
          return count + (convo.unreadCount || 0)
        }, 0)

        setState({
          stats: {
            totalEmployees: userData.length,
            presentToday: presentToday,
            pendingTasks: taskData.length,
            upcomingEvents: eventData.length,
            newMessages: newMessages,
            departmentsCount: departmentData.length,
          },
          loading: false,
          error: null,
        })
      } catch (err) {
        console.error('Error fetching dashboard stats:', err)
        setState({
          stats: null,
          loading: false,
          error: 'Failed to load dashboard statistics',
        })
      }
    }

    fetchStats()
  }, [])

  return state
}

// Main Dashboard Stats component
const DashboardStats = () => {
  const { stats, loading, error } = useStats()

  if (loading) return <Loading />

  if (error) {
    return (
      <div className="status-error px-4 py-3 rounded-lg text-sm">{error}</div>
    )
  }

  const statCards = [
    {
      title: 'Employees',
      value: stats.totalEmployees,
      subtitle: `${stats.presentToday} present today`,
      icon: <Users className="h-6 w-6 text-white" />,
      delay: 1,
    },
    {
      title: 'Tasks',
      value: stats.pendingTasks,
      subtitle: 'Pending tasks',
      icon: <ClipboardCheck className="h-6 w-6 text-white" />,
      delay: 2,
    },
    {
      title: 'Events',
      value: stats.upcomingEvents,
      subtitle: 'Upcoming this week',
      icon: <Calendar className="h-6 w-6 text-white" />,
      delay: 3,
    },
    {
      title: 'Messages',
      value: stats.newMessages,
      subtitle: 'New messages',
      icon: <ChatAlt2 className="h-6 w-6 text-white" />,
      delay: 4,
    },
    {
      title: 'Departments',
      value: stats.departmentsCount,
      subtitle: 'Active departments',
      icon: <OfficeBuilding className="h-6 w-6 text-white" />,
      delay: 5,
    },
  ]

  return (
    <ErrorBoundary>
      <div className="header p-4 rounded-xl themed-border theme-transition">
        <div className="flex items-center space-x-2 mb-6">
          <div className="h-8 w-2 bg-yellow-600 rounded"></div>
          <h2 className="text-xl text-brand-deep dark:text-secondary font-bold">
            Dashboard Overview
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {statCards.map((card, index) => (
            <StatCard
              key={index}
              title={card.title}
              value={card.value}
              subtitle={card.subtitle}
              icon={card.icon}
              delay={card.delay}
            />
          ))}
        </div>
      </div>
    </ErrorBoundary>
  )
}

export default DashboardStats

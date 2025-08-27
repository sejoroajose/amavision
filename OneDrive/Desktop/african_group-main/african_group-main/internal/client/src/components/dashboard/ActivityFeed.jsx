import React, { useState, useEffect } from 'react'
import Card from '../common/Card'
import Avatar from '../common/Avatar'
import Loading from '../common/Loading'
import { ChartBar } from 'heroicons-react'

import {
  InformationCircleOutline,
  Calendar,
  CheckCircle,
  Document,
} from 'heroicons-react'

import { ClockIcon } from 'lucide-react'

import UserService from '../../services/userService'
import TaskService from '../../services/taskService'
import CommunicationService from '../../services/communicationService'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('Activity feed error:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 status-error rounded-lg">
          <h3 className="text-sm font-medium">Something went wrong</h3>
          <p className="mt-1 text-xs">
            Failed to load activity feed. Please try refreshing the page.
          </p>
        </div>
      )
    }

    return this.props.children
  }
}

const ActivityIcon = ({ type }) => {
  const iconClasses = 'h-4 w-4'

  switch (type) {
    case 'task':
      return (
        <CheckCircle
          className={`${iconClasses} text-emerald-500`}
          aria-hidden="true"
        />
      )
    case 'attendance':
      return (
        <ClockIcon
          className={`${iconClasses} text-green-500`}
          aria-hidden="true"
        />
      )
    case 'file':
      return (
        <Document
          className={`${iconClasses} text-amber-500`}
          aria-hidden="true"
        />
      )
    case 'calendar':
      return (
        <Calendar
          className={`${iconClasses} text-green-500`}
          aria-hidden="true"
        />
      )
    case 'communication':
      return (
        <ChartBar
          className={`${iconClasses} text-rose-500`}
          aria-hidden="true"
        />
      )
    default:
      return (
        <InformationCircleOutline
          className={`${iconClasses} text-gray-500`}
          aria-hidden="true"
        />
      )
  }
}

const formatTimeAgo = (timestamp) => {
  const now = new Date()
  const activityTime = new Date(timestamp)
  const diffMinutes = Math.floor((now - activityTime) / (1000 * 60))

  if (diffMinutes < 1) return 'just now'
  if (diffMinutes < 60) return `${diffMinutes}m ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}

const useActivities = () => {
  const [state, setState] = useState({
    activities: [],
    loading: true,
    error: null,
  })

  useEffect(() => {
    const fetchActivities = async () => {
      setState((prev) => ({ ...prev, loading: true }))

      try {
        const [tasks, conversations, announcements] = await Promise.all([
          TaskService.getAllTasks({
            limit: 20,
            sort: 'createdAt:desc',
            status: 'pending',
          }),

          CommunicationService.getConversations(),

          CommunicationService.getAnnouncements(),
        ])

        const inProgressTasks = await TaskService.getAllTasks({
          limit: 20,
          sort: 'createdAt:desc',
          status: 'in_progress',
        })

        const completedTasks = await TaskService.getAllTasks({
          limit: 20,
          sort: 'createdAt:desc',
          status: 'completed',
        })

        const userIds = new Set()
        const allTasks = [...tasks, ...inProgressTasks, ...completedTasks]

        const taskData = Array.isArray(allTasks)
          ? allTasks
          : allTasks?.data || []
        taskData.forEach((task) => {
          if (task.assigneeId) userIds.add(task.assigneeId)
          if (task.createdBy) userIds.add(task.createdBy)
        })

        const conversationData = Array.isArray(conversations)
          ? conversations
          : conversations?.data || []
        conversationData.forEach((conversation) => {
          if (conversation.participants) {
            conversation.participants.forEach((participant) =>
              userIds.add(participant.id || participant)
            )
          }
          if (conversation.lastMessage?.sender)
            userIds.add(conversation.lastMessage.sender)
        })

        let userMap = {}
        if (userIds.size > 0) {
          const users = await UserService.getUsers({
            ids: Array.from(userIds).join(','),
          })
          userMap = users.reduce((acc, user) => {
            acc[user.id] = user
            return acc
          }, {})
        }

        const taskActivities = taskData.map((task, index) => {
          const user = task.assignee || {
            id: task.assigneeId || `unknown-${index}`,
            fullName: 'Unknown User',
            avatar: '/default-avatar.jpg',
          }


          return {
            id: `task-${task.id || index}`,
            user: {
              id: user.id,
              name: user.fullName || 'Unknown User',
              avatar: user.avatar || '/default-avatar.jpg',
            },
            type: 'task',
            action: `${
              task.status === 'completed' ? 'completed' : 'was assigned'
            } task`,
            target: task.title || 'Untitled task',
            timestamp:
              task.updatedAt || task.createdAt || new Date().toISOString(),
          }
        })

        const messageActivities = conversationData
          .filter((conv) => conv.lastMessage)
          .map((conv, index) => {
            const sender = conv.lastMessage.sender
              ? userMap[conv.lastMessage.sender]
              : {
                  id: conv.lastMessage.sender || `unknown-${index}`,
                  name: 'Unknown User',
                  avatar: '/default-avatar.jpg',
                }

            return {
              id: `message-${conv.id || index}`,
              user: {
                id: sender.id,
                name: sender.name || 'Unknown User',
                avatar: sender.avatar || '/default-avatar.jpg',
              },
              type: 'communication',
              action: 'sent a message in',
              target: conv.title || 'Conversation',
              timestamp: conv.lastMessage.createdAt || new Date().toISOString(),
            }
          })

        const announcementData = Array.isArray(announcements)
          ? announcements
          : announcements?.data || []
        const announcementActivities = announcementData.map(
          (announcement, index) => {
            const creator =
              announcement.Users && announcement.Users[0]
                ? announcement.Users[0]
                : {
                    id: `system-${index}`,
                    fullName: 'System',
                    avatar: '/default-avatar.jpg',
                  }

            return {
              id: `announcement-${announcement.id || index}`,
              user: {
                id: creator.id,
                name: creator.name || 'System',
                avatar: creator.avatar || '/default-avatar.jpg',
              },
              type: 'calendar',
              action: 'posted announcement:',
              target:
                announcement.title ||
                announcement.content?.substring(0, 30) ||
                'Announcement',
              timestamp: announcement.createdAt || new Date().toISOString(),
            }
          }
        )

        const allActivities = [
          ...taskActivities,
          ...messageActivities,
          ...announcementActivities,
        ]

        const sortedActivities = allActivities.sort((a, b) => {
          return new Date(b.timestamp) - new Date(a.timestamp)
        })

        setState({
          activities: sortedActivities,
          loading: false,
          error: null,
        })
      } catch (error) {
        console.error('Failed to fetch activities:', error)
        setState({
          activities: [],
          loading: false,
          error: 'Failed to load activities. Please try again.',
        })
      }
    }

    fetchActivities()
  }, [])

  return state
}

const ActivityItem = ({ activity }) => {
  return (
    <div className="flex items-start text-left space-x-3 pb-3 border-b border-color-medium last:border-0 last:pb-0">
      <Avatar user={activity.user} size="sm" />
      <div className="flex-1 min-w-0">
        <p className="text-sm">
          <span className="font-medium">{activity.user.name}</span>{' '}
          <span className="text-muted">
            {activity.action} {activity.target || ''}
          </span>
        </p>
        <div className="flex items-center mt-1 text-xs text-muted">
          <ActivityIcon type={activity.type} />
          <span className="ml-1">{formatTimeAgo(activity.timestamp)}</span>
        </div>
      </div>
    </div>
  )
}

const ActivityFeed = () => {
  const { activities, loading, error } = useActivities()
  const [viewAll, setViewAll] = useState(false)

  const handleViewAll = () => {
    setViewAll(true)
  }

  const displayedActivities = viewAll ? activities : activities.slice(0, 5)

  return (
    <ErrorBoundary>
      <Card className="theme-transition">
        <div className="mb-4 flex justify-between items-center">
          <h2 className="text-lg font-semibold">Recent Activity</h2>
          {!viewAll && activities.length > 5 && (
            <button
              className="text-sm text-green-600 hover:text-green-700 hover:underline transition-colors"
              aria-label="View all activities"
              onClick={handleViewAll}
            >
              View All
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-6 flex justify-center">
            <Loading size="md" />
          </div>
        ) : error ? (
          <div className="p-4 status-error rounded-lg">
            <p className="text-sm">{error}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedActivities.length === 0 ? (
              <p className="text-sm text-muted py-2">
                No recent activities found.
              </p>
            ) : (
              displayedActivities.map((activity) => (
                <ActivityItem key={activity.id} activity={activity} />
              ))
            )}
          </div>
        )}
      </Card>
    </ErrorBoundary>
  )
}

export default ActivityFeed

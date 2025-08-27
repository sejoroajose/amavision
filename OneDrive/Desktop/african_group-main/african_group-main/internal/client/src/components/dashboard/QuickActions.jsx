import React from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import Card from '../common/Card'

const QuickActions = () => {
  const navigate = useNavigate()

  const actionStyles = {
    success: 'status-success',
    info: 'status-info',
    warning: 'status-warning',
    error: 'status-error',
    purple:
      'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  }

  const actions = [
    {
      id: 'check-in',
      title: 'Check In',
      description: 'Record your attendance',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
          />
        </svg>
      ),
      styleType: 'success', // Use our status style
      action: () => navigate('/attendance'),
    },
    {
      id: 'new-task',
      title: 'New Task',
      description: 'Create a new task',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 6v6m0 0v6m0-6h6m-6 0H6"
          />
        </svg>
      ),
      styleType: 'info', // Use our status style
      action: () => navigate('/tasks?action=new'),
    },
    {
      id: 'schedule-meeting',
      title: 'Schedule Meeting',
      description: 'Add new calendar event',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      ),
      styleType: 'purple', // Custom purple style
      action: () => navigate('/calendar?action=new'),
    },
    {
      id: 'upload-file',
      title: 'Upload File',
      description: 'Add to company drive',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
          />
        </svg>
      ),
      styleType: 'warning', // Use our status style
      action: () => navigate('/company-drive?action=upload'),
    },
    {
      id: 'announcement',
      title: 'Announcement',
      description: 'Post an announcement',
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"
          />
        </svg>
      ),
      styleType: 'error', // Use our status style
      action: () => navigate('/communications?action=announcement'),
    },
  ]

  return (
    <Card>
      <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {actions.map((action, index) => (
          <motion.button
            key={action.id}
            className={`flex flex-col items-center p-3 rounded-lg ${
              actionStyles[action.styleType]
            } transition-all duration-300 hover:scale-105 theme-transition`}
            onClick={action.action}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <div className="mb-2">{action.icon}</div>
            <span className="font-medium text-sm">{action.title}</span>
            <span className="text-xs opacity-80 text-center">
              {action.description}
            </span>
          </motion.button>
        ))}
      </div>
    </Card>
  )
}

export default QuickActions

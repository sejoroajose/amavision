import React, { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import { motion, AnimatePresence } from 'framer-motion'

const NotificationIcons = {
  success: (
    <svg
      className="w-5 h-5"
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
        clipRule="evenodd"
      ></path>
    </svg>
  ),
  error: (
    <svg
      className="w-5 h-5"
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
        clipRule="evenodd"
      ></path>
    </svg>
  ),
  warning: (
    <svg
      className="w-5 h-5"
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
        clipRule="evenodd"
      ></path>
    </svg>
  ),
  info: (
    <svg
      className="w-5 h-5"
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
        clipRule="evenodd"
      ></path>
    </svg>
  ),
}

const typeClasses = {
  success: 'bg-green-50 text-green-800 dark:bg-green-900 dark:text-green-100',
  error: 'bg-red-50 text-red-800 dark:bg-red-900 dark:text-red-100',
  warning:
    'bg-yellow-50 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100',
  info: 'bg-green-50 text-green-800 dark:bg-green-900 dark:text-green-100',
}

const iconClasses = {
  success: 'text-green-500 dark:text-green-400',
  error: 'text-red-500 dark:text-red-400',
  warning: 'text-yellow-500 dark:text-yellow-400',
  info: 'text-green-500 dark:text-green-400',
}

const Notification = ({
  id,
  type = 'info',
  title,
  message,
  icon,
  duration = 5000,
  onDismiss,
  showProgress = true,
  className = '',
  isVisible = true,
}) => {
  const [progress, setProgress] = useState(100)

  useEffect(() => {
    if (!isVisible || !duration || duration <= 0) return

    const interval = 10 // Update progress every 10ms
    const step = 100 / (duration / interval)
    let timer

    const updateProgress = () => {
      setProgress((prev) => {
        if (prev <= 0) {
          clearInterval(timer)
          return 0
        }
        return prev - step
      })
    }

    timer = setInterval(updateProgress, interval)

    return () => {
      clearInterval(timer)
    }
  }, [duration, isVisible])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
          className={`relative max-w-sm w-full shadow-lg rounded-lg pointer-events-auto overflow-hidden ${typeClasses[type]} ${className}`}
        >
          <div className="p-4">
            <div className="flex items-start">
              {(icon || NotificationIcons[type]) && (
                <div className={`flex-shrink-0 ${iconClasses[type]}`}>
                  {icon || NotificationIcons[type]}
                </div>
              )}

              <div className="ml-3 w-0 flex-1">
                {title && <p className="font-medium">{title}</p>}
                {message && (
                  <p className={`text-sm ${title ? 'mt-1' : ''}`}>{message}</p>
                )}
              </div>

              <div className="ml-4 flex-shrink-0 flex">
                <button
                  className="inline-flex text-gray-400 hover:text-gray-500 focus:outline-none"
                  onClick={() => onDismiss && onDismiss(id)}
                >
                  <span className="sr-only">Close</span>
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {showProgress && duration > 0 && (
            <div
              className="absolute bottom-0 left-0 h-1 bg-current opacity-30"
              style={{ width: `${progress}%`, transition: 'width 10ms linear' }}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

Notification.propTypes = {
  id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  type: PropTypes.oneOf(['success', 'error', 'warning', 'info']),
  title: PropTypes.node,
  message: PropTypes.node,
  icon: PropTypes.node,
  duration: PropTypes.number,
  onDismiss: PropTypes.func,
  showProgress: PropTypes.bool,
  className: PropTypes.string,
  isVisible: PropTypes.bool,
}

export default Notification

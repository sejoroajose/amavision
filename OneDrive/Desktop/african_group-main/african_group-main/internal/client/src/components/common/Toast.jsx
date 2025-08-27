import React, { useState, useEffect, createContext, useContext } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'

const ToastContext = createContext(null)

const TOAST_TYPES = {
  SUCCESS: 'success',
  ERROR: 'error',
  INFO: 'info',
  WARNING: 'warning',
}

const ToastItem = ({ message, type, onClose, id }) => {
  const icons = {
    [TOAST_TYPES.SUCCESS]: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
          clipRule="evenodd"
        />
      </svg>
    ),
    [TOAST_TYPES.ERROR]: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
          clipRule="evenodd"
        />
      </svg>
    ),
    [TOAST_TYPES.INFO]: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
          clipRule="evenodd"
        />
      </svg>
    ),
    [TOAST_TYPES.WARNING]: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path
          fillRule="evenodd"
          d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
    ),
  }

  const bgColors = {
    [TOAST_TYPES.SUCCESS]:
      'bg-green-50 dark:bg-green-900 border-green-100 dark:border-green-800',
    [TOAST_TYPES.ERROR]:
      'bg-red-50 dark:bg-red-900 border-red-100 dark:border-red-800',
    [TOAST_TYPES.INFO]:
      'bg-green-50 dark:bg-green-900 border-green-100 dark:border-green-800',
    [TOAST_TYPES.WARNING]:
      'bg-yellow-50 dark:bg-yellow-900 border-yellow-100 dark:border-yellow-800',
  }

  const textColors = {
    [TOAST_TYPES.SUCCESS]: 'text-green-800 dark:text-green-100',
    [TOAST_TYPES.ERROR]: 'text-red-800 dark:text-red-100',
    [TOAST_TYPES.INFO]: 'text-green-800 dark:text-green-100',
    [TOAST_TYPES.WARNING]: 'text-yellow-800 dark:text-yellow-100',
  }

  const iconColors = {
    [TOAST_TYPES.SUCCESS]: 'text-green-500 dark:text-green-300',
    [TOAST_TYPES.ERROR]: 'text-red-500 dark:text-red-300',
    [TOAST_TYPES.INFO]: 'text-green-500 dark:text-green-300',
    [TOAST_TYPES.WARNING]: 'text-yellow-500 dark:text-yellow-300',
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      onClose(id)
    }, 5000)

    return () => clearTimeout(timer)
  }, [id, onClose])

  return (
    <motion.div
      initial={{ opacity: 0, y: -20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      className={`flex items-center p-4 mb-4 border rounded-lg shadow-md ${bgColors[type]} max-w-md w-full`}
    >
      <div className={`flex-shrink-0 ${iconColors[type]}`}>{icons[type]}</div>
      <div className={`ml-3 ${textColors[type]} flex-grow`}>
        <p className="text-sm font-medium">{message}</p>
      </div>
      <button
        type="button"
        className={`ml-auto -mx-1.5 -my-1.5 rounded-lg p-1.5 inline-flex h-8 w-8 ${textColors[type]} hover:bg-gray-100 dark:hover:bg-gray-700 focus:ring-2 focus:ring-gray-300 dark:focus:ring-gray-600`}
        onClick={() => onClose(id)}
        aria-label="Close"
      >
        <span className="sr-only">Close</span>
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </motion.div>
  )
}

const ToastContainer = () => {
  const { toasts, removeToast } = useContext(ToastContext)

  return createPortal(
    <div className="fixed top-4 right-4 z-50 flex flex-col items-end space-y-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            id={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={removeToast}
          />
        ))}
      </AnimatePresence>
    </div>,
    document.body
  )
}

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])
  const [initialized, setInitialized] = useState(false)

  const addToast = (message, type = TOAST_TYPES.INFO) => {
    const id = Date.now().toString()
    setToasts((prevToasts) => [...prevToasts, { id, message, type }])
    return id
  }

  const removeToast = (id) => {
    setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== id))
  }

  const toast = {
    success: (message) => addToast(message, TOAST_TYPES.SUCCESS),
    error: (message) => addToast(message, TOAST_TYPES.ERROR),
    info: (message) => addToast(message, TOAST_TYPES.INFO),
    warning: (message) => addToast(message, TOAST_TYPES.WARNING),
    remove: removeToast,
  }

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handleToastEvent = (event) => {
      const { message, type } = event.detail
      addToast(message, type)
    }

    window.addEventListener('toast', handleToastEvent)

    window.__toast = toast
    setInitialized(true)

    return () => {
      window.removeEventListener('toast', handleToastEvent)
      delete window.__toast
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, toast }}>
      {children}
      {initialized && <ToastContainer />}
    </ToastContext.Provider>
  )
}

export const useToast = () => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context.toast
}

export const toast = {
  success: (message) => {
    if (typeof window !== 'undefined') {
      if (window.__toast) {
        window.__toast.success(message)
        return
      }

      const event = new CustomEvent('toast', {
        detail: { message, type: TOAST_TYPES.SUCCESS },
      })
      window.dispatchEvent(event)
    }
  },
  error: (message) => {
    if (typeof window !== 'undefined') {
      if (window.__toast) {
        window.__toast.error(message)
        return
      }

      const event = new CustomEvent('toast', {
        detail: { message, type: TOAST_TYPES.ERROR },
      })
      window.dispatchEvent(event)
    }
  },
  info: (message) => {
    if (typeof window !== 'undefined') {
      if (window.__toast) {
        window.__toast.info(message)
        return
      }

      const event = new CustomEvent('toast', {
        detail: { message, type: TOAST_TYPES.INFO },
      })
      window.dispatchEvent(event)
    }
  },
  warning: (message) => {
    if (typeof window !== 'undefined') {
      if (window.__toast) {
        window.__toast.warning(message)
        return
      }

      const event = new CustomEvent('toast', {
        detail: { message, type: TOAST_TYPES.WARNING },
      })
      window.dispatchEvent(event)
    }
  },
}

export default { toast, ToastProvider, useToast }

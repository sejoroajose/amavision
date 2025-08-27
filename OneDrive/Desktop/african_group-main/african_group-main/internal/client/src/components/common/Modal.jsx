import React, { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeOnEsc = true,
  closeOnOutsideClick = true,
  showCloseButton = true,
  className = '',
  ...props
}) => {
  const modalRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return

    const handleEscape = (e) => {
      if (closeOnEsc && e.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)

    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'auto'
    }
  }, [isOpen, onClose, closeOnEsc])

  const handleBackdropClick = (e) => {
    if (
      closeOnOutsideClick &&
      modalRef.current &&
      !modalRef.current.contains(e.target)
    ) {
      onClose()
    }
  }

  const sizeClasses = {
    xs: 'max-w-xs',
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    full: 'max-w-full',
  }

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 theme-transition"
          onClick={handleBackdropClick}
        >
          <motion.div
            ref={modalRef}
            className={`w-full ${sizeClasses[size]} bg-primary border-color-medium themed-border rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh] ${className} theme-transition`}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            style={{
              backgroundColor: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-xl)',
              borderColor: 'var(--border-medium)',
            }}
            {...props}
          >
            {/* Modal Header */}
            {(title || showCloseButton) && (
              <div
                className="flex justify-between items-center p-4 flex-shrink-0 theme-transition"
                style={{
                  borderBottom: '1px solid var(--border-light)',
                  backgroundColor: 'var(--bg-secondary)',
                }}
              >
                {title && (
                  <h3
                    className="text-lg font-medium"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {title}
                  </h3>
                )}
                {showCloseButton && (
                  <button
                    type="button"
                    className="theme-transition"
                    style={{
                      color: 'var(--text-tertiary)',
                      background: 'transparent',
                    }}
                    onClick={onClose}
                    onMouseOver={(e) => {
                      e.currentTarget.style.color = 'var(--bg-accent)'
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.color = 'var(--text-tertiary)'
                    }}
                  >
                    <span className="sr-only">Close</span>
                    <svg
                      className="h-6 w-6"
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
                )}
              </div>
            )}

            <div
              className="p-4 overflow-y-auto flex-grow theme-transition"
              style={{
                backgroundColor: 'var(--bg-primary)',
                color: 'var(--text-primary)',
              }}
            >
              {children}
            </div>

            {footer && (
              <div
                className="p-4 flex-shrink-0 rounded-b-lg theme-transition"
                style={{
                  borderTop: '1px solid var(--border-light)',
                  backgroundColor: 'var(--bg-secondary)',
                }}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )

  return createPortal(modalContent, document.body)
}

Modal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.node,
  children: PropTypes.node,
  footer: PropTypes.node,
  size: PropTypes.oneOf(
    Object.keys({
      xs: '',
      sm: '',
      md: '',
      lg: '',
      xl: '',
      '2xl': '',
      '3xl': '',
      '4xl': '',
      '5xl': '',
      full: '',
    })
  ),
  closeOnEsc: PropTypes.bool,
  closeOnOutsideClick: PropTypes.bool,
  showCloseButton: PropTypes.bool,
  className: PropTypes.string,
}

export default Modal

import { useState } from 'react'

const EventDetails = ({ event, onEdit, onDelete, onClose }) => {
  const startDate = new Date(event.startDate)
  const endDate = event.endDate ? new Date(event.endDate) : null

  const formatDate = (date) => {
    return date.toLocaleString('default', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getBadgeStyle = () => {
    switch (event.type) {
      case 'meeting':
        return 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
      case 'appointment':
        return 'bg-[var(--status-info-bg)] text-[var(--status-info-text)]'
      case 'reminder':
        return 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]'
      case 'deadline':
        return 'bg-[var(--status-error-bg)] text-[var(--status-error-text)]'
      default:
        return 'bg-[var(--bg-accent)] text-[var(--text-on-accent)]'
    }
  }

  return (
    <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all border border-[var(--border-light)] p-6 max-w-md">
      <div className="border-b border-[var(--border-light)] pb-4 mb-4">
        <div className="flex justify-between items-start">
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            {event.title}
          </h2>
          {event.type && (
            <span
              className={`px-3 py-1 text-xs font-semibold rounded-full ${getBadgeStyle()}`}
            >
              {event.type}
            </span>
          )}
        </div>
      </div>

      {event.description && (
        <div className="mb-6">
          <h3 className="flex items-center text-sm font-medium text-[var(--text-secondary)] mb-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 mr-2 text-[var(--bg-accent)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            Description
          </h3>
          <p className="mt-1 text-[var(--text-primary)] pl-6">
            {event.description}
          </p>
        </div>
      )}

      <div className="mb-6">
        <h3 className="flex items-center text-sm font-medium text-[var(--text-secondary)] mb-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 mr-2 text-[var(--bg-accent)]"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" />
          </svg>
          Date
        </h3>
        <div className="bg-[var(--bg-secondary)] rounded-[var(--radius-lg)] p-3 pl-6">
          <div className="flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 mr-2 text-[var(--text-tertiary)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                clipRule="evenodd"
              />
            </svg>
            <p className="text-[var(--text-primary)]">
              {formatDate(startDate)}
            </p>
          </div>
          {endDate && (
            <div className="flex items-center mt-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 mr-2 text-[var(--text-tertiary)]"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                  clipRule="evenodd"
                />
              </svg>
              <p className="text-[var(--text-primary)]">
                to {formatDate(endDate)}
              </p>
            </div>
          )}
        </div>
      </div>

      {event.location && (
        <div className="mb-6">
          <h3 className="flex items-center text-sm font-medium text-[var(--text-secondary)] mb-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 mr-2 text-[var(--bg-accent)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                clipRule="evenodd"
              />
            </svg>
            Location
          </h3>
          <p className="mt-1 text-[var(--text-primary)] pl-6">
            {event.location}
          </p>
        </div>
      )}

      {event.attendees && event.attendees.length > 0 && (
        <div className="mb-6">
          <h3 className="flex items-center text-sm font-medium text-[var(--text-secondary)] mb-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 mr-2 text-[var(--bg-accent)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
            </svg>
            Attendees
          </h3>
          <ul className="mt-1 space-y-2 pl-6">
            {event.attendees.map((attendee, index) => (
              <li key={index} className="flex items-center">
                <div className="h-6 w-6 rounded-full bg-[var(--bg-accent)] flex items-center justify-center mr-2 text-xs text-[var(--text-on-accent)]">
                  {attendee.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-[var(--text-primary)]">
                  {attendee.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-[var(--border-light)]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 border border-[var(--border-medium)] rounded-[var(--radius-lg)] hover:bg-[var(--bg-tertiary)] transition-colors"
        >
          Close
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="px-4 py-2 border border-[var(--border-medium)] bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)] hover:bg-[var(--bg-accent)] hover:text-[var(--text-on-accent)] transition-colors"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="px-4 py-2 bg-[var(--status-error-bg)] text-[var(--status-error-text)] border border-[var(--status-error-border)] rounded-[var(--radius-lg)] hover:bg-[var(--status-error-text)] hover:text-[var(--bg-primary)] transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  )
}

export default EventDetails

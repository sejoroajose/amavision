import React, { useState } from 'react'
import { Draggable } from '@hello-pangea/dnd'

const TaskCard = ({ task, index, onEdit, onViewDetails, onDelete }) => {
  if (!task || !task.id) {
    console.error('Invalid task object:', task)
    return null
  }

  const formatDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const isOverdue = () => {
    if (!task.dueDate) return false
    return new Date(task.dueDate) < new Date()
  }

  const getPriorityColors = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return {
          bg: 'var(--status-error-bg)',
          text: 'var(--status-error-text)',
          border: 'var(--status-error-border)',
        }
      case 'medium':
        return {
          bg: 'var(--status-warning-bg)',
          text: 'var(--status-warning-text)',
          border: 'var(--status-warning-border)',
        }
      case 'low':
        return {
          bg: 'var(--status-success-bg)',
          text: 'var(--status-success-text)',
          border: 'var(--status-success-border)',
        }
      default:
        return {
          bg: 'var(--bg-tertiary)',
          text: 'var(--text-secondary)',
          border: 'var(--border-light)',
        }
    }
  }

  const getPriorityIcon = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M8.485 3.485a2 2 0 012.829 0L13 5.172V3a1 1 0 112 0v4a1 1 0 01-1 1h-4a1 1 0 010-2h1.172l-1.687-1.687a2 2 0 00-2.828 0l-4 4a2 2 0 000 2.828l4 4a2 2 0 002.828 0l1.687-1.687H10a1 1 0 010-2h4a1 1 0 011 1v4a1 1 0 01-2 0v-2.172l-1.686 1.687a2 2 0 01-2.829 0l-4-4a2 2 0 010-2.828l4-4z" />
          </svg>
        )
      case 'medium':
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M10 2a1 1 0 011 1v1.586l1.707-1.707a1 1 0 111.414 1.414l-2 2a1 1 0 01-1.414 0l-2-2a1 1 0 011.414-1.414L11 4.586V3a1 1 0 011-1z" />
          </svg>
        )
      case 'low':
        return (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
          </svg>
        )
      default:
        return null
    }
  }

  const getPriorityBadge = (priority) => {
    if (!priority) return null
    const colors = getPriorityColors(priority)
    return (
      <div
        className="px-2 py-1 rounded-full text-[8px] flex items-center"
        style={{
          backgroundColor: colors.bg,
          color: colors.text,
          border: `1px solid ${colors.border}`,
        }}
      >
        {getPriorityIcon(priority)}
        <span className="ml-1 font-medium">{priority}</span>
      </div>
    )
  }

  const getStatusColors = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return {
          bg: 'var(--status-success-bg)',
          accent: 'var(--status-success-text)',
        }
      case 'in progress':
      case 'in-progress':
        return {
          bg: 'var(--status-warning-bg)',
          accent: 'var(--status-warning-text)',
        }
      case 'blocked':
        return {
          bg: 'var(--status-error-bg)',
          accent: 'var(--status-error-text)',
        }
      case 'pending':
      case 'to-do':
        return {
          bg: 'var(--status-info-bg)',
          accent: 'var(--status-info-text)',
        }
      default:
        return { bg: 'var(--bg-tertiary)', accent: 'var(--text-secondary)' }
    }
  }

  const statusColors = getStatusColors(task.status)
  const priorityColors = getPriorityColors(task.priority)

  // State for delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  return (
    <Draggable draggableId={String(task.id)} index={index}>
      {(provided, snapshot) => (
        <div
          className="rounded-[var(--radius-lg)] p-0 mb-3 border hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          style={{
            ...provided.draggableProps.style,
            backgroundColor: snapshot.isDragging
              ? 'var(--bg-tertiary)'
              : 'var(--bg-secondary)',
            boxShadow: snapshot.isDragging
              ? 'var(--shadow-lg)'
              : 'var(--shadow-sm)',
            borderLeftWidth: '4px',
            borderLeftColor: priorityColors.text,
            borderColor: snapshot.isDragging
              ? priorityColors.border
              : 'var(--border-light)',
          }}
          onClick={() => onViewDetails && onViewDetails(task)}
        >
          <div
            className="h-2 w-full"
            style={{ backgroundColor: statusColors.accent }}
          />
          <div className="px-4 pt-3 pb-2">
            <div className="flex justify-between items-start mb-2">
              <h4 className="font-bold text-lg text-left">{task.title}</h4>
              <div className="flex flex-shrink-0">
                {getPriorityBadge(task.priority)}
              </div>
            </div>
            {task.description && (
              <div className="text-sm mb-3 p-2 rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]">
                {task.description?.length > 80
                  ? `${task.description.substring(0, 80)}...`
                  : task.description}
              </div>
            )}
            {task.tags && task.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {task.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="text-xs px-2 py-1 rounded-full flex items-center"
                    style={{
                      backgroundColor: 'var(--bg-accent)20',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-3 w-3 mr-1"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
                    </svg>
                    {tag}
                  </span>
                ))}
              </div>
            )}
            {task.assignees && task.assignees.length > 0 && (
              <div className="flex items-center mb-3 p-2 rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]">
                <span className="text-xs mr-2 text-[var(--text-muted)]">
                  Assigned to:
                </span>
                <div className="flex">
                  {task.assignees.map((assignee, idx) => (
                    <div
                      key={assignee.id || idx}
                      className={`w-6 h-6 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-center ${
                        idx > 0 ? '-ml-2' : ''
                      }`}
                      style={{ border: '2px solid var(--bg-primary)' }}
                    >
                      {assignee.avatar ? (
                        <img
                          src={assignee.avatar}
                          alt={assignee.name}
                          className="w-6 h-6 rounded-full"
                        />
                      ) : (
                        <span className="text-xs">
                          {assignee.name?.charAt(0) || 'U'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div
              className="flex justify-between items-center mt-2 pt-2"
              style={{ borderTop: '1px solid var(--border-light)50' }}
            >
              {task.dueDate && (
                <div
                  className="flex items-center text-xs"
                  style={{
                    color: isOverdue()
                      ? 'var(--status-error-text)'
                      : 'var(--text-muted)',
                  }}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" />
                  </svg>
                  {formatDate(task.dueDate)}
                  {isOverdue() && (
                    <span
                      className="ml-1"
                      style={{ color: 'var(--status-error-text)' }}
                    >
                      (Overdue)
                    </span>
                  )}
                </div>
              )}

              {showDeleteConfirm ? (
                <div className="flex items-center space-x-1">
                  <span
                    className="text-xs mr-1"
                    style={{ color: 'var(--status-error-text)' }}
                  >
                    Delete?
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      console.log('Confirm delete clicked for task:', task.id)
                      if (onDelete) {
                        try {
                          onDelete(task.id)
                        } catch (error) {
                          console.error('Delete failed:', error)
                          alert('Unable to delete task: ' + error.message)
                        }
                      }
                    }}
                    className="p-1 rounded-full bg-[var(--status-error-bg)] text-[var(--status-error-text)] hover:bg-[var(--status-error-text)] hover:text-white transition-colors"
                    title="Confirm delete"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowDeleteConfirm(false)
                    }}
                    className="p-1 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] transition-colors"
                    title="Cancel"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              ) : (
                <div className="flex space-x-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (onEdit) onEdit(task)
                    }}
                    className="p-2 rounded-full hover:bg-[var(--table-row-hover)] transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    title="Edit task"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      if (onViewDetails) onViewDetails(task)
                    }}
                    className="p-2 rounded-full hover:bg-[var(--bg-accent)] hover:text-[var(--text-on-accent)] transition-colors"
                    style={{
                      backgroundColor: 'var(--bg-accent)20',
                      color: 'var(--text-primary)',
                      position: 'relative',
                      zIndex: 10,
                    }}
                    title="View details"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                      <path
                        fillRule="evenodd"
                        d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowDeleteConfirm(true)
                    }}
                    className="p-2 rounded-full hover:bg-[var(--status-error-bg)] hover:text-[var(--status-error-text)] transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                    title="Delete task"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          </div>
          {task.progress !== undefined && (
            <div
              className="w-full h-1"
              style={{ backgroundColor: 'var(--border-light)30' }}
            >
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${task.progress}%`,
                  background: `linear-gradient(to right, ${statusColors.accent}80, ${statusColors.accent})`,
                }}
              />
            </div>
          )}
        </div>
      )}
    </Draggable>
  )
}

export default TaskCard

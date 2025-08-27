import { useState } from 'react'
import TaskForm from './TaskForm'

const TaskDetails = ({ task, onEdit, onDelete, onClose }) => {
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }

  const formatTime = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })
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
          bg: 'var(--status-info-bg)',
          text: 'var(--status-info-text)',
          border: 'var(--status-info-border)',
        }
    }
  }

  const getStatusColors = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return {
          bg: 'var(--status-success-bg)',
          text: 'var(--status-success-text)',
          border: 'var(--status-success-border)',
        }
      case 'in progress':
      case 'in-progress':
        return {
          bg: 'var(--status-warning-bg)',
          text: 'var(--status-warning-text)',
          border: 'var(--status-warning-border)',
        }
      case 'blocked':
        return {
          bg: 'var(--status-error-bg)',
          text: 'var(--status-error-text)',
          border: 'var(--status-error-border)',
        }
      default:
        return {
          bg: 'var(--status-info-bg)',
          text: 'var(--status-info-text)',
          border: 'var(--status-info-border)',
        }
    }
  }

  const isOverdue =
    task.dueDate &&
    new Date(task.dueDate) < new Date() &&
    task.status !== 'completed'
  const priorityColors = getPriorityColors(task.priority)
  const statusColors = getStatusColors(task.status)

  return (
    <>
      <div className="p-1 bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h2 className="text-xl font-semibold">{task.title}</h2>
            <div className="flex items-center space-x-2">
              <span
                className="px-3 py-1 inline-flex text-xs font-semibold rounded-full shadow-[var(--shadow-sm)]"
                style={{
                  backgroundColor: statusColors.bg,
                  color: statusColors.text,
                  border: `1px solid ${statusColors.border}`,
                }}
              >
                {task.status}
              </span>
              <span
                className="px-3 py-1 inline-flex text-xs font-semibold rounded-full shadow-[var(--shadow-sm)]"
                style={{
                  backgroundColor: priorityColors.bg,
                  color: priorityColors.text,
                  border: `1px solid ${priorityColors.border}`,
                }}
              >
                {task.priority} Priority
              </span>
            </div>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setShowEditModal(true)}
              className="px-3 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] flex items-center space-x-1 text-sm"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
              </svg>
              <span>Edit</span>
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-3 py-2 rounded-[var(--radius-lg)] bg-[var(--status-error-bg)] text-[var(--status-error-text)] hover:bg-[var(--status-error-text-hover)] flex items-center space-x-1 text-sm"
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
              <span>Delete</span>
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
                Assignees
              </h3>
              {task.assignees && task.assignees.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {task.assignees.map((assignee, idx) => (
                    <div
                      key={idx}
                      className="flex items-center bg-[var(--bg-tertiary)] px-3 py-1 rounded-full border border-[var(--border-light)]"
                    >
                      <div
                        className="w-6 h-6 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-center mr-2"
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
                      <span className="text-sm">{assignee.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)]">No assignees</p>
              )}
            </div>
            {task.dueDate && (
              <div>
                <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Due Date
                </h3>
                <div
                  className={`flex items-center text-sm ${
                    isOverdue
                      ? 'text-[var(--status-error-text)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {isOverdue ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 mr-2"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 mr-2"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" />
                    </svg>
                  )}
                  {formatDate(task.dueDate)}
                  {task.dueTime && (
                    <>
                      <span className="mx-1">at</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {formatTime(task.dueTime)}
                    </>
                  )}
                  {isOverdue && (
                    <span className="ml-2 font-medium">Overdue</span>
                  )}
                </div>
              </div>
            )}
            {task.tags && task.tags.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {task.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 text-xs rounded-full flex items-center bg-[var(--status-info-bg)] text-[var(--status-info-text)]"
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
              </div>
            )}
            <div className="text-xs text-[var(--text-muted)]">
              {task.createdAt && (
                <div>Created: {formatDate(task.createdAt)}</div>
              )}
              {task.updatedAt && (
                <div>Last updated: {formatDate(task.updatedAt)}</div>
              )}
            </div>
          </div>
          <div className="space-y-4">
            {task.department && (
              <div>
                <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Department
                </h3>
                <div className="text-sm">{task.department}</div>
              </div>
            )}
            <div>
              <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
                Description
              </h3>
              <div className="text-sm whitespace-pre-wrap p-3 bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)] border border-[var(--border-light)]">
                {task.description || 'No description provided'}
              </div>
            </div>
            {task.checklist && task.checklist.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Checklist
                </h3>
                <div className="space-y-2 p-3 bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)] border border-[var(--border-light)]">
                  {task.checklist.map((item, idx) => (
                    <div key={idx} className="flex items-start">
                      {item.completed ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 mt-0.5 mr-2 text-[var(--status-success-text)]"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                            clipRule="evenodd"
                          />
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 mt-0.5 mr-2 text-[var(--text-muted)]"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path d="M5 3a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V5a2 2 0 00-2-2H5zm0 2h10v10H5V5z" />
                        </svg>
                      )}
                      <span
                        className={`text-sm ${
                          item.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : ''
                        }`}
                      >
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {task.attachments && task.attachments.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Attachments
                </h3>
                <div className="space-y-2">
                  {task.attachments.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center bg-[var(--bg-tertiary)] p-3 rounded-[var(--radius-lg)] border border-[var(--border-light)]"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 mr-2 text-[var(--bg-accent)]"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a1 1 0 112 0v4a7 7 0 11-14 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <div>
                        <div className="text-sm font-medium">{file.name}</div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {file.size}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        {task.comments && (
          <div className="mt-8">
            <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-4 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 13V5a2 2 0 00-2-2H4a2 2 0 00-2 2v8a2 2 0 002 2h3l3 3 3-3h3a2 2 0 002-2zM5 7a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1zm1 3a1 1 0 100 2h3a1 1 0 100-2H6z"
                  clipRule="evenodd"
                />
              </svg>
              Comments ({task.comments.length})
            </h3>
            {task.comments.length > 0 ? (
              <div className="space-y-4">
                {task.comments.map((comment, idx) => (
                  <div
                    key={idx}
                    className="bg-[var(--bg-tertiary)] p-4 rounded-[var(--radius-lg)] border border-[var(--border-light)]"
                  >
                    <div className="flex items-center mb-3">
                      <div
                        className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-center mr-2"
                        style={{ border: '2px solid var(--bg-primary)' }}
                      >
                        {comment.author.avatar ? (
                          <img
                            src={comment.author.avatar}
                            alt={comment.author.name}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <span className="text-sm">
                            {comment.author.name?.charAt(0) || 'U'}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-medium">
                          {comment.author.name}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {formatDate(comment.createdAt)} at{' '}
                          {formatTime(comment.createdAt)}
                        </div>
                      </div>
                    </div>
                    <div className="text-sm">{comment.text}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)] p-6 text-center bg-[var(--bg-tertiary)] rounded-[var(--radius-lg)] border border-dashed border-[var(--border-light)]">
                No comments yet
              </p>
            )}
            <div className="mt-4">
              <div className="flex">
                <div
                  className="w-8 h-8 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-center mr-2"
                  style={{ border: '2px solid var(--bg-primary)' }}
                >
                  <span className="text-sm">U</span>
                </div>
                <div className="flex-1">
                  <textarea
                    className="w-full px-3 py-2 text-sm border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                    placeholder="Add a comment..."
                    rows="2"
                  />
                  <div className="mt-2 flex justify-end">
                    <button className="px-3 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] text-sm">
                      Add Comment
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] max-w-lg w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">Edit Task</h3>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <TaskForm
                task={task}
                onSubmit={(updatedTask) => {
                  onEdit(updatedTask)
                  setShowEditModal(false)
                }}
                onCancel={() => setShowEditModal(false)}
              />
            </div>
          </div>
        </div>
      )}
      {showDeleteConfirm && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] max-w-lg w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">Delete Task</h3>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="p-4">
                <p className="mb-6">
                  Are you sure you want to delete this task? This action cannot
                  be undone.
                </p>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    className="px-4 py-2 rounded-[var(--radius-lg)] border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      onDelete(task.id)
                      setShowDeleteConfirm(false)
                      onClose()
                    }}
                    className="px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--status-error-bg)] text-[var(--status-error-text)] hover:bg-[var(--status-error-text-hover)]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default TaskDetails

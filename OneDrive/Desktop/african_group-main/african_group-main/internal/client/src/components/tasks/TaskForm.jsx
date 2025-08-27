import { useState, useEffect } from 'react'
import UserService from '../../services/userService'
import DepartmentService from '../../services/departmentService'

const TaskForm = ({ task, onSubmit, onCancel }) => {
  const initialFormState = {
    id: task?.id || '',
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'pending',
    priority: task?.priority || 'medium',
    dueDate: task?.dueDate || '',
    dueTime: task?.dueTime || '',
    assignees: task?.assignees || [],
    tags: task?.tags || [],
    checklist: task?.checklist || [],
    attachments: task?.attachments || [],
    department: task?.department || '',
    createdAt: task?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  const [formData, setFormData] = useState(initialFormState)
  const [tagInput, setTagInput] = useState('')
  const [checklistInput, setChecklistInput] = useState('')
  const [availableUsers, setAvailableUsers] = useState([])
  const [availableDepartments, setAvailableDepartments] = useState([])
  const [activeSection, setActiveSection] = useState('basic')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [validationErrors, setValidationErrors] = useState({})

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)
      try {
        const usersResponse = await UserService.getAllUsers()
        const departmentsResponse = await DepartmentService.getAllDepartments()
        setAvailableUsers(usersResponse.data || [])
        setAvailableDepartments(departmentsResponse || [])
      } catch (err) {
        console.error('Error fetching form data:', err)
        setError('Failed to load users and departments. Please try again.')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    let newValue = value
    if (name === 'status' && value.toLowerCase() === 'to-do') {
      newValue = 'pending'
    }
    setFormData((prev) => ({ ...prev, [name]: newValue }))

    // Clear validation error when field is filled
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: null }))
    }
  }

  const validateForm = () => {
    const errors = {}
    // Only title is required in this form
    if (!formData.title.trim()) {
      errors.title = 'Title is required'
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!validateForm()) {
      // Scroll to the first error
      const firstErrorField = document.querySelector('.error-highlight')
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      return
    }

    const submissionData = {
      ...formData,
      status:
        formData.status.toLowerCase() === 'to-do' ? 'pending' : formData.status,
      dueDate: formData.dueDate || null,
      dueTime: formData.dueTime || null,
    }

    // Only add assigneeId if there are assignees (optional)
    if (submissionData.assignees && submissionData.assignees.length > 0) {
      submissionData.assigneeId = submissionData.assignees[0].id
    }

    // Only add departmentId if department is selected (optional)
    if (submissionData.department) {
      submissionData.departmentId =
        typeof submissionData.department === 'object'
          ? submissionData.department.id
          : submissionData.department
    }

    if (!task && !submissionData.id) {
      delete submissionData.id
    }

    onSubmit(submissionData)
  }

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()],
      }))
      setTagInput('')
    }
  }

  const removeTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }))
  }

  const addChecklistItem = () => {
    if (checklistInput.trim()) {
      setFormData((prev) => ({
        ...prev,
        checklist: [
          ...prev.checklist,
          { text: checklistInput.trim(), completed: false },
        ],
      }))
      setChecklistInput('')
    }
  }

  const toggleChecklistItem = (index) => {
    setFormData((prev) => {
      const updatedChecklist = [...prev.checklist]
      updatedChecklist[index] = {
        ...updatedChecklist[index],
        completed: !updatedChecklist[index].completed,
      }
      return { ...prev, checklist: updatedChecklist }
    })
  }

  const removeChecklistItem = (index) => {
    setFormData((prev) => ({
      ...prev,
      checklist: prev.checklist.filter((_, i) => i !== index),
    }))
  }

  const toggleAssignee = (user) => {
    setFormData((prev) => {
      const isAssigned = prev.assignees.some((a) => a.id === user.id)
      let newAssignees
      if (isAssigned) {
        newAssignees = prev.assignees.filter((a) => a.id !== user.id)
      } else {
        newAssignees = [...prev.assignees, user]
      }
      return { ...prev, assignees: newAssignees }
    })
  }

  const isUserAssigned = (userId) => {
    return formData.assignees.some((assignee) => assignee.id === userId)
  }

  const AccordionSection = ({ title, id, children, icon }) => {
    const isActive = activeSection === id
    return (
      <div className="mb-6 border border-[var(--border-light)] rounded-[var(--radius-xl)] overflow-hidden shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)]">
        <button
          className="w-full flex items-center justify-between p-4 bg-[var(--table-header-bg)] text-[var(--text-primary)] hover:bg-[var(--table-row-hover)] transition-colors"
          onClick={() => setActiveSection(isActive ? null : id)}
        >
          <div className="flex items-center space-x-2">
            {icon && (
              <div className="p-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)]">
                {icon}
              </div>
            )}
            <span className="font-medium">{title}</span>
          </div>
          <div className="text-[var(--text-secondary)]">
            {isActive ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </div>
        </button>
        {isActive && (
          <div className="p-4 bg-[var(--bg-secondary)] border-t border-[var(--border-light)]">
            {children}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--bg-accent)]"></div>
          <p className="mt-4 text-[var(--text-secondary)]">
            Loading form data...
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="p-3 rounded-full bg-[var(--status-error-bg)] mb-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6 text-[var(--status-error-text)]"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <p className="text-[var(--status-error-text)] mb-4">{error}</p>
        <button
          className="px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)]"
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 bg-[var(--bg-primary)] text-[var(--text-primary)]"
    >
      <div className="p-6 rounded-t-[var(--radius-xl)] bg-[var(--bg-secondary)] border-b border-[var(--border-light)] shadow-[var(--shadow-md)] flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)]">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6 text-[var(--text-on-accent)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold">
            {task ? 'Update Task' : 'Create New Task'}
          </h2>
        </div>
      </div>

      {/* Display validation errors at the top if any */}
      {Object.keys(validationErrors).length > 0 && (
        <div className="p-4 rounded-[var(--radius-lg)] bg-[var(--status-error-bg)] border border-[var(--status-error-text)] text-[var(--status-error-text)]">
          <div className="flex items-center mb-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span className="font-medium">
              Please fix the following errors:
            </span>
          </div>
          <ul className="list-disc pl-6">
            {Object.entries(validationErrors).map(([field, message]) => (
              <li key={field}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="p-6 bg-[var(--bg-secondary)] rounded-[var(--radius-xl)] border border-[var(--border-light)] shadow-[var(--shadow-md)]">
        <div className="mb-4">
          <label
            htmlFor="title"
            className="block text-sm font-medium mb-1 text-[var(--text-secondary)]"
          >
            Title <span className="text-[var(--status-error-text)]">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            value={formData.title}
            onChange={handleChange}
            className={`w-full border ${
              validationErrors.title
                ? 'border-[var(--status-error-text)] bg-[var(--status-error-bg)] bg-opacity-10'
                : 'border-[var(--border-light)]'
            } rounded-[var(--radius-lg)] p-2.5 bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] ${
              validationErrors.title ? 'error-highlight' : ''
            }`}
          />
          {validationErrors.title && (
            <p className="mt-1 text-sm text-[var(--status-error-text)]">
              {validationErrors.title}
            </p>
          )}
        </div>
        <div className="mb-4">
          <label
            htmlFor="description"
            className="block text-sm font-medium mb-1 text-[var(--text-secondary)]"
          >
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={formData.description}
            onChange={handleChange}
            className="w-full border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2.5 bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="mb-1 flex items-center space-x-2">
              <div className="p-1 rounded-[var(--radius-sm)] bg-[var(--status-info-bg)]">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-[var(--status-info-text)]"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
                </svg>
              </div>
              <label
                htmlFor="status"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Status
              </label>
            </div>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2.5 bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
            >
              <option value="pending">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="review">Review</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <div className="mb-1 flex items-center space-x-2">
              <div className="p-1 rounded-[var(--radius-sm)] bg-[var(--status-warning-bg)]">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 text-[var(--status-warning-text)]"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <label
                htmlFor="priority"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Priority
              </label>
            </div>
            <select
              id="priority"
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className="w-full border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2.5 bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
      </div>
      <AccordionSection
        title="Schedule"
        id="schedule"
        icon={
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-[var(--text-on-accent)]"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" />
          </svg>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <div className="mb-1 flex items-center space-x-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 text-[var(--bg-accent)]"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" />
              </svg>
              <label
                htmlFor="dueDate"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Due Date
              </label>
            </div>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              value={formData.dueDate}
              onChange={handleChange}
              className="w-full border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2.5 bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center space-x-2">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 text-[var(--bg-accent)]"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                  clipRule="evenodd"
                />
              </svg>
              <label
                htmlFor="dueTime"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Due Time
              </label>
            </div>
            <input
              id="dueTime"
              name="dueTime"
              type="time"
              value={formData.dueTime}
              onChange={handleChange}
              className="w-full border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2.5 bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
            />
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-center space-x-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 text-[var(--bg-accent)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z"
                clipRule="evenodd"
              />
            </svg>
            <label
              htmlFor="department"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              Department{' '}
              <span className="text-xs text-[var(--text-muted)]">
                (Optional)
              </span>
            </label>
          </div>
          <select
            id="department"
            name="department"
            value={formData.department}
            onChange={handleChange}
            className="w-full border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2.5 bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
          >
            <option value="">Select Department</option>
            {availableDepartments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
      </AccordionSection>
      <AccordionSection
        title="Assignees"
        id="assignees"
        icon={
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-[var(--text-on-accent)]"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
          </svg>
        }
      >
        <div className="mb-2">
          <p className="text-sm text-[var(--text-muted)]">
            <span className="italic">Assignees are optional.</span> You can
            create a task without assigning it to anyone.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {formData.assignees.map((user) => (
            <div
              key={user.id}
              className="flex items-center px-3 py-1.5 bg-[var(--bg-tertiary)] border border-[var(--border-light)] rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)]"
            >
              <div
                className="w-6 h-6 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-center mr-2"
                style={{ border: '2px solid var(--bg-primary)' }}
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-6 h-6 rounded-full"
                  />
                ) : (
                  <span className="text-xs">{user.name?.charAt(0) || 'U'}</span>
                )}
              </div>
              <span className="text-sm">{user.name}</span>
              <button
                type="button"
                onClick={() => toggleAssignee(user)}
                className="ml-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
          ))}
        </div>
        <div className="mt-4 p-4 bg-[var(--bg-tertiary)] rounded-[var(--radius-xl)] shadow-inner border border-[var(--border-light)]">
          <h3 className="text-sm font-medium mb-3 text-[var(--text-primary)]">
            Available Users
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {availableUsers.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => toggleAssignee(user)}
                className={`flex items-center px-3 py-2 rounded-[var(--radius-lg)] transition-colors ${
                  isUserAssigned(user.id)
                    ? 'bg-[var(--bg-accent)] text-[var(--text-on-accent)]'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-primary)] hover:bg-[var(--bg-accent)] hover:text-[var(--text-on-accent)]'
                }`}
              >
                <div
                  className="w-6 h-6 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-center mr-2"
                  style={{ border: '2px solid var(--bg-primary)' }}
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-6 h-6 rounded-full"
                    />
                  ) : (
                    <span className="text-xs">
                      {user.name?.charAt(0) || 'U'}
                    </span>
                  )}
                </div>
                <span className="text-sm">{user.name || user.username}</span>
              </button>
            ))}
          </div>
        </div>
      </AccordionSection>
      <AccordionSection
        title="Tags"
        id="tags"
        icon={
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-[var(--text-on-accent)]"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M7 3a1 1 0 000 2h6a1 1 0 100-2H7zM4 7a1 1 0 011-1h10a1 1 0 110 2H5a1 1 0 01-1-1zM2 11a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-4z" />
          </svg>
        }
      >
        <div className="flex flex-wrap gap-2 mb-4">
          {formData.tags.map((tag) => (
            <div
              key={tag}
              className="flex items-center px-3 py-1.5 bg-[var(--bg-tertiary)] border border-[var(--border-light)] rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)]"
            >
              <span className="text-sm">{tag}</span>
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="ml-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
          ))}
        </div>
        <div className="flex">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="Add a tag"
            className="flex-grow px-3 py-2 border border-[var(--border-light)] rounded-l-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addTag()
              }
            }}
          />
          <button
            type="button"
            onClick={addTag}
            className="px-3 py-2 rounded-r-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </AccordionSection>
      <AccordionSection
        title="Checklist"
        id="checklist"
        icon={
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-[var(--text-on-accent)]"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
        }
      >
        <div className="space-y-3 mb-4">
          {formData.checklist.map((item, index) => (
            <div
              key={index}
              className="flex items-center p-3 bg-[var(--bg-tertiary)] border border-[var(--border-light)] rounded-[var(--radius-lg)]"
            >
              <button
                type="button"
                onClick={() => toggleChecklistItem(index)}
                className="mr-2 text-[var(--text-muted)] hover:text-[var(--bg-accent)]"
              >
                {item.completed ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 text-[var(--bg-accent)]"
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
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M5 3a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V5a2 2 0 00-2-2H5zm0 2h10v10H5V5z" />
                  </svg>
                )}
              </button>
              <span
                className={`flex-grow ${
                  item.completed ? 'line-through opacity-60' : ''
                }`}
              >
                {item.text}
              </span>
              <button
                type="button"
                onClick={() => removeChecklistItem(index)}
                className="ml-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
          ))}
        </div>
        <div className="flex">
          <input
            type="text"
            value={checklistInput}
            onChange={(e) => setChecklistInput(e.target.value)}
            placeholder="Add checklist item"
            className="flex-grow px-3 py-2 border border-[var(--border-light)] rounded-l-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addChecklistItem()
              }
            }}
          />
          <button
            type="button"
            onClick={addChecklistItem}
            className="px-3 py-2 rounded-r-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </AccordionSection>
      <AccordionSection
        title="Attachments"
        id="attachments"
        icon={
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-4 w-4 text-[var(--text-on-accent)]"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a1 1 0 112 0v4a7 7 0 11-14 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z"
              clipRule="evenodd"
            />
          </svg>
        }
      >
        <div className="space-y-3 mb-4">
          {formData.attachments.map((attachment, index) => (
            <div
              key={index}
              className="flex items-center p-3 bg-[var(--bg-tertiary)] border border-[var(--border-light)] rounded-[var(--radius-lg)]"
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
              <span className="flex-grow">{attachment.name}</span>
              <button
                type="button"
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    attachments: prev.attachments.filter((_, i) => i !== index),
                  }))
                }}
                className="ml-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
          ))}
        </div>
        <div className="mt-2">
          <input
            type="file"
            id="attachments"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files)
              setFormData((prev) => ({
                ...prev,
                attachments: [
                  ...prev.attachments,
                  ...files.map((file) => ({
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    url: URL.createObjectURL(file),
                  })),
                ],
              }))
              e.target.value = ''
            }}
            multiple
          />
          <label
            htmlFor="attachments"
            className="flex items-center justify-center w-full p-4 border-2 border-dashed border-[var(--border-light)] rounded-[var(--radius-lg)] cursor-pointer hover:bg-[var(--bg-tertiary)] transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5 mr-2 text-[var(--bg-accent)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M8 4a3 3 0 00-3 3v4a5 5 0 0010 0V7a1 1 0 112 0v4a7 7 0 11-14 0V7a5 5 0 0110 0v4a3 3 0 11-6 0V7a1 1 0 012 0v4a1 1 0 102 0V7a3 3 0 00-3-3z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-[var(--text-secondary)]">
              Add attachments
            </span>
          </label>
        </div>
      </AccordionSection>
      <div className="flex justify-end space-x-4 pt-4 border-t border-[var(--border-light)]">
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-2.5 border border-[var(--border-light)] rounded-[var(--radius-lg)] shadow-[var(--shadow-sm)] hover:bg-[var(--bg-tertiary)] transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-6 py-2.5 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all flex items-center space-x-2"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
              clipRule="evenodd"
            />
          </svg>
          <span>{task ? 'Update Task' : 'Create Task'}</span>
        </button>
      </div>
    </form>
  )
}

export default TaskForm

import { useState, useEffect } from 'react'
import { MentionsInput, Mention } from 'react-mentions'
import UserService from '../../services/userService'

const EventForm = ({ mode, initialData, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    location: '',
    isAllDay: false,
    type: 'default',
  })
  const [users, setUsers] = useState([])
  const [markupDescription, setMarkupDescription] = useState('')
  const [plainDescription, setPlainDescription] = useState('')
  const [participantIds, setParticipantIds] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    setIsLoading(true)
    UserService.getUsers()
      .then((response) => {
        setUsers(response)
        setIsLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load users:', err)
        setIsLoading(false)
      })
  }, [])

  useEffect(() => {
    if (initialData && mode === 'edit') {
      const attendees = initialData.Attendees || []
      const mentionStrings = attendees.map(
        (attendee) => `[@${attendee.fullName}](${attendee.id})`
      )
      const initialMarkup =
        mentionStrings.join(' ') + ' ' + (initialData.description || '')
      const initialPlain =
        attendees.map((attendee) => attendee.fullName).join(' ') +
        ' ' +
        (initialData.description || '')

      setMarkupDescription(initialMarkup)
      setPlainDescription(initialPlain)
      setParticipantIds(attendees.map((attendee) => attendee.id))

      const startDate = new Date(initialData.startDate)
      const endDate = initialData.endDate ? new Date(initialData.endDate) : null

      setFormData({
        title: initialData.title || '',
        startDate: startDate.toISOString().split('T')[0],
        startTime: startDate.toTimeString().slice(0, 5),
        endDate: endDate ? endDate.toISOString().split('T')[0] : '',
        endTime: endDate ? endDate.toTimeString().slice(0, 5) : '',
        location: initialData.location || '',
        isAllDay: initialData.isAllDay || false,
        type: initialData.type || 'default',
      })
    }
  }, [initialData, mode])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleDescriptionChange = (
    event,
    newValue,
    newPlainTextValue,
    mentions
  ) => {
    setMarkupDescription(newValue)
    setPlainDescription(newPlainTextValue)
    setParticipantIds(mentions.map((mention) => mention.id))
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    const startDateTime = new Date(
      `${formData.startDate}T${formData.startTime || '00:00'}`
    )
    let endDateTime = null

    if (formData.endDate) {
      endDateTime = new Date(
        `${formData.endDate}T${formData.endTime || '00:00'}`
      )
      if (endDateTime < startDateTime) {
        alert('End date/time cannot be before start date/time.')
        return
      }
    }

    const eventData = {
      title: formData.title,
      description: plainDescription,
      startDate: startDateTime.toISOString(),
      endDate: endDateTime ? endDateTime.toISOString() : null,
      location: formData.location,
      allDay: formData.isAllDay,
      participantIds: participantIds,
      type: formData.type || 'default',
    }

    onSave(eventData)
  }

  const mentionsInputStyle = {
    control: {
      backgroundColor: 'var(--bg-tertiary)',
      fontSize: 14,
      fontWeight: 'normal',
      borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--border-light)',
      boxShadow: 'none',
      padding: '0.75rem',
      lineHeight: '1.5', 
      position: 'relative',
    },
    highlighter: {
      padding: '0.75rem', 
      lineHeight: '1.5',
      
    },
    input: {
      padding: '0.75rem', 
      color: 'var(--text-primary)',
      lineHeight: '1.5', 
      position: 'relative',
      zIndex: 1,
    },
    suggestions: {
      list: {
        backgroundColor: 'var(--bg-primary)',
        border: '1px solid var(--border-light)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-md)',
        fontSize: 14,
      },
      item: {
        padding: '8px 12px',
        borderBottom: '1px solid var(--border-light)',
        color: 'var(--text-primary)',
        '&focused': {
          backgroundColor: 'var(--bg-tertiary)',
        },
      },
    },
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 max-w-xl mx-auto bg-[var(--bg-primary)] rounded-[var(--radius-lg)] shadow-[var(--shadow-md)]"
    >
      <h2 className="text-xl font-bold mb-4 text-[var(--text-primary)]">
        {mode === 'create' ? 'Create New Event' : 'Edit Event'}
      </h2>

      {isLoading && (
        <div className="py-2 text-[var(--text-secondary)]">
          Loading users...
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-[var(--text-secondary)]"
          >
            Title
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-[var(--radius-lg)] border-[var(--border-light)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm focus:border-[var(--bg-accent)] focus:ring-[var(--bg-accent)] focus:ring-2"
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-[var(--text-secondary)]"
          >
            Description & Participants
          </label>
          <div className="mt-1">
            <p className="text-xs text-[var(--text-muted)] mb-2">
              Type '@' to mention participants
            </p>
            <MentionsInput
              value={markupDescription}
              onChange={handleDescriptionChange}
              className="mentions-input"
              style={mentionsInputStyle}
              placeholder="Type '@' to mention attendees"
              a11ySuggestionsListLabel="Suggested users"
            >
              <Mention
                trigger="@"
                data={users.map((user) => ({
                  id: user.id.toString(),
                  display: user.fullName,
                }))}
                displayTransform={(id, display) => `${display}`} 
                markup="@[__display__](__id__)" 
                appendSpaceOnAdd
                style={{
                  backgroundColor: 'var(--status-success-bg)',
                  color: 'var(--status-success-text)',
                  borderRadius: '6px',
                  padding: '2px 8px',
                  margin: '0 2px',
                  fontWeight: '500',
                  border: '1px solid var(--status-success-border, #c8e6c9)',
                }}
              />
            </MentionsInput>
          </div>
          {participantIds.length > 0 && (
            <div className="mt-2">
              <p className="text-xs text-[var(--text-muted)]">
                Selected participants:
              </p>
              <div className="flex flex-wrap gap-1 mt-1">
                {participantIds.map((id) => {
                  const user = users.find(
                    (u) => u.id.toString() === id.toString()
                  )
                  return user ? (
                    <span
                      key={id}
                      className="inline-block px-2 py-1 text-xs rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-text)]"
                    >
                      {user.fullName}
                    </span>
                  ) : null
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="isAllDay"
            name="isAllDay"
            checked={formData.isAllDay}
            onChange={handleChange}
            className="h-4 w-4 rounded border-[var(--border-light)] text-[var(--bg-accent)] focus:ring-[var(--bg-accent)]"
          />
          <label
            htmlFor="isAllDay"
            className="ml-2 block text-sm text-[var(--text-secondary)]"
          >
            All day event
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="startDate"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              Start Date
            </label>
            <input
              type="date"
              id="startDate"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              required
              className="mt-1 block w-full rounded-[var(--radius-lg)] border-[var(--border-light)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm focus:border-[var(--bg-accent)] focus:ring-[var(--bg-accent)] focus:ring-2"
            />
          </div>

          {!formData.isAllDay && (
            <div>
              <label
                htmlFor="startTime"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Start Time
              </label>
              <input
                type="time"
                id="startTime"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                className="mt-1 block w-full rounded-[var(--radius-lg)] border-[var(--border-light)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm focus:border-[var(--bg-accent)] focus:ring-[var(--bg-accent)] focus:ring-2"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="endDate"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              End Date
            </label>
            <input
              type="date"
              id="endDate"
              name="endDate"
              value={formData.endDate}
              onChange={handleChange}
              className="mt-1 block w-full rounded-[var(--radius-lg)] border-[var(--border-light)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm focus:border-[var(--bg-accent)] focus:ring-[var(--bg-accent)] focus:ring-2"
            />
          </div>

          {!formData.isAllDay && formData.endDate && (
            <div>
              <label
                htmlFor="endTime"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                End Time
              </label>
              <input
                type="time"
                id="endTime"
                name="endTime"
                value={formData.endTime}
                onChange={handleChange}
                className="mt-1 block w-full rounded-[var(--radius-lg)] border-[var(--border-light)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm focus:border-[var(--bg-accent)] focus:ring-[var(--bg-accent)] focus:ring-2"
              />
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="location"
            className="block text-sm font-medium text-[var(--text-secondary)]"
          >
            Location
          </label>
          <input
            type="text"
            id="location"
            name="location"
            value={formData.location}
            onChange={handleChange}
            className="mt-1 block w-full rounded-[var(--radius-lg)] border-[var(--border-light)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm focus:border-[var(--bg-accent)] focus:ring-[var(--bg-accent)] focus:ring-2"
          />
        </div>

        <div>
          <label
            htmlFor="type"
            className="block text-sm font-medium text-[var(--text-secondary)]"
          >
            Event Type
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className="mt-1 block w-full rounded-[var(--radius-lg)] border-[var(--border-light)] bg-[var(--bg-tertiary)] text-[var(--text-primary)] shadow-sm focus:border-[var(--bg-accent)] focus:ring-[var(--bg-accent)] focus:ring-2"
          >
            <option value="default">Default</option>
            <option value="meeting">Meeting</option>
            <option value="training">Training</option>
            <option value="holiday">Holiday</option>
            <option value="public">Public</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-[var(--border-medium)] rounded-[var(--radius-lg)] hover:bg-[var(--bg-tertiary)] transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 bg-[var(--bg-accent)] text-[var(--text-on-accent)] rounded-[var(--radius-lg)] hover:bg-[var(--button-primary-hover)] transition-colors"
        >
          {mode === 'create' ? 'Create Event' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}

export default EventForm

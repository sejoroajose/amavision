import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Calendar from '../components/calendar/Calendar'
import EventDetails from '../components/calendar/EventDetails'
import EventForm from '../components/calendar/EventForm'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import Loading from '../components/common/Loading'
import useAuth from '../hooks/useAuth'
import calendarService from '../services/calendarService'
import { useToast } from '../components/common/Toast'

const CalendarPage = () => {
  const { user } = useAuth()
  const [events, setEvents] = useState([])
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showEventForm, setShowEventForm] = useState(false)
  const [formMode, setFormMode] = useState('create')
  const toast = useToast()

  // Add window size state to track screen width for responsive design
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1024
  )

  // Update window width on resize
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth)
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize)
      return () => window.removeEventListener('resize', handleResize)
    }
  }, [])

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setIsLoading(true)

        try {
          const data = await calendarService.getUserEvents(user.id)
          setEvents(data)
          return
        } catch (err) {
          console.warn(
            'Regular getUserEvents failed, trying alternative method'
          )
        }

        try {
          const eventsAsCreator = await calendarService.getEvents({
            createdBy: user.id,
          })

          setEvents(eventsAsCreator)
        } catch (fallbackErr) {
          console.error('Fallback approach also failed:', fallbackErr)
          toast.error(
            'Unable to load your calendar events. Please try again later.'
          )
          setEvents([])
        }
      } catch (err) {
        console.error('Failed to load calendar events:', err)
        toast.error('Unable to load calendar events')
        setEvents([])
      } finally {
        setIsLoading(false)
      }
    }

    if (user?.id) {
      fetchEvents()
    }

    const refreshInterval = setInterval(() => {
      if (user?.id) {
        fetchEvents()
      }
    }, 3000)

    return () => clearInterval(refreshInterval)
  }, [user?.id])

  const handleEventClick = (event) => {
    setSelectedEvent(event)
  }

  const handleCloseDetails = () => {
    setSelectedEvent(null)
  }

  const handleCreateEvent = () => {
    setFormMode('create')
    setSelectedEvent(null)
    setShowEventForm(true)
  }

  const handleEditEvent = (event) => {
    setFormMode('edit')
    setSelectedEvent(event)
    setShowEventForm(true)
  }

  const handleDeleteEvent = async (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      try {
        await calendarService.deleteEvent(eventId)
        setEvents(events.filter((event) => event.id !== eventId))
        setSelectedEvent(null)
        toast.success('Event deleted successfully')
      } catch (err) {
        toast.error('Failed to delete event')
        console.error(err)
      }
    }
  }

  const handleSaveEvent = async (eventData) => {
    try {
      setIsLoading(true)

      let savedEvent
      if (formMode === 'create') {
        savedEvent = await calendarService.createEvent({
          ...eventData,
          userId: user.id,
        })
        setEvents([...events, savedEvent])
        toast.success('Event created successfully')
      } else {
        savedEvent = await calendarService.updateEvent(
          selectedEvent.id,
          eventData
        )
        setEvents(events.map((e) => (e.id === savedEvent.id ? savedEvent : e)))
        toast.success('Event updated successfully')
      }

      setShowEventForm(false)
      setSelectedEvent(null)
    } catch (err) {
      toast.error(`Failed to ${formMode} event`)
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const getUpcomingEvents = () => {
    const now = new Date()
    return events
      .filter((event) => new Date(event.startDate) >= now)
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
      .slice(0, 5)
  }

  if (isLoading && events.length === 0) {
    return <Loading />
  }

  // For small screens, show upcoming events at the top
  const isMobile = windowWidth < 768

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-full"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold mb-2 sm:mb-0">Calendar</h1>
        <Button onClick={handleCreateEvent}>
          <span className="flex items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 mr-1"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                clipRule="evenodd"
              />
            </svg>
            Create Event
          </span>
        </Button>
      </div>

      {/* For mobile: upcoming events first, then calendar */}
      {isMobile && (
        <div className="mb-4">
          <Card>
            <h2 className="text-lg font-semibold mb-3">Upcoming Events</h2>
            {getUpcomingEvents().length > 0 ? (
              <ul className="space-y-2">
                {getUpcomingEvents().map((event) => (
                  <li
                    key={event.id}
                    className="p-2 border rounded hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                    onClick={() => handleEventClick(event)}
                  >
                    <p className="font-medium text-sm">{event.title}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {new Date(event.startDate).toLocaleDateString()} at{' '}
                      {new Date(event.startDate).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 text-sm">No upcoming events</p>
            )}
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="lg:col-span-3">
          <Card className="overflow-hidden">
            <Calendar events={events} onEventClick={handleEventClick} />
          </Card>
        </div>

        {/* Hide on mobile (already shown at top) */}
        {!isMobile && (
          <div className="lg:col-span-1">
            <Card>
              <h2 className="text-lg font-semibold mb-4">Upcoming Events</h2>
              {getUpcomingEvents().length > 0 ? (
                <ul className="space-y-3">
                  {getUpcomingEvents().map((event) => (
                    <li
                      key={event.id}
                      className="p-3 border rounded hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                      onClick={() => handleEventClick(event)}
                    >
                      <p className="font-medium">{event.title}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(event.startDate).toLocaleDateString()} at{' '}
                        {new Date(event.startDate).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500">No upcoming events</p>
              )}
            </Card>
          </div>
        )}
      </div>

      {selectedEvent && (
        <Modal
          isOpen={!!selectedEvent}
          onClose={handleCloseDetails}
          size={windowWidth < 640 ? 'full' : 'lg'} // Full-screen modal on small devices
        >
          <EventDetails
            event={selectedEvent}
            onEdit={() => handleEditEvent(selectedEvent)}
            onDelete={() => handleDeleteEvent(selectedEvent.id)}
            onClose={handleCloseDetails}
          />
        </Modal>
      )}

      {showEventForm && (
        <Modal
          isOpen={showEventForm}
          onClose={() => setShowEventForm(false)}
          size={windowWidth < 640 ? 'full' : 'xl'} // Full-screen modal on small devices
        >
          <EventForm
            mode={formMode}
            initialData={formMode === 'edit' ? selectedEvent : null}
            onSave={handleSaveEvent}
            onCancel={() => setShowEventForm(false)}
          />
        </Modal>
      )}
    </motion.div>
  )
}

export default CalendarPage

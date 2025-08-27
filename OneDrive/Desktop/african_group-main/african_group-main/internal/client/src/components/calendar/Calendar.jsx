import { useState, useEffect } from 'react'
import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar'
import moment from 'moment'
import 'react-big-calendar/lib/css/react-big-calendar.css'

const localizer = momentLocalizer(moment)

const Calendar = ({ events, onEventClick }) => {
  const [calendarEvents, setCalendarEvents] = useState([])
  const [currentView, setCurrentView] = useState('month')
  // Add window size state to track screen width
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

  // Set default view based on screen size
  useEffect(() => {
    if (windowWidth < 640) {
      setCurrentView('agenda')
    } else if (windowWidth < 768) {
      setCurrentView('day')
    } else {
      setCurrentView('month')
    }
  }, [])

  useEffect(() => {
    if (events && events.length > 0) {
      const formattedEvents = events.map((event) => ({
        id: event.id,
        title: event.title,
        start: new Date(event.startDate),
        end: event.endDate
          ? new Date(event.endDate)
          : new Date(event.startDate),
        allDay: event.isAllDay,
        resource: event,
      }))
      setCalendarEvents(formattedEvents)
    } else {
      setCalendarEvents([])
    }
  }, [events])

  const eventStyleGetter = (event) => {
    let backgroundColor = 'var(--bg-accent)'
    let borderColor = 'var(--bg-accent)'

    const currentUserId = localStorage.getItem('userId')
    const isAttendee = event.resource?.Attendees?.some(
      (attendee) => attendee.id.toString() === currentUserId
    )
    const isCreator =
      event.resource?.createdBy === parseInt(currentUserId) ||
      event.resource?.Creator?.id === parseInt(currentUserId)

    if (isCreator) {
      backgroundColor = 'var(--bg-accent)'
      borderColor = 'var(--status-error-border)'
    } else if (isAttendee) {
      backgroundColor = 'var(--bg-accent)'
      borderColor = 'var(--status-success-border)'
    }

    return {
      style: {
        backgroundColor,
        borderColor,
        color: 'var(--text-on-accent)',
        borderRadius: 'var(--radius-md)',
        opacity: 0.9,
        border: 'none',
        display: 'block',
        fontWeight: '500',
        fontSize: windowWidth < 640 ? '0.75rem' : '0.85rem', // Smaller font on mobile
        padding: windowWidth < 640 ? '0.15rem 0.3rem' : '0.25rem 0.5rem', // Smaller padding on mobile
        boxShadow: 'var(--shadow-sm)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      },
    }
  }

  const CustomToolbar = (toolbar) => {
    const isMobile = windowWidth < 640

    const goToBack = () => {
      toolbar.onNavigate('PREV')
    }

    const goToNext = () => {
      toolbar.onNavigate('NEXT')
    }

    const goToToday = () => {
      toolbar.onNavigate('TODAY')
    }

    return (
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 p-2 sm:p-3 border-b border-[var(--border-medium)] rounded-t-[var(--radius-xl)] bg-[var(--table-header-bg)] text-[var(--text-primary)]">
        {/* Top section with navigation controls and title */}
        <div className="w-full sm:w-auto flex justify-between sm:justify-start items-center mb-2 sm:mb-0">
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button
              onClick={goToBack}
              className="p-1 sm:p-2 rounded-[var(--radius-lg)] hover:bg-[var(--bg-tertiary)] transition-all flex items-center justify-center"
              aria-label="Previous"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 sm:h-5 sm:w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
            <button
              onClick={goToToday}
              className="px-2 py-1 sm:px-4 sm:py-2 rounded-[var(--radius-lg)] text-xs sm:text-sm font-medium flex items-center space-x-1 sm:space-x-2 bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)]"
              aria-label="Today"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-3 w-3 sm:h-4 sm:w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" />
              </svg>
              <span>Today</span>
            </button>
            <button
              onClick={goToNext}
              className="p-1 sm:p-2 rounded-[var(--radius-lg)] hover:bg-[var(--bg-tertiary)] transition-all flex items-center justify-center"
              aria-label="Next"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 sm:h-5 sm:w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
          <div className="text-base sm:text-lg font-semibold text-[var(--text-primary)] sm:hidden">
            {isMobile ? toolbar.label.split(' ').slice(-1) : toolbar.label}
          </div>
        </div>

        {/* Hidden on mobile, visible on larger screens */}
        <div className="hidden sm:block text-lg font-semibold text-[var(--text-primary)]">
          {toolbar.label}
        </div>

        {/* Bottom section with view controls */}
        <div className="w-full sm:w-auto flex overflow-x-auto no-scrollbar py-1 space-x-1">
          <button
            onClick={() => toolbar.onView('month')}
            className={`px-2 py-1 sm:px-3 sm:py-1 rounded-[var(--radius-lg)] text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
              toolbar.view === 'month'
                ? 'bg-[var(--bg-accent)] text-[var(--text-on-accent)]'
                : 'hover:bg-[var(--bg-tertiary)]'
            }`}
          >
            Month
          </button>
          <button
            onClick={() => toolbar.onView('week')}
            className={`px-2 py-1 sm:px-3 sm:py-1 rounded-[var(--radius-lg)] text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
              toolbar.view === 'week'
                ? 'bg-[var(--bg-accent)] text-[var(--text-on-accent)]'
                : 'hover:bg-[var(--bg-tertiary)]'
            }`}
          >
            Week
          </button>
          <button
            onClick={() => toolbar.onView('day')}
            className={`px-2 py-1 sm:px-3 sm:py-1 rounded-[var(--radius-lg)] text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
              toolbar.view === 'day'
                ? 'bg-[var(--bg-accent)] text-[var(--text-on-accent)]'
                : 'hover:bg-[var(--bg-tertiary)]'
            }`}
          >
            Day
          </button>
          <button
            onClick={() => toolbar.onView('agenda')}
            className={`px-2 py-1 sm:px-3 sm:py-1 rounded-[var(--radius-lg)] text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
              toolbar.view === 'agenda'
                ? 'bg-[var(--bg-accent)] text-[var(--text-on-accent)]'
                : 'hover:bg-[var(--bg-tertiary)]'
            }`}
          >
            Agenda
          </button>
        </div>
      </div>
    )
  }

  // Calculate responsive calendar height
  const getCalendarHeight = () => {
    if (windowWidth < 480) return 400
    if (windowWidth < 768) return 500
    if (windowWidth < 1024) return 600
    return 700
  }

  return (
    <div className="h-full">
      <style jsx>{`
        :global(.rbc-calendar) {
          font-family: var(--font-body);
          border-radius: var(--radius-lg);
          overflow: hidden;
          color: var(--text-primary);
          background-color: var(--bg-primary);
          transition: all 0.3s var(--ease-smooth);
          box-shadow: var(--shadow-md);
        }

        :global(.rbc-header) {
          background: var(--table-header-bg);
          color: var(--text-secondary);
          padding: 0.5rem 0;
          font-weight: 500;
          text-transform: uppercase;
          font-size: 0.65rem;
          letter-spacing: 0.03em;
          border-bottom: 1px solid var(--border-light);
        }

        @media (min-width: 640px) {
          :global(.rbc-header) {
            padding: 0.75rem 0;
            font-size: 0.75rem;
            letter-spacing: 0.05em;
          }
        }

        :global(.rbc-month-view, .rbc-time-view) {
          border: 1px solid var(--border-light);
          border-radius: 0 0 var(--radius-lg) var(--radius-lg);
        }

        :global(.rbc-day-bg) {
          transition: background-color 0.2s var(--ease-smooth);
        }

        :global(.rbc-today) {
          background-color: var(--status-info-bg);
        }

        :global(.rbc-off-range-bg) {
          background-color: var(--bg-tertiary);
        }

        :global(.rbc-event) {
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-sm);
          transition: transform 0.2s var(--ease-smooth),
            box-shadow 0.2s var(--ease-smooth);
        }

        :global(.rbc-event:hover) {
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }

        :global(.rbc-time-content) {
          border-top: 1px solid var(--border-light);
        }

        :global(.rbc-time-header-content) {
          border-left: 1px solid var(--border-light);
        }

        :global(.rbc-timeslot-group) {
          border-bottom: 1px solid var(--border-light);
        }

        :global(.rbc-time-view .rbc-header) {
          border-bottom: 1px solid var(--border-light);
        }

        :global(.rbc-btn-group) {
          display: flex;
          gap: 4px;
        }

        :global(.rbc-btn-group button) {
          color: var(--text-primary);
          border: 1px solid var(--border-medium);
          border-radius: var(--radius-md);
          transition: all 0.2s var(--ease-smooth);
        }

        :global(.rbc-btn-group button:hover:not(.rbc-active)) {
          background-color: var(--bg-tertiary);
        }

        :global(.rbc-btn-group button.rbc-active) {
          background-color: var(--bg-accent);
          color: var(--text-on-accent);
          border-color: var(--bg-accent);
        }

        :global(.rbc-agenda-view table.rbc-agenda-table) {
          border: 1px solid var(--border-light);
          border-radius: var(--radius-md);
          overflow: hidden;
        }

        :global(.rbc-agenda-view table.rbc-agenda-table thead > tr > th) {
          background-color: var(--table-header-bg);
          color: var(--text-secondary);
          padding: 0.5rem;
          border-bottom: 1px solid var(--border-light);
          font-size: 0.75rem;
        }

        @media (min-width: 640px) {
          :global(.rbc-agenda-view table.rbc-agenda-table thead > tr > th) {
            padding: 0.75rem;
            font-size: 0.875rem;
          }
        }

        :global(.rbc-agenda-view table.rbc-agenda-table tbody > tr > td) {
          padding: 0.5rem;
          border-bottom: 1px solid var(--border-light);
          font-size: 0.75rem;
        }

        @media (min-width: 640px) {
          :global(.rbc-agenda-view table.rbc-agenda-table tbody > tr > td) {
            padding: 0.75rem;
            font-size: 0.875rem;
          }
        }

        :global(.rbc-agenda-view table.rbc-agenda-table tbody > tr:hover) {
          background-color: var(--table-row-hover);
        }

        :global(.rbc-date-cell) {
          padding: 0.25rem;
          text-align: right;
          font-size: 0.75rem;
        }

        @media (min-width: 640px) {
          :global(.rbc-date-cell) {
            padding: 0.5rem;
            font-size: 0.875rem;
          }
        }

        :global(.rbc-date-cell.rbc-now) {
          font-weight: bold;
        }

        :global(.rbc-date-cell > a) {
          display: inline-block;
          padding: 0.15rem 0.3rem;
          border-radius: 50%;
          color: var(--text-primary);
        }

        @media (min-width: 640px) {
          :global(.rbc-date-cell > a) {
            padding: 0.25rem 0.5rem;
          }
        }

        :global(.rbc-date-cell.rbc-now > a) {
          background-color: var(--bg-accent);
          color: var(--text-on-accent);
        }

        :global(.rbc-month-row) {
          border-bottom: 1px solid var(--border-light);
        }

        :global(.rbc-day-bg + .rbc-day-bg) {
          border-left: 1px solid var(--border-light);
        }

        /* Mobile optimizations */
        @media (max-width: 639px) {
          :global(.rbc-toolbar) {
            flex-direction: column;
            align-items: flex-start;
          }

          :global(.rbc-toolbar .rbc-toolbar-label) {
            margin: 0.5rem 0;
          }

          :global(.rbc-month-view .rbc-header span) {
            font-size: 0.6rem;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 32px;
          }

          :global(.rbc-agenda-table td:first-child) {
            max-width: 80px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          :global(.rbc-agenda-table td:nth-child(2)) {
            max-width: 60px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          :global(.rbc-row-content) {
            max-height: 60px;
          }
        }

        /* Hide scrollbar but allow scrolling */
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <BigCalendar
        localizer={localizer}
        events={calendarEvents}
        startAccessor="start"
        endAccessor="end"
        style={{ height: getCalendarHeight() }}
        onSelectEvent={(event) => onEventClick(event.resource)}
        eventPropGetter={eventStyleGetter}
        views={['month', 'week', 'day', 'agenda']}
        view={currentView}
        onView={(newView) => {
          setCurrentView(newView)
        }}
        components={{
          toolbar: CustomToolbar,
        }}
        messages={{
          previous: 'Prev',
          next: 'Next',
          today: 'Today',
          month: 'Month',
          week: 'Week',
          day: 'Day',
          agenda: 'Agenda',
          showMore: (count) => `+${count} more`,
        }}
        // Default to day or agenda view on mobile
        defaultView={windowWidth < 640 ? 'agenda' : 'month'}
      />
    </div>
  )
}

export default Calendar

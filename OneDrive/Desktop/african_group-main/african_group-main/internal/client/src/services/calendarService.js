import api from './api'

class CalendarService {
  getCurrentUserId() {
    const authData = JSON.parse(localStorage.getItem('attendance-auth') || '{}')
    if (authData.user?.id) return authData.user.id

    const userCreds = JSON.parse(
      localStorage.getItem('user-credentials') || '{}'
    )
    if (userCreds.user?.id) return userCreds.user.id

    const userId = localStorage.getItem('userId')
    if (userId) return userId

    const token = localStorage.getItem('token')
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        return payload.sub || payload.userId || payload.id
      } catch (e) {
        console.error('Failed to decode token:', e)
      }
    }

    return null
  }

  async createEvent(eventData) {
    try {
      const adjustedData = {
        ...eventData,
        isAllDay:
          eventData.allDay !== undefined
            ? eventData.allDay
            : eventData.isAllDay,
      }
      const response = await api.post('/calendar', adjustedData)
      return response
    } catch (error) {
      console.error('Error creating event:', error)
      throw error
    }
  }

  async getEvents(params = {}) {
    try {
      return await api.get('/calendar', params)
    } catch (error) {
      console.error('Error getting events:', error)
      throw error
    }
  }

  async getUserEvents(userId, params = {}) {
    try {
      return await api.get(`/calendar/user/${userId}`, params)
    } catch (error) {
      console.error('Error getting user events:', error)
      throw error
    }
  }

  async updateEvent(eventId, eventData) {
    try {
      const data = {
        ...eventData,
        allDay: eventData.allDay,
      }
      return await api.put(`/calendar/${eventId}`, data)
    } catch (error) {
      console.error('Error updating event:', error)
      throw error
    }
  }

  async deleteEvent(eventId) {
    try {
      return await api.delete(`/calendar/${eventId}`)
    } catch (error) {
      console.error('Error deleting event:', error)
      throw error
    }
  }

  async addAttendee(eventId, attendeeData) {
    try {
      return await api.post(`/calendar/${eventId}/attendees`, attendeeData)
    } catch (error) {
      console.error('Error adding attendee:', error)
      throw error
    }
  }

  async removeAttendee(eventId, userId) {
    try {
      return await api.delete(`/calendar/${eventId}/attendees/${userId}`)
    } catch (error) {
      console.error('Error removing attendee:', error)
      throw error
    }
  }

  async respondToEvent(eventId, responseData) {
    try {
      return await api.put(`/calendar/attendees/${eventId}`, responseData)
    } catch (error) {
      console.error('Error responding to event:', error)
      throw error
    }
  }

  async getEventsByDateRange(startDate, endDate, params = {}) {
    try {
      return await api.get('/calendar', {
        ...params,
        startDate,
        endDate,
      })
    } catch (error) {
      console.error('Error getting events by date range:', error)
      throw error
    }
  }

  // FIXED: Use new backend route that gets user from token
  async getUpcomingEvents(limit = 5) {
    try {
      console.log('Getting upcoming events for current user via token')
      const response = await api.get('/calendar/current-user', {
        upcoming: true,
        limit,
      })

      return Array.isArray(response) ? response : response.data || []
    } catch (error) {
      console.error('Error getting upcoming events:', error)
      return []
    }
  }

  async getCurrentUserEvents(params = {}) {
    try {
      const userId = this.getCurrentUserId()
      if (!userId) throw new Error('User ID not found')

      return await this.getUserEvents(userId, params)
    } catch (error) {
      console.error('Error getting current user events:', error)
      throw error
    }
  }
}

export default new CalendarService()

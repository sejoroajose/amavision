import { Op } from 'sequelize'
import { CalendarEvent } from '../models/index.js'
import User from '../models/User.js'
import Department from '../models/Department.js'
import { sendNotificationToUser } from './notification.controller.js'

export const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      startDate,
      endDate,
      allDay, 
      isAllDay, 
      type,
      participantIds: rawParticipantIds,
      departmentId,
    } = req.body

    const participantIds = Array.isArray(rawParticipantIds)
      ? rawParticipantIds
      : []

    const event = await CalendarEvent.create({
      title,
      description,
      startDate,
      endDate,
      isAllDay: allDay !== undefined ? allDay : isAllDay,
      type,
      createdBy: req.user.id,
      departmentId,
    })

    if (participantIds && participantIds.length > 0) {
      const users = await User.findAll({
        where: {
          id: {
            [Op.in]: participantIds,
          },
        },
      })

      await event.addAttendees(users)
      
       for (const userId of participantIds) {
        if (userId !== req.user.id) { // Don't notify the creator
          await sendNotificationToUser(userId, {
            type: 'event_invitation',
            title: 'New Event Invitation',
            message: `You've been invited to "${title}" on ${new Date(startDate).toLocaleDateString()}`,
            data: { 
              eventId: event.id,
              startDate: startDate,
              endDate: endDate
            }
          });
        }
      }
    }

    // If department event, notify department members
    if (departmentId && type === 'department') {
      const departmentUsers = await User.findAll({
        where: { departmentId: departmentId }
      });
      
      for (const user of departmentUsers) {
        if (user.id !== req.user.id && !participantIds.includes(user.id)) {
          await sendNotificationToUser(user.id, {
            type: 'department_event',
            title: 'New Department Event',
            message: `A new event "${title}" was added to your department calendar`,
            data: { 
              eventId: event.id,
              startDate: startDate 
            }
          });
        }
      }
    }

    const createdEvent = await CalendarEvent.findByPk(event.id, {
      include: [
        {
          model: User,
          as: 'Creator',
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'Attendees',
          attributes: ['id', 'fullName', 'email'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
    })

    res.status(201).json(createdEvent)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getEvents = async (req, res) => {
  try {
    const { startDate, endDate, type, departmentId } = req.query

    const whereCondition = {}

    if (type) whereCondition.type = type
    if (departmentId) whereCondition.departmentId = departmentId

    if (startDate && endDate) {
      whereCondition[Op.or] = [
        {
          startDate: {
            [Op.between]: [new Date(startDate), new Date(endDate)],
          },
        },
        {
          endDate: {
            [Op.between]: [new Date(startDate), new Date(endDate)],
          },
        },
        {
          [Op.and]: [
            {
              startDate: {
                [Op.lte]: new Date(startDate),
              },
            },
            {
              endDate: {
                [Op.gte]: new Date(endDate),
              },
            },
          ],
        },
      ]
    }

    const events = await CalendarEvent.findAll({
      where: whereCondition,
      include: [
        {
          model: User,
          as: 'Creator', 
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'Attendees', 
          attributes: ['id', 'fullName', 'email'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
      order: [['startDate', 'ASC']],
    })

    const filteredEvents = events.filter((event) => {
      if (req.user.role === 'admin') return true

      if (event.createdBy === req.user.id) return true

      if (
        event.Attendees.some((attendee) => attendee.id === req.user.id) 
      )
        return true

      if (event.departmentId === req.user.departmentId) return true

      if (event.type === 'public') return true

      return false
    })

    res.status(200).json(filteredEvents)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const updateEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      startDate,
      endDate,
      allDay,
      type,
      participantIds,
      departmentId,
    } = req.body

    const event = await CalendarEvent.findByPk(req.params.id)

    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }

    if (req.user.role !== 'admin' && event.createdBy !== req.user.id) {
      return res
        .status(403)
        .json({ message: 'Not authorized to update this event' })
    }

    await event.update({
      title: title || event.title,
      description: description || event.description,
      startDate: startDate || event.startDate,
      endDate: endDate || event.endDate,
      isAllDay: allDay !== undefined ? allDay : event.isAllDay, 
      type: type || event.type,
      departmentId: departmentId || event.departmentId,
    })

    if (participantIds) {
      const users = await User.findAll({
        where: {
          id: {
            [Op.in]: participantIds,
          },
        },
      })

      await event.setAttendees(users) 
    }

    const updatedEvent = await CalendarEvent.findByPk(event.id, {
      include: [
        {
          model: User,
          as: 'Creator', 
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'Attendees', 
          attributes: ['id', 'fullName', 'email'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
    })

    res.status(200).json(updatedEvent)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const deleteEvent = async (req, res) => {
  try {
    const event = await CalendarEvent.findByPk(req.params.id)

    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }

    if (req.user.role !== 'admin' && event.createdBy !== req.user.id) {
      return res
        .status(403)
        .json({ message: 'Not authorized to delete this event' })
    }

    await event.destroy()

    res.status(200).json({ message: 'Event deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getEventById = async (req, res) => {
  try {
    const event = await CalendarEvent.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'Creator',
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'Attendees',
          attributes: ['id', 'fullName', 'email'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
    })

    if (!event) {
      return res.status(404).json({ message: 'Event not found' })
    }

    res.status(200).json(event)
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const addAttendee = async (req, res) => {
  try {
    const event = await CalendarEvent.findByPk(req.params.id)

    if (!event) return res.status(404).json({ message: 'Event not found' })

    const { userId } = req.body

    const user = await User.findByPk(userId)

    if (!user) return res.status(404).json({ message: 'User not found' })

    await event.addAttendee(user) 

    await sendNotificationToUser(userId, {
      type: 'event_invitation',
      title: 'New Event Invitation',
      message: `You've been added to the event "${event.title}" on ${new Date(
        event.startDate
      ).toLocaleDateString()}`,
      data: {
        eventId: event.id,
        startDate: event.startDate,
        endDate: event.endDate,
      },
    })

    res.status(200).json({ message: 'Attendee added successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const removeAttendee = async (req, res) => {
  try {
    const event = await CalendarEvent.findByPk(req.params.id)

    if (!event) return res.status(404).json({ message: 'Event not found' })

    const user = await User.findByPk(req.params.userId)

    if (!user) return res.status(404).json({ message: 'User not found' })

    await event.removeAttendee(user)

    res.status(200).json({ message: 'Attendee removed successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const respondToEvent = async (req, res) => {
  try {
    const { eventId } = req.params
    const { status } = req.body

    const event = await CalendarEvent.findByPk(eventId)

    if (!event) return res.status(404).json({ message: 'Event not found' })

    const user = await User.findByPk(req.user.id)

    if (!user) return res.status(404).json({ message: 'User not found' })

    await event.addAttendee(user, { through: { status } }) 

    res.status(200).json({ message: `Response '${status}' recorded` })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}

export const getUserEvents = async (req, res) => {
  try {
    const userId = req.params.userId

    const createdEvents = await CalendarEvent.findAll({
      where: { createdBy: userId },
      include: [
        {
          model: User,
          as: 'Creator', 
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
    })

    const attendingEvents = await CalendarEvent.findAll({
      include: [
        {
          model: User,
          as: 'Attendees', 
          where: { id: userId },
          attributes: ['id', 'fullName', 'email'],
          through: { attributes: [] },
        },
        {
          model: User,
          as: 'Creator', 
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
    })

    const allEventIds = new Set()
    const combinedEvents = []

    ;[...createdEvents, ...attendingEvents].forEach((event) => {
      if (!allEventIds.has(event.id)) {
        allEventIds.add(event.id)
        combinedEvents.push(event)
      }
    })

    combinedEvents.sort((a, b) => new Date(a.startDate) - new Date(b.startDate))

    res.status(200).json(combinedEvents)
  } catch (error) {
    console.error('Error in getUserEvents:', error)
    res.status(500).json({ message: 'Server error', error: error.message })
  }
}


export const getCurrentUserEvents = async (req, res) => {
  try {
    console.log('getCurrentUserEvents called for user:', req.user.id)

    const { upcoming, limit } = req.query

    let whereCondition = {}

    // If requesting upcoming events
    if (upcoming === 'true') {
      whereCondition.startDate = {
        [Op.gte]: new Date(),
      }
    }

    const events = await CalendarEvent.findAll({
      where: whereCondition,
      include: [
        {
          model: User,
          as: 'Creator',
          attributes: ['id', 'fullName', 'email'],
        },
        {
          model: User,
          as: 'Attendees',
          attributes: ['id', 'fullName', 'email'],
          through: { attributes: [] },
        },
        {
          model: Department,
          attributes: ['id', 'name'],
        },
      ],
      order: [['startDate', 'ASC']],
      limit: limit ? parseInt(limit) : undefined,
    })

    // Filter events user can see
    const filteredEvents = events.filter((event) => {
      if (req.user.role === 'admin') return true
      if (event.createdBy === req.user.id) return true
      if (event.Attendees.some((attendee) => attendee.id === req.user.id))
        return true
      if (event.departmentId === req.user.departmentId) return true
      if (event.type === 'public') return true
      return false
    })

    console.log(`Retrieved ${filteredEvents.length} events for current user`)
    res.status(200).json(filteredEvents)
  } catch (error) {
    console.error('Error in getCurrentUserEvents:', error)
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    })
  }
}
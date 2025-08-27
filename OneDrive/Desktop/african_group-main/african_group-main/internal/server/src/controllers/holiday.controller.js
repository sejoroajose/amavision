import { Holiday } from '../models/index.js'
import asyncHandler from 'express-async-handler'
import { Op } from 'sequelize'

const holidayController = {
  // Get all holidays
  getHolidays: asyncHandler(async (req, res) => {
    const { year, month } = req.query
    let where = {}

    if (year) {
      const startDate = month
        ? new Date(`${year}-${month}-01`)
        : new Date(`${year}-01-01`)

      const endDate = month
        ? new Date(new Date(startDate).setMonth(startDate.getMonth() + 1))
        : new Date(`${parseInt(year) + 1}-01-01`)

      where.date = {
        [Op.gte]: startDate,
        [Op.lt]: endDate,
      }
    }

    const holidays = await Holiday.findAll({
      where,
      order: [['date', 'ASC']],
    })

    res.json(holidays)
  }),

  // Add a new holiday
  addHoliday: asyncHandler(async (req, res) => {
    const { date, name, description } = req.body

    if (!date || !name) {
      return res.status(400).json({ error: 'Date and name are required' })
    }

    // Check if holiday already exists
    const existingHoliday = await Holiday.findOne({ where: { date } })
    if (existingHoliday) {
      return res
        .status(400)
        .json({ error: 'A holiday already exists on this date' })
    }

    const holiday = await Holiday.create({
      date,
      name,
      description,
      createdBy: req.user.id,
    })

    res.status(201).json(holiday)
  }),

  // Update a holiday
  updateHoliday: asyncHandler(async (req, res) => {
    const { id } = req.params
    const { date, name, description } = req.body

    const holiday = await Holiday.findByPk(id)
    if (!holiday) {
      return res.status(404).json({ error: 'Holiday not found' })
    }

    // If date is being changed, check for conflicts
    if (date && date !== holiday.date) {
      const existingHoliday = await Holiday.findOne({ where: { date } })
      if (existingHoliday) {
        return res
          .status(400)
          .json({ error: 'A holiday already exists on this date' })
      }
    }

    await holiday.update({
      date: date || holiday.date,
      name: name || holiday.name,
      description:
        description !== undefined ? description : holiday.description,
    })

    res.json(holiday)
  }),

  // Delete a holiday
  deleteHoliday: asyncHandler(async (req, res) => {
    const { id } = req.params

    const holiday = await Holiday.findByPk(id)
    if (!holiday) {
      return res.status(404).json({ error: 'Holiday not found' })
    }

    await holiday.destroy()

    res.json({ message: 'Holiday deleted successfully' })
  }),

  // Check if a date is a holiday
  isHoliday: asyncHandler(async (req, res) => {
    const { date } = req.query

    if (!date) {
      return res.status(400).json({ error: 'Date is required' })
    }

    const holiday = await Holiday.findOne({ where: { date } })

    res.json({
      isHoliday: !!holiday,
      holiday: holiday || null,
    })
  }),
}

export default holidayController

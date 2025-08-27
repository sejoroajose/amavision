import { Holiday } from '../models/index.js'
import { Op } from 'sequelize'

// Check if a date is a weekend (Saturday or Sunday)
export const isWeekend = (date) => {
  const day = date.getDay()
  return day === 0 || day === 6 // 0 is Sunday, 6 is Saturday
}

// Get working days count excluding weekends and holidays
export const getWorkDaysCount = async (startDate, endDate) => {
  // Clone dates to avoid modifying originals
  let start = new Date(startDate)
  const end = new Date(endDate)

  // Get all holidays within the date range
  const holidays = await Holiday.findAll({
    where: {
      date: {
        [Op.between]: [start, end],
      },
    },
    attributes: ['date'],
  })

  // Convert holidays to a Set of date strings for easier lookup
  const holidayDates = new Set(
    holidays.map((h) => new Date(h.date).toISOString().split('T')[0])
  )

  let workDays = 0

  // Count each day, excluding weekends and holidays
  while (start <= end) {
    const dateStr = start.toISOString().split('T')[0]

    // Skip weekends and holidays
    if (!isWeekend(start) && !holidayDates.has(dateStr)) {
      workDays++
    }

    // Move to next day
    start.setDate(start.getDate() + 1)
  }

  return workDays
}

// Check if a specific date is a holiday
export const checkIfHoliday = async (date) => {
  const dateStr = date.toISOString().split('T')[0]

  const holiday = await Holiday.findOne({
    where: { date: dateStr },
  })

  return holiday ? holiday.toJSON() : null
}

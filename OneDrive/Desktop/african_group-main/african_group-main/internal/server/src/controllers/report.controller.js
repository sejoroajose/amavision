import { User, Attendance, Department } from '../models/index.js'
import asyncHandler from '../utils/asyncHandler.js'
import { Op } from 'sequelize'
import { checkIfHoliday } from '../utils/dateUtils.js'

const getWorkStartHour = () => {
  return global.WORKDAY_START_HOUR || 8
}

const getWorkStartMinute = () => {
  return global.WORKDAY_START_MINUTE || 30
}

async function getHolidaysInRange(startDate, endDate) {
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)

  const end = new Date(endDate)
  end.setHours(23, 59, 59, 999)

  const holidays = []
  let currentDate = new Date(start)

  while (currentDate <= end) {
    const holiday = await checkIfHoliday(new Date(currentDate))
    if (holiday) {
      holidays.push({
        date: new Date(currentDate).toISOString().split('T')[0],
        name: holiday.name,
      })
    }
    currentDate.setDate(currentDate.getDate() + 1)
  }

  return holidays
}

async function getWorkDaysCount(startDate, endDate) {
  let count = 0
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)

  const end = new Date(endDate)
  end.setHours(23, 59, 59, 999)

  let currentDate = new Date(start)
  const holidays = await getHolidaysInRange(start, end)

  while (currentDate <= end) {
    const dayOfWeek = currentDate.getDay()
    const dateString = currentDate.toISOString().split('T')[0]
    const isHoliday = holidays.some((holiday) => holiday.date === dateString)

    if (dayOfWeek !== 0 && dayOfWeek !== 6 && !isHoliday) {
      count++
    }
    currentDate.setDate(currentDate.getDate() + 1)
  }

  return count
}

const ReportController = {
  getDailyGeneral: asyncHandler(async (req, res) => {
    const { date } = req.query

    if (!date) {
      return res.status(400).json({ error: 'Date is required' })
    }

    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)

    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    let query = {
      where: {
        timestamp: {
          [Op.between]: [startDate, endDate],
        },
      },
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'employeeId', 'departmentId'],
        },
      ],
      order: [['timestamp', 'ASC']],
    }

    const records = await Attendance.findAll(query)

    const processedRecords = []
    const userMap = {}

    records.forEach((record) => {
      const userId = record.userId

      if (!userMap[userId]) {
        userMap[userId] = {
          id: userId,
          name: record.User.fullName,
          employee_id: record.User.employeeId,
          department_id: record.User.departmentId,
          date: date,
          status: 'absent',
          check_in_location: null,
          check_out_location: null,
        }
      }

      if (record.type === 'sign-in') {
        userMap[userId].check_in_time = record.timestamp
        userMap[userId].status = 'late'
        userMap[userId].check_in_location = {
          latitude: record.latitude || null,
          longitude: record.longitude || null,
          address: record.address || null,
          location_type: record.locationType || null,
        }
      } else if (record.type === 'sign-out') {
        userMap[userId].check_out_time = record.timestamp
        userMap[userId].check_out_location = {
          latitude: record.latitude || null,
          longitude: record.longitude || null,
          address: record.address || null,
          location_type: record.locationType || null,
        }
      }
    })

    Object.values(userMap).forEach((user) => {
      if (user.check_in_time && user.check_out_time) {
        const checkIn = new Date(user.check_in_time)
        const checkOut = new Date(user.check_out_time)
        const diffMs = checkOut - checkIn
        user.working_hours = diffMs / (1000 * 60 * 60)

        const workStartHour = getWorkStartHour()
        const workStartMinute = getWorkStartMinute()
        user.status =
          checkIn.getHours() < workStartHour ||
          (checkIn.getHours() === workStartHour &&
            checkIn.getMinutes() <= workStartMinute)
            ? 'on-time'
            : 'late'
      } else if (user.check_in_time) {
        user.status = 'late'
        user.working_hours = 0
      } else {
        user.status = 'absent'
        user.working_hours = 0
      }

      processedRecords.push(user)
    })

    res.json(processedRecords)
  }),

  getDailyAttendance: asyncHandler(async (req, res) => {
    const { date } = req.query

    if (!date) {
      return res.status(400).json({ error: 'Date is required' })
    }

    const holiday = await checkIfHoliday(new Date(date))
    const isHoliday = !!holiday

    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)

    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    let query = {
      where: {
        timestamp: {
          [Op.between]: [startDate, endDate],
        },
      },
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'employeeId', 'departmentId'],
        },
      ],
      order: [['timestamp', 'ASC']],
    }

    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      query.where.userId = req.user.id
    }

    const records = await Attendance.findAll(query)

    const processedRecords = []
    const userMap = {}

    records.forEach((record) => {
      const userId = record.userId

      if (!userMap[userId]) {
        userMap[userId] = {
          id: userId,
          name: record.User.fullName,
          employee_id: record.User.employeeId,
          department_id: record.User.departmentId,
          date: date,
          status: 'absent',
          check_in_location: null,
          check_out_location: null,
        }
      }

      if (record.type === 'sign-in') {
        userMap[userId].check_in_time = record.timestamp
        userMap[userId].status = 'late'
        userMap[userId].check_in_location = {
          latitude: record.latitude || null,
          longitude: record.longitude || null,
          address: record.address || null,
          location_type: record.locationType || null,
        }
      } else if (record.type === 'sign-out') {
        userMap[userId].check_out_time = record.timestamp
        userMap[userId].check_out_location = {
          latitude: record.latitude || null,
          longitude: record.longitude || null,
          address: record.address || null,
          location_type: record.locationType || null,
        }
      }
    })

    Object.values(userMap).forEach((user) => {
      if (user.check_in_time && user.check_out_time) {
        const checkIn = new Date(user.check_in_time)
        const checkOut = new Date(user.check_out_time)
        const diffMs = checkOut - checkIn
        user.working_hours = diffMs / (1000 * 60 * 60)

        const workStartHour = getWorkStartHour()
        const workStartMinute = getWorkStartMinute()
        user.status =
          checkIn.getHours() < workStartHour ||
          (checkIn.getHours() === workStartHour &&
            checkIn.getMinutes() <= workStartMinute)
            ? 'on-time'
            : 'late'
      } else if (user.check_in_time) {
        user.status = 'late'
        user.working_hours = 0
      } else {
        user.status = 'absent'
        user.working_hours = 0
      }

      if (isHoliday && user.status === 'absent') {
        user.status = 'holiday'
      }

      processedRecords.push(user)
    })

    res.json({
      records: processedRecords,
      isHoliday,
      holiday,
    })
  }),

  getAttendanceByDateRange: asyncHandler(async (req, res) => {
    const { startDate, endDate, userId } = req.query

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: 'Start date and end date are required' })
    }

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)

    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    let where = {
      timestamp: {
        [Op.between]: [start, end],
      },
    }

    if (
      userId &&
      (req.user.role === 'admin' ||
        req.user.role === 'manager' ||
        req.user.id === parseInt(userId))
    ) {
      where.userId = userId
    } else if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      where.userId = req.user.id
    }

    const records = await Attendance.findAll({
      where,
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'employeeId', 'departmentId'],
        },
      ],
      order: [['timestamp', 'ASC']],
    })

    const attendanceByDate = {}

    records.forEach((record) => {
      const recordDate = record.timestamp.toISOString().split('T')[0]
      const userId = record.userId
      const userKey = `${recordDate}-${userId}`

      if (!attendanceByDate[userKey]) {
        attendanceByDate[userKey] = {
          id: record.id,
          userId: userId,
          name: record.User.fullName,
          employee_id: record.User.employeeId,
          date: recordDate,
          status: 'absent',
          check_in_location: null,
          check_out_location: null,
        }
      }

      if (record.type === 'sign-in') {
        attendanceByDate[userKey].check_in_time = record.timestamp
        attendanceByDate[userKey].status = 'late' 
        attendanceByDate[userKey].check_in_location = {
          latitude: record.latitude || null,
          longitude: record.longitude || null,
          address: record.address || null,
          location_type: record.locationType || null,
        }
      } else if (record.type === 'sign-out') {
        attendanceByDate[userKey].check_out_time = record.timestamp
        attendanceByDate[userKey].check_out_location = {
          latitude: record.latitude || null,
          longitude: record.longitude || null,
          address: record.address || null,
          location_type: record.locationType || null,
        }
      }
    })

    const processedRecords = Object.values(attendanceByDate).map((record) => {
      if (record.check_in_time && record.check_out_time) {
        const checkIn = new Date(record.check_in_time)
        const checkOut = new Date(record.check_out_time)
        const diffMs = checkOut - checkIn
        record.working_hours = diffMs / (1000 * 60 * 60)

        const workStartHour = getWorkStartHour()
        const workStartMinute = getWorkStartMinute()

        record.status =
          checkIn.getHours() < workStartHour ||
          (checkIn.getHours() === workStartHour &&
            checkIn.getMinutes() <= workStartMinute)
            ? 'on-time'
            : 'late'
      } else if (record.check_in_time) {
        record.status = 'late' 
        record.working_hours = 0
      } else {
        record.status = 'absent' 
        record.working_hours = 0
      }

      return record
    })

    res.json(processedRecords)
  }),

  getAttendanceStats: asyncHandler(async (req, res) => {
    const { startDate, endDate, userId } = req.query

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: 'Start date and end date are required' })
    }

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)

    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    const holidays = await getHolidaysInRange(start, end)

    const workDays = await getWorkDaysCount(start, end)

    let where = {
      timestamp: {
        [Op.between]: [start, end],
      },
    }

    if (
      userId &&
      (req.user.role === 'admin' ||
        req.user.role === 'manager' ||
        req.user.id === parseInt(userId))
    ) {
      where.userId = userId
    } else if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      where.userId = req.user.id
    }

    const checkIns = await Attendance.findAll({
      where: {
        ...where,
        type: 'sign-in',
      },
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'employeeId'],
        },
      ],
    })

    const checkOuts = await Attendance.findAll({
      where: {
        ...where,
        type: 'sign-out',
      },
    })

    const userStats = {}

    checkIns.forEach((record) => {
      const userId = record.userId
      if (!userStats[userId]) {
        userStats[userId] = {
          userId: userId,
          name: record.User.fullName,
          employeeId: record.User.employeeId,
          totalDays: workDays,
          presentDays: 0,
          onTimeDays: 0,
          lateDays: 0,
          absentDays: workDays,
          totalWorkingHours: 0,
          avgDailyHours: 0,
          holidays: holidays.length,
        }
      }

      const checkInTime = new Date(record.timestamp)
      userStats[userId].presentDays++
      userStats[userId].absentDays--

      const workStartHour = getWorkStartHour()
      const workStartMinute = getWorkStartMinute()

      const isOnTime =
        checkInTime.getHours() < workStartHour ||
        (checkInTime.getHours() === workStartHour &&
          checkInTime.getMinutes() <= workStartMinute)

      record.status = isOnTime ? 'on-time' : 'late'

      if (isOnTime) {
        userStats[userId].onTimeDays++
      } else {
        userStats[userId].lateDays++
      }
    })

    checkOuts.forEach((checkOut) => {
      const userId = checkOut.userId
      if (!userStats[userId]) return

      const checkOutDate = new Date(checkOut.timestamp)
        .toISOString()
        .split('T')[0]
      const matchingCheckIn = checkIns.find((checkIn) => {
        return (
          checkIn.userId === userId &&
          new Date(checkIn.timestamp).toISOString().split('T')[0] ===
            checkOutDate
        )
      })

      if (matchingCheckIn) {
        const checkInTime = new Date(matchingCheckIn.timestamp)
        const checkOutTime = new Date(checkOut.timestamp)
        const workingHours = (checkOutTime - checkInTime) / (1000 * 60 * 60)
        userStats[userId].totalWorkingHours += workingHours
      }
    })

    Object.values(userStats).forEach((stat) => {
      stat.avgDailyHours =
        stat.presentDays > 0
          ? (stat.totalWorkingHours / stat.presentDays).toFixed(2)
          : 0
    })

    res.json(Object.values(userStats))
  }),

  getGroupStats: asyncHandler(async (req, res) => {
    const {
      startDate,
      endDate,
      departmentId,
      userIds: requestUserIds,
    } = req.query

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: 'Start date and end date are required' })
    }

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)

    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({
        error:
          'Access denied. Only admins and managers can access group statistics',
      })
    }

    let userQuery = {}

    if (departmentId) {
      userQuery.departmentId = departmentId
    }

    if (requestUserIds) {
      const parsedUserIds = Array.isArray(requestUserIds)
        ? requestUserIds
        : requestUserIds.split(',').map((id) => parseInt(id.trim()))

      userQuery.id = {
        [Op.in]: parsedUserIds,
      }
    }

    const users = await User.findAll({
      where: userQuery,
      attributes: ['id', 'fullName', 'employeeId', 'departmentId'],
    })

    if (users.length === 0) {
      return res.json([])
    }

    const userIdList = users.map((user) => user.id)

    const workDays = await getWorkDaysCount(start, end)
    const holidays = await getHolidaysInRange(start, end)

    const checkIns = await Attendance.findAll({
      where: {
        userId: {
          [Op.in]: userIdList,
        },
        type: 'sign-in',
        timestamp: {
          [Op.between]: [start, end],
        },
      },
    })

    const checkOuts = await Attendance.findAll({
      where: {
        userId: {
          [Op.in]: userIdList,
        },
        type: 'sign-out',
        timestamp: {
          [Op.between]: [start, end],
        },
      },
    })

    const userStats = {}

    users.forEach((user) => {
      userStats[user.id] = {
        userId: user.id,
        name: user.fullName,
        employeeId: user.employeeId,
        departmentId: user.departmentId,
        totalDays: workDays,
        presentDays: 0,
        onTimeDays: 0,
        lateDays: 0,
        absentDays: workDays, 
        totalWorkingHours: 0,
        avgDailyHours: 0,
        holidays: holidays.length,
      }
    })

    checkIns.forEach((record) => {
      const userId = record.userId
      if (!userStats[userId]) return

      const checkInTime = new Date(record.timestamp)
      userStats[userId].presentDays++
      userStats[userId].absentDays-- 

      const workStartHour = getWorkStartHour()
      const workStartMinute = getWorkStartMinute()
      const isOnTime =
        checkInTime.getHours() < workStartHour ||
        (checkInTime.getHours() === workStartHour &&
          checkInTime.getMinutes() <= workStartMinute)

      if (isOnTime) {
        userStats[userId].onTimeDays++
      } else {
        userStats[userId].lateDays++
      }
    })

    checkOuts.forEach((checkOut) => {
      const userId = checkOut.userId
      if (!userStats[userId]) return

      const checkOutDate = new Date(checkOut.timestamp)
        .toISOString()
        .split('T')[0]

      const matchingCheckIn = checkIns.find((checkIn) => {
        return (
          checkIn.userId === userId &&
          new Date(checkIn.timestamp).toISOString().split('T')[0] ===
            checkOutDate
        )
      })

      if (matchingCheckIn) {
        const checkInTime = new Date(matchingCheckIn.timestamp)
        const checkOutTime = new Date(checkOut.timestamp)
        const workingHours = (checkOutTime - checkInTime) / (1000 * 60 * 60)
        userStats[userId].totalWorkingHours += workingHours
      }
    })

    Object.values(userStats).forEach((stat) => {
      stat.avgDailyHours =
        stat.presentDays > 0
          ? (stat.totalWorkingHours / stat.presentDays).toFixed(2)
          : 0
    })

    let departmentStats = null
    if (departmentId) {
      const deptUsers = Object.values(userStats)
      const totalUsers = deptUsers.length

      if (totalUsers > 0) {
        departmentStats = {
          departmentId,
          totalUsers,
          averagePresentDays:
            deptUsers.reduce((sum, user) => sum + user.presentDays, 0) /
            totalUsers,
          averageOnTimeDays:
            deptUsers.reduce((sum, user) => sum + user.onTimeDays, 0) /
            totalUsers,
          averageLateDays:
            deptUsers.reduce((sum, user) => sum + user.lateDays, 0) /
            totalUsers,
          averageAbsentDays:
            deptUsers.reduce((sum, user) => sum + user.absentDays, 0) /
            totalUsers,
          averageWorkingHours:
            deptUsers.reduce(
              (sum, user) => sum + parseFloat(user.avgDailyHours),
              0
            ) / totalUsers,
        }
      }
    }

    res.json({
      users: Object.values(userStats),
      departmentStats,
    })
  }),

  getDepartmentStats: asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ error: 'Start date and end date are required' })
    }

    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({
        error:
          'Access denied. Only admins and managers can access department statistics',
      })
    }

    const start = new Date(startDate)
    start.setHours(0, 0, 0, 0)

    const end = new Date(endDate)
    end.setHours(23, 59, 59, 999)

    const departments = await Department.findAll()

    const workDays = await getWorkDaysCount(start, end)
    const holidays = await getHolidaysInRange(start, end)

    const departmentStats = []

    for (const department of departments) {
      const users = await User.findAll({
        where: { departmentId: department.id },
      })

      if (users.length === 0) {
        departmentStats.push({
          departmentId: department.id,
          departmentName: department.name,
          totalUsers: 0,
          averagePresentDays: 0,
          averageOnTimeDays: 0,
          averageLateDays: 0,
          averageAbsentDays: 0,
          averageWorkingHours: 0,
        })
        continue
      }

      const userIds = users.map((user) => user.id)

      const checkIns = await Attendance.findAll({
        where: {
          userId: { [Op.in]: userIds },
          type: 'sign-in',
          timestamp: { [Op.between]: [start, end] },
        },
      })

      const checkOuts = await Attendance.findAll({
        where: {
          userId: { [Op.in]: userIds },
          type: 'sign-out',
          timestamp: { [Op.between]: [start, end] },
        },
      })

      const userStats = {}
      users.forEach((user) => {
        userStats[user.id] = {
          userId: user.id,
          totalDays: workDays, 
          presentDays: 0,
          onTimeDays: 0,
          lateDays: 0,
          absentDays: workDays, 
          totalWorkingHours: 0,
        }
      })

      checkIns.forEach((record) => {
        const userId = record.userId
        if (!userStats[userId]) return

        userStats[userId].presentDays++
        userStats[userId].absentDays--

        const checkInTime = new Date(record.timestamp)

        const workStartHour = getWorkStartHour()
        const workStartMinute = getWorkStartMinute()
        const isOnTime =
          checkInTime.getHours() < workStartHour ||
          (checkInTime.getHours() === workStartHour &&
            checkInTime.getMinutes() <= workStartMinute)

        if (isOnTime) {
          userStats[userId].onTimeDays++
        } else {
          userStats[userId].lateDays++
        }
      })

      checkOuts.forEach((checkOut) => {
        const userId = checkOut.userId
        if (!userStats[userId]) return

        const checkOutDate = new Date(checkOut.timestamp)
          .toISOString()
          .split('T')[0]

        const matchingCheckIn = checkIns.find(
          (checkIn) =>
            checkIn.userId === userId &&
            new Date(checkIn.timestamp).toISOString().split('T')[0] ===
              checkOutDate
        )

        if (matchingCheckIn) {
          const checkInTime = new Date(matchingCheckIn.timestamp)
          const checkOutTime = new Date(checkOut.timestamp)
          const workingHours = (checkOutTime - checkInTime) / (1000 * 60 * 60)
          userStats[userId].totalWorkingHours += workingHours
        }
      })

      // Calculate department averages
      const totalUsers = users.length
      const stats = {
        departmentId: department.id,
        departmentName: department.name,
        totalUsers,
        averagePresentDays:
          Object.values(userStats).reduce(
            (sum, user) => sum + user.presentDays,
            0
          ) / totalUsers,
        averageOnTimeDays:
          Object.values(userStats).reduce(
            (sum, user) => sum + user.onTimeDays,
            0
          ) / totalUsers,
        averageLateDays:
          Object.values(userStats).reduce(
            (sum, user) => sum + user.lateDays,
            0
          ) / totalUsers,
        averageAbsentDays:
          Object.values(userStats).reduce(
            (sum, user) => sum + user.absentDays,
            0
          ) / totalUsers,
        averageWorkingHours:
          Object.values(userStats).reduce(
            (sum, user) => sum + user.totalWorkingHours,
            0
          ) /
          (Object.values(userStats).reduce(
            (sum, user) => sum + user.presentDays,
            0
          ) || 1),
      }

      departmentStats.push(stats)
    }

    res.json(departmentStats)
  }),
}

export default ReportController

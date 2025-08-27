// controllers/emailReportController.js
// Updated for NotificationAPI Dashboard Template Design

import { User, Attendance } from '../models/index.js'
import asyncHandler from '../utils/asyncHandler.js'
import { Op } from 'sequelize'
import { checkIfHoliday } from '../utils/dateUtils.js'
import EmailService from '../services/emailService.js'

const getWorkStartHour = () => global.WORKDAY_START_HOUR || 8
const getWorkStartMinute = () => global.WORKDAY_START_MINUTE || 30

const getReportRecipients = (reportType) => {
  const envKey = reportType === 'morning' ? 'MORNING_REPORT_EMAILS' : 'EVENING_REPORT_EMAILS'
  const defaultEmail = process.env.DEFAULT_REPORT_EMAIL || 'ajosesejoro@gmail.com'
  const emailsString = process.env[envKey] || defaultEmail
  return emailsString.split(',').map(email => email.trim()).filter(Boolean)
}

const formatTime = (timestamp) => {
  return timestamp ? new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }) : 'N/A'
}

const formatHours = (hours) => {
  if (!hours) return '0h 0m'
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return `${h}h ${m}m`
}

const formatDate = (dateStr) => {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const processAttendanceData = async (allUsers, records, date, isHoliday, reportType) => {
  const userMap = {}

  // Initialize users for morning report
  if (reportType === 'morning' && allUsers) {
    allUsers.forEach(user => {
      userMap[user.id] = {
        id: user.id,
        name: user.fullName,
        employee_id: user.employeeId,
        department_id: user.departmentId,
        date: date,
        status: 'absent',
        check_in_time: null,
        check_out_time: null,
        working_hours: 0,
        check_in_location: null,
        check_out_location: null
      }
    })
  }

  // Process attendance records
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
        check_in_time: null,
        check_out_time: null,
        working_hours: 0,
        check_in_location: null,
        check_out_location: null
      }
    }

    if (record.type === 'sign-in') {
      userMap[userId].check_in_time = record.timestamp
      userMap[userId].check_in_location = {
        latitude: record.latitude || null,
        longitude: record.longitude || null,
        address: record.address || null,
        location_type: record.locationType || null,
      }

      const checkIn = new Date(record.timestamp)
      const workStartHour = getWorkStartHour()
      const workStartMinute = getWorkStartMinute()
      
      userMap[userId].status =
        checkIn.getHours() < workStartHour ||
        (checkIn.getHours() === workStartHour && checkIn.getMinutes() <= workStartMinute)
          ? 'on-time'
          : 'late'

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

  // Calculate working hours and final status
  Object.values(userMap).forEach((user) => {
    if (user.check_in_time && user.check_out_time) {
      const checkIn = new Date(user.check_in_time)
      const checkOut = new Date(user.check_out_time)
      const diffMs = checkOut - checkIn
      user.working_hours = diffMs / (1000 * 60 * 60)
    }

    if (isHoliday && user.status === 'absent') {
      user.status = 'holiday'
    }
  })

  return Object.values(userMap)
}

const EmailReportController = {
  /**
   * Send morning attendance report
   */
  sendMorningReport: asyncHandler(async (req, res) => {
    console.log('🌅 Morning Report Controller Started')
    console.log('📦 Request Body:', req.body)
    try {
      const today = new Date().toISOString().split('T')[0]
      
      const holiday = await checkIfHoliday(new Date(today))
      const isHoliday = !!holiday

      const startDate = new Date(today)
      startDate.setHours(0, 0, 0, 0)

      const endDate = new Date(today)
      endDate.setHours(23, 59, 59, 999)

      const records = await Attendance.findAll({
        where: {
          timestamp: { [Op.between]: [startDate, endDate] },
          type: 'sign-in'
        },
        include: [{
          model: User,
          attributes: ['id', 'fullName', 'employeeId', 'departmentId'],
        }],
        order: [['timestamp', 'ASC']],
      })

      const allUsers = await User.findAll({
        attributes: ['id', 'fullName', 'employeeId', 'departmentId']
      })

      const attendanceData = await processAttendanceData(allUsers, records, today, isHoliday, 'morning')
      
      // Generate HTML table for attendance records
      const generateAttendanceTable = (records, isEvening = false) => {
        const headers = isEvening 
          ? `<th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Employee ID</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Name</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Check-in</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Check-out</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Hours</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Status</th>`
          : `<th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Employee ID</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Name</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Check-in</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Status</th>
             <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Location</th>`

        const rows = records.map(emp => {
          const statusStyle = emp.status === 'on-time' ? 'background: #d4edda; color: #155724;' :
                             emp.status === 'late' ? 'background: #fff3cd; color: #856404;' :
                             emp.status === 'absent' ? 'background: #f8d7da; color: #721c24;' :
                             emp.status === 'holiday' ? 'background: #cce7ff; color: #0066cc;' :
                             'background: #f8f9fa; color: #495057;'

          const statusDisplay = emp.status === 'on-time' ? '✅ On Time' : 
                               emp.status === 'late' ? '⏰ Late' : 
                               emp.status === 'absent' ? '❌ Absent' :
                               emp.status === 'holiday' ? '🎉 Holiday' : emp.status

          const location = emp.check_in_location?.location_type === 'office' ? '🏢 Office' : 
                          emp.check_in_location?.location_type === 'remote' ? '🏠 Remote' : 
                          emp.check_in_location?.address ? `📍 ${emp.check_in_location.address.substring(0, 30)}...` : 'N/A'

          if (isEvening) {
            return `<tr style="border-bottom: 1px solid #ecf0f1;">
              <td style="padding: 15px;"><strong>${emp.employee_id}</strong></td>
              <td style="padding: 15px;">${emp.name}</td>
              <td style="padding: 15px;">${formatTime(emp.check_in_time)}</td>
              <td style="padding: 15px;">${formatTime(emp.check_out_time)}</td>
              <td style="padding: 15px;">${formatHours(emp.working_hours)}</td>
              <td style="padding: 15px;">
                <span style="padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; ${statusStyle}">
                  ${statusDisplay}
                </span>
              </td>
            </tr>`
          } else {
            return `<tr style="border-bottom: 1px solid #ecf0f1;">
              <td style="padding: 15px;"><strong>${emp.employee_id}</strong></td>
              <td style="padding: 15px;">${emp.name}</td>
              <td style="padding: 15px;">${formatTime(emp.check_in_time)}</td>
              <td style="padding: 15px;">
                <span style="padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; ${statusStyle}">
                  ${statusDisplay}
                </span>
              </td>
              <td style="padding: 15px;">${location}</td>
            </tr>`
          }
        }).join('')

        return `<table style="width: 100%; border-collapse: collapse; background: white;">
          <thead>
            <tr style="background: #ecf0f1;">
              ${headers}
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>`
      }

      const attendanceTable = generateAttendanceTable(attendanceData, false)

      const recipients = getReportRecipients('morning')

        // Send emails with structured data
        const emailResults = await EmailService.sendBatchAttendanceReports({
          subject: `African Group - Morning Attendance Report - ${formatDate(today)}`,
          companyName: 'African Group',
          reportType: 'Morning',
          date: formatDate(today),
          reportTime: new Date().toLocaleString(),
          totalEmployees: attendanceData.length,
          presentEmployees: attendanceData.filter(emp => emp.status !== 'absent').length,
          onTimeEmployees: attendanceData.filter(emp => emp.status === 'on-time').length,
          lateEmployees: attendanceData.filter(emp => emp.status === 'late').length,
          absentEmployees: attendanceData.filter(emp => emp.status === 'absent').length,
          checkedOut: 0, // Not applicable for morning
          attendanceTable: attendanceTable,
          summary: {
            totalEmployees: attendanceData.length,
            presentEmployees: attendanceData.filter(emp => emp.status !== 'absent').length
          }
        }, recipients)

      const successCount = emailResults.filter(result => result.success).length
      const failureCount = emailResults.filter(result => !result.success).length

      res.json({
        success: true,
        message: `Morning attendance report sent successfully to ${successCount} recipients`,
        emailResults: emailResults,
        summary: {
          date: today,
          totalEmployees: attendanceData.length,
          present: attendanceData.filter(emp => emp.status !== 'absent').length,
          onTime: attendanceData.filter(emp => emp.status === 'on-time').length,
          late: attendanceData.filter(emp => emp.status === 'late').length,
          absent: attendanceData.filter(emp => emp.status === 'absent').length,
          isHoliday,
          emailsSent: successCount,
          emailsFailed: failureCount
        }
      })

    } catch (error) {
      console.error('Error sending morning report:', error)
      res.status(500).json({
        success: false,
        error: 'Failed to send morning attendance report',
        details: error.message
      })
    }
  }),

  /**
   * Send evening attendance report
   */
  sendEveningReport: asyncHandler(async (req, res) => {
    try {
      const today = new Date().toISOString().split('T')[0]

      const startDate = new Date(today)
      startDate.setHours(0, 0, 0, 0)

      const endDate = new Date(today)
      endDate.setHours(23, 59, 59, 999)

      const records = await Attendance.findAll({
        where: {
          timestamp: { [Op.between]: [startDate, endDate] },
        },
        include: [{
          model: User,
          attributes: ['id', 'fullName', 'employeeId', 'departmentId'],
        }],
        order: [['timestamp', 'ASC']],
      })

      const attendanceData = await processAttendanceData(null, records, today, false, 'evening')
      
      // Format data for template
      const formattedRecords = attendanceData.map(emp => ({
        employee_id: emp.employee_id,
        name: emp.name,
        check_in_time: formatTime(emp.check_in_time),
        check_out_time: formatTime(emp.check_out_time),
        working_hours: formatHours(emp.working_hours),
        status: emp.check_out_time ? 'completed' : emp.check_in_time ? 'in-progress' : 'absent',
        status_display: emp.check_out_time ? '✅ Completed' : 
                       emp.check_in_time ? '🔄 In Progress' : 
                       '❌ Absent'
      }))

      const recipients = getReportRecipients('evening')
      const checkedOutEmployees = attendanceData.filter(emp => emp.check_out_time).length
      const stillInOffice = attendanceData.filter(emp => emp.check_in_time && !emp.check_out_time).length
      const avgWorkingHours = attendanceData.reduce((sum, emp) => sum + (emp.working_hours || 0), 0) / attendanceData.length || 0

      // Send emails with structured data
      const emailResults = await EmailService.sendBatchAttendanceReports({
        reportType: 'evening',
        date: today,
        subject: `African Group - Evening Attendance Report - ${formatDate(today)}`,
        companyName: 'African Group',
        reportTime: new Date().toLocaleString(),
        totalEmployees: attendanceData.length,
        checkedOut: checkedOutEmployees,
        stillInOffice: stillInOffice,
        avgWorkingHours: formatHours(avgWorkingHours),
        attendanceRecords: formattedRecords,
        summary: {
          totalEmployees: attendanceData.length,
          checkedOut: checkedOutEmployees
        }
      }, recipients)

      const successCount = emailResults.filter(result => result.success).length

      res.json({
        success: true,
        message: `Evening attendance report sent successfully to ${successCount} recipients`,
        emailResults: emailResults,
        summary: {
          date: today,
          totalEmployees: attendanceData.length,
          checkedOut: checkedOutEmployees,
          stillInOffice: stillInOffice,
          avgWorkingHours: avgWorkingHours.toFixed(2),
          emailsSent: successCount,
          emailsFailed: emailResults.filter(result => !result.success).length
        }
      })

    } catch (error) {
      console.error('Error sending evening report:', error)
      res.status(500).json({
        success: false,
        error: 'Failed to send evening attendance report',
        details: error.message
      })
    }
  }),

  /**
   * Test report with sample data
   */
  sendTestReport: asyncHandler(async (req, res) => {
    const { reportType = 'morning', testEmail = 'ajosesejoro@gmail.com' } = req.body

    try {
      const emailResult = await EmailService.sendTestEmail(testEmail, reportType)

      res.json({
        success: true,
        message: `Test ${reportType} report sent to ${testEmail}`,
        emailResult: emailResult,
        templateUsed: 'african_group_attendance_records',
        status: emailResult.success ? 'Email sent successfully' : 'Email failed to send'
      })

    } catch (error) {
      console.error('Error sending test report:', error)
      res.status(500).json({
        success: false,
        error: 'Failed to send test report',
        details: error.message
      })
    }
  }),

  /**
   * Get email service status
   */
  getEmailServiceStatus: asyncHandler(async (req, res) => {
    try {
      const serviceStats = EmailService.getServiceStats()
      const morningRecipients = getReportRecipients('morning')
      const eveningRecipients = getReportRecipients('evening')

      res.json({
        success: true,
        service: serviceStats,
        configuration: {
          morningRecipients: morningRecipients,
          eveningRecipients: eveningRecipients,
          workStartTime: `${getWorkStartHour()}:${getWorkStartMinute().toString().padStart(2, '0')}`,
          holidayCheckEnabled: true
        },
        templateParameters: {
          basic: ['subject', 'reportType', 'date', 'companyName', 'reportTime'],
          morning: ['totalEmployees', 'presentEmployees', 'onTimeEmployees', 'lateEmployees', 'absentEmployees'],
          evening: ['totalEmployees', 'checkedOut', 'stillInOffice', 'avgWorkingHours'],
          holiday: ['isHoliday', 'holidayName'],
          data: ['attendanceRecords']
        }
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to get email service status',
        details: error.message
      })
    }
  })
}

export default EmailReportController
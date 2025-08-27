import notificationapi from 'notificationapi-node-server-sdk'

/**
 * Initialize NotificationAPI with credentials
 */
class EmailService {
  constructor() {
    this.isInitialized = false
    this.init()
  }

  /**
   * Initialize NotificationAPI
   */
  init() {
    try {
      notificationapi.init(
        process.env.NOTIFICATION_API_CLIENT_ID || 'v0l2ftzgbri9gexxf6b7i66ibu',
        process.env.NOTIFICATION_API_CLIENT_SECRET ||
          's2kvd3kxsrpqx6iidwo0qkehslxjbtdylxjfz4kqnz95gahi0n0v5h07av'
      )
      this.isInitialized = true
      console.log('NotificationAPI initialized successfully')
    } catch (error) {
      console.error('Failed to initialize NotificationAPI:', error)
      throw new Error('Email service initialization failed')
    }
  }

  /**
   * Send attendance report email using dashboard template
   * @param {Object} reportData - Report configuration and data
   * @returns {Promise<Object>} Email sending result
   */
  async sendAttendanceReport(reportData) {
    if (!this.isInitialized) {
      throw new Error('Email service not initialized')
    }

    try {
      // Validate required parameters
      this.validateReportData(reportData)

      // Send email using NotificationAPI with all template parameters
      const response = await notificationapi.send({
        type: 'african_group_attendance_records',
        to: {
          email: reportData.recipientEmail,
        },
        parameters: {
          // Basic template variables
          subject: reportData.subject,
          companyName: reportData.companyName || 'African Group',
          reportType: reportData.reportType || 'Morning',
          date: reportData.date,
          reportTime: reportData.reportTime,

          // Summary statistics
          totalEmployees: reportData.totalEmployees || 0,
          presentEmployees: reportData.presentEmployees || 0,
          onTimeEmployees: reportData.onTimeEmployees || 0,
          lateEmployees: reportData.lateEmployees || 0,
          absentEmployees: reportData.absentEmployees || 0,
          checkedOut: reportData.checkedOut || 0,
          stillInOffice: reportData.stillInOffice || 0,
          avgWorkingHours: reportData.avgWorkingHours || '0h 0m',

          // Holiday information
          isHoliday: reportData.isHoliday || false,
          holidayName: reportData.holidayName || '',

          // Pre-generated HTML table
          attendanceTable:
            reportData.attendanceTable || '<p>No attendance data available</p>',

          // Additional metadata
          attendanceRate:
            reportData.summary?.totalEmployees > 0
              ? (
                  ((reportData.summary.presentEmployees || 0) /
                    reportData.summary.totalEmployees) *
                  100
                ).toFixed(1) + '%'
              : '0%',
        },
      })

      return {
        success: true,
        messageId: response.data?.messageId,
        response: response.data,
        emailSent: true,
        timestamp: new Date().toISOString(),
        recipient: reportData.recipientEmail,
      }
    } catch (error) {
      console.error('Failed to send attendance report email:', error)

      return {
        success: false,
        error: error.message,
        emailSent: false,
        timestamp: new Date().toISOString(),
        recipient: reportData.recipientEmail,
      }
    }
  }

  /**
   * Send emails to multiple recipients
   * @param {Object} reportData - Report configuration and data
   * @param {Array<string>} recipients - Array of email addresses
   * @returns {Promise<Array>} Array of sending results
   */
  async sendBatchAttendanceReports(reportData, recipients) {
    const results = []
    const batchSize = 5

    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize)
      const batchPromises = batch.map(async (email) => {
        try {
          const result = await this.sendAttendanceReport({
            ...reportData,
            recipientEmail: email,
          })
          return { email, success: result.success, result }
        } catch (error) {
          return { email, success: false, error: error.message }
        }
      })

      const batchResults = await Promise.all(batchPromises)
      results.push(...batchResults)

      // Rate limiting delay between batches
      if (i + batchSize < recipients.length) {
        await this.delay(1000)
      }
    }

    return results
  }

  /**
   * Send test email with sample data
   * @param {string} recipientEmail
   * @param {string} reportType
   * @returns {Promise<Object>} Test result
   */
  async sendTestEmail(recipientEmail, reportType = 'morning') {
    const testData = this.generateTestData(reportType)

    return await this.sendAttendanceReport({
      ...testData,
      recipientEmail: recipientEmail,
    })
  }

  /**
   * Validate report data before sending
   * @param {Object} reportData - Report data to validate
   */
  validateReportData(reportData) {
    const required = ['recipientEmail', 'subject', 'date']

    for (const field of required) {
      if (!reportData[field]) {
        throw new Error(`Missing required field: ${field}`)
      }
    }

    if (!this.isValidEmail(reportData.recipientEmail)) {
      throw new Error(`Invalid email address: ${reportData.recipientEmail}`)
    }

    // Optional validation for report type
    if (
      reportData.reportType &&
      !['morning', 'evening', 'Morning', 'Evening'].includes(
        reportData.reportType
      )
    ) {
      throw new Error(`Invalid report type: ${reportData.reportType}`)
    }
  }

  /**
   * Generate test data for email testing
   * @param {string} reportType - Type of report
   * @returns {Object} Test data with all required fields
   */
  generateTestData(reportType) {
    const isEvening = reportType.toLowerCase() === 'evening'

    // Generate test attendance table HTML
    const testTableHTML = `
      <table style="width: 100%; border-collapse: collapse; background: white;">
        <thead>
          <tr style="background: #ecf0f1;">
            <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Employee ID</th>
            <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Name</th>
            <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Check-in</th>
            ${
              isEvening
                ? `
            <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Check-out</th>
            <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Hours</th>
            `
                : ''
            }
            <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Status</th>
            <th style="padding: 15px; text-align: left; font-weight: 600; color: #2c3e50; border-bottom: 2px solid #bdc3c7;">Location</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom: 1px solid #ecf0f1;">
            <td style="padding: 15px;"><strong>AFG-M001</strong></td>
            <td style="padding: 15px;">John Doe</td>
            <td style="padding: 15px;">8:15 AM</td>
            ${
              isEvening
                ? `
            <td style="padding: 15px;">5:30 PM</td>
            <td style="padding: 15px;">9h 15m</td>
            `
                : ''
            }
            <td style="padding: 15px;">
              <span style="padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; background: #d4edda; color: #155724;">
                ✅ On Time
              </span>
            </td>
            <td style="padding: 15px;">🏢 Office</td>
          </tr>
          <tr style="border-bottom: 1px solid #ecf0f1;">
            <td style="padding: 15px;"><strong>AFG-M002</strong></td>
            <td style="padding: 15px;">Jane Smith</td>
            <td style="padding: 15px;">9:45 AM</td>
            ${
              isEvening
                ? `
            <td style="padding: 15px;">6:00 PM</td>
            <td style="padding: 15px;">8h 15m</td>
            `
                : ''
            }
            <td style="padding: 15px;">
              <span style="padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; background: #fff3cd; color: #856404;">
                ⏰ Late
              </span>
            </td>
            <td style="padding: 15px;">🏠 Remote</td>
          </tr>
          <tr style="border-bottom: 1px solid #ecf0f1;">
            <td style="padding: 15px;"><strong>AFG-M003</strong></td>
            <td style="padding: 15px;">Mike Johnson</td>
            <td style="padding: 15px;">N/A</td>
            ${
              isEvening
                ? `
            <td style="padding: 15px;">N/A</td>
            <td style="padding: 15px;">0h 0m</td>
            `
                : ''
            }
            <td style="padding: 15px;">
              <span style="padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; background: #f8d7da; color: #721c24;">
                ❌ Absent
              </span>
            </td>
            <td style="padding: 15px;">N/A</td>
          </tr>
        </tbody>
      </table>
    `

    const currentDate = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    return {
      subject: `African Group - Test ${reportType} Attendance Report - ${currentDate}`,
      companyName: 'African Group',
      reportType: reportType.charAt(0).toUpperCase() + reportType.slice(1),
      date: currentDate,
      reportTime: new Date().toLocaleString(),
      totalEmployees: 3,
      presentEmployees: isEvening ? 2 : 2,
      onTimeEmployees: isEvening ? 0 : 1,
      lateEmployees: isEvening ? 0 : 1,
      absentEmployees: isEvening ? 0 : 1,
      checkedOut: isEvening ? 2 : 0,
      stillInOffice: isEvening ? 0 : 0,
      avgWorkingHours: isEvening ? '8h 45m' : '0h 0m',
      isHoliday: false,
      holidayName: '',
      attendanceTable: testTableHTML,
      summary: {
        totalEmployees: 3,
        presentEmployees: 2,
      },
    }
  }

  /**
   * Validate email address format
   * @param {string} email - Email to validate
   * @returns {boolean} Whether email is valid
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  /**
   * Add delay for rate limiting
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} Delay promise
   */
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * Get email sending statistics
   * @returns {Object} Service statistics
   */
  getServiceStats() {
    return {
      initialized: this.isInitialized,
      service: 'NotificationAPI',
      supportedTypes: ['morning', 'evening'],
      maxBatchSize: 5,
      rateLimit: '1 second between batches',
      templateType: 'Dashboard Template with Mustache Variables',
      requiredFields: ['recipientEmail', 'subject', 'date', 'attendanceTable'],
    }
  }
}

// Export singleton instance
export default new EmailService()

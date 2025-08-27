import express from 'express'
import AttendanceController from '../controllers/attendance.controller.js'
import WebAuthnController from '../controllers/device.controller.js'
import ReportController from '../controllers/report.controller.js'
import EmailReportController from '../controllers/email.controller.js'
import { protect, authorize } from '../middlewares/auth.middleware.js'

const router = express.Router()

console.log('🔧 Attendance routes file loading...')

console.log('📧 EmailReportController methods:', {
  sendMorningReport: typeof EmailReportController.sendMorningReport,
  sendEveningReport: typeof EmailReportController.sendEveningReport,
  sendTestReport: typeof EmailReportController.sendTestReport
})

router.use('/reports/*', (req, res, next) => {
  console.log(`📧 Email Report Route Hit: ${req.method} ${req.path}`)
  console.log(`📦 Request Body:`, req.body)
  next()
})

router.post('/register/request', WebAuthnController.registerRequest)
router.post('/register/response', WebAuthnController.registerResponse)

router.post('/signin/request', AttendanceController.signInRequest)
router.post('/signin/response', AttendanceController.signInResponse)

router.get('/credentials/check/:employeeId', AttendanceController.checkEmployeeCredentials)
router.get('/credentials/:employeeId', protect, AttendanceController.getUserCredentials)
router.delete('/credentials/:credentialId', protect, WebAuthnController.removeCredential)

router.get('/daily', protect, ReportController.getDailyAttendance)
router.get('/range', protect, ReportController.getAttendanceByDateRange)
router.get('/stats', protect, ReportController.getAttendanceStats)
router.get('/status', AttendanceController.getUserAttendanceStatus)
router.get('/current-status', protect, AttendanceController.getUserCurrentStatus)
router.get('/daily-all', ReportController.getDailyGeneral)

console.log('🔗 Registering email report routes...')

router.post('/reports/send-morning', (req, res, next) => {
  console.log('🌅 Morning report endpoint hit!')
  console.log('📦 Request body:', req.body)
  EmailReportController.sendMorningReport(req, res, next)
})

router.post('/reports/send-evening', (req, res, next) => {
  console.log('🌆 Evening report endpoint hit!')
  console.log('📦 Request body:', req.body)
  EmailReportController.sendEveningReport(req, res, next)
})

router.post('/reports/test', (req, res, next) => {
  console.log('🧪 Test report endpoint hit!')
  console.log('📦 Request body:', req.body)
  EmailReportController.sendTestReport(req, res, next)
})

router.get('/reports/status', EmailReportController.getEmailServiceStatus)

router.post('/reports/send-morning-manual', protect, authorize('admin', 'manager'), EmailReportController.sendMorningReport)
router.post('/reports/send-evening-manual', protect, authorize('admin', 'manager'), EmailReportController.sendEveningReport)

// Admin routes
router.get('/all', protect, authorize('admin', 'manager'), async (req, res) => {
  return AttendanceController.getAttendanceByDateRange(req, res)
})

router.get('/group-stats', protect, authorize('admin', 'manager'), ReportController.getGroupStats)
router.get('/department-stats', protect, authorize('admin', 'manager'), ReportController.getDepartmentStats)

router.get('/health', (req, res) => {
  console.log('💚 Health check endpoint hit!')
  res.json({
    status: 'active',
    features: {
      webauthnRegistration: true,
      biometricAttendance: true,
      crossPlatformSupport: true,
      simplified: true,
      emailReports: true,
      automatedCronJobs: true,
      batchEmailSending: true,
      holidayDetection: true,
    },
    emailReports: {
      morningReportTime: '09:00 AM',
      eveningReportTime: '06:00 PM',
      scheduleType: 'weekdays-only',
      supportedFormats: ['HTML', 'responsive-design'],
      brandingColors: ['#404040', '#8BC34A', '#E53935'],
    },
    endpoints: {
      manual: {
        sendMorning: '/api/attendance/reports/send-morning-manual',
        sendEvening: '/api/attendance/reports/send-evening-manual',
        test: '/api/attendance/reports/test',
        status: '/api/attendance/reports/status',
      },
      automated: {
        sendMorning: '/api/attendance/reports/send-morning',
        sendEvening: '/api/attendance/reports/send-evening',
      },
    },
    timestamp: new Date().toISOString(),
  })
})

console.log('✅ Attendance routes registered successfully!')

export default router
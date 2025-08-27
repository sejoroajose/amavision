import { useState, useEffect, useRef } from 'react'
import AttendanceTracker from '../components/attendance/AttendanceTracker'
import AttendanceReport from '../components/attendance/AttendanceReport'
import AttendanceStats from '../components/attendance/AttendanceStats'
import Card from '../components/common/Card'
import axios from 'axios'
import { UserSearch, Calendar, CheckCircle } from 'lucide-react'
import QuickAttendanceCheck from '../components/Attendance'

const Attendance = () => {
  const [activeTab, setActiveTab] = useState('tracker')
  const [dateRange, setDateRange] = useState({
    startDate: getFirstDayOfMonth(),
    endDate: getCurrentDate(),
  })
  const [selectedUser, setSelectedUser] = useState(null)
  const [userRole, setUserRole] = useState('employee')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
  const [attendanceComplete, setAttendanceComplete] = useState(null)

  const trackerRef = useRef(null)
  const statsRef = useRef(null)
  const reportRef = useRef(null)
  const checkInOutRef = useRef(null)

  const fetchData = async () => {
    try {
      if (activeTab === 'tracker') {
        trackerRef.current && trackerRef.current.refresh()
      } else if (activeTab === 'stats') {
        if (userRole === 'admin' || userRole === 'manager') {
          await fetchUsers()
        }
        statsRef.current && statsRef.current.refresh()
      } else if (activeTab === 'report') {
        reportRef.current && reportRef.current.refresh()
      }

      checkInOutRef.current && checkInOutRef.current.refresh()
    } catch (error) {
      console.error('Error refreshing data:', error)
    }
  }

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (user && (user.role === 'admin' || user.role === 'manager')) {
      setUserRole(user.role)
      fetchUsers()
    }

    const refreshInterval = setInterval(() => {
      fetchData()
    }, 3000)

    return () => clearInterval(refreshInterval)
  }, [])

  const handleAttendanceComplete = (attendanceData) => {
    setAttendanceComplete(attendanceData)

    // Clear the notification after 10 seconds
    setTimeout(() => {
      setAttendanceComplete(null)
    }, 10000)
  }

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const response = await axios.get(
        'https://african-group-qk4l.onrender.com/api/users',
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      )
      setUsers(response.data)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
    }
  }

  function getCurrentDate() {
    const date = new Date()
    return date.toISOString().split('T')[0]
  }

  function getFirstDayOfMonth() {
    const date = new Date()
    date.setDate(1)
    return date.toISOString().split('T')[0]
  }

  const handleDateChange = (e) => {
    const { name, value } = e.target
    setDateRange((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const formatDateRange = () => {
    const start = new Date(dateRange.startDate).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    })
    const end = new Date(dateRange.endDate).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    return `${start} - ${end}`
  }

  return (
    <div className="">
      <h1 className="text-xl sm:text-2xl font-bold text-brand-deep dark:text-lemon mb-4 sm:mb-6">
        Attendance Management
      </h1>

      {attendanceComplete?.success && (
          <div className="fixed top-4 right-4 z-50 bg-green-50 dark:bg-green-900 border border-green-200 dark:border-green-700 text-green-700 dark:text-green-300 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2 animate-slide-in theme-transition">
            <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            <div>
              <p className="font-medium">
                {attendanceComplete.type === 'sign-in'
                  ? 'Signed In'
                  : 'Signed Out'}{' '}
                Successfully!
              </p>
              <p className="text-sm text-green-600 dark:text-green-400">
                {attendanceComplete.employeeName} •{' '}
                {attendanceComplete.locationType} • {attendanceComplete.time}
              </p>
            </div>
          </div>
        )}

        {/* Quick Attendance Check */}
        <div className="mb-8">
          <QuickAttendanceCheck
            onAttendanceComplete={handleAttendanceComplete}
          />
        </div>

      <Card className="mb-4 sm:mb-6 overflow-x-auto">
        <div className="border-b border-gray-200 dark:border-gray-700 w-full">
          <nav className="flex flex-nowrap whitespace-nowrap overflow-x-auto hide-scrollbar">
            <button
              className={`py-3 px-3 sm:py-4 sm:px-6 text-sm sm:text-base ${
                activeTab === 'tracker'
                  ? 'border-b-2 border-green-500 font-medium text-brand-deep dark:text-green-300'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
              onClick={() => setActiveTab('tracker')}
            >
              Records
            </button>
            <button
              className={`py-3 px-3 sm:py-4 sm:px-6 text-sm sm:text-base ${
                activeTab === 'stats'
                  ? 'border-b-2 border-green-500 font-medium text-brand-deep dark:text-green-300'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
              onClick={() => setActiveTab('stats')}
            >
              Statistics
            </button>
            <button
              className={`py-3 px-3 sm:py-4 sm:px-6 text-sm sm:text-base ${
                activeTab === 'report'
                  ? 'border-b-2 border-green-500 font-medium text-brand-deep dark:text-green-300'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
              onClick={() => setActiveTab('report')}
            >
              Reports
            </button>
          </nav>
        </div>
      </Card>

      {activeTab === 'tracker' && <AttendanceTracker />}
      {activeTab === 'report' && <AttendanceReport />}

      {activeTab === 'stats' && (
        <div className="space-y-4 sm:space-y-6">
          <AttendanceStats dateRange={dateRange} userId={selectedUser} />
        </div>
      )}
    </div>
  )
}

export default Attendance

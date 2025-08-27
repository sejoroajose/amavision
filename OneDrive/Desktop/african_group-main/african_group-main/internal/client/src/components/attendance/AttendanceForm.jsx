import React, { useState, useEffect, useCallback } from 'react'
import {
  Building,
  MapPin,
  Users,
  Clock,
  Sun,
  Moon,
  X,
  CheckCircle,
  Calendar,
  AlertTriangle,
} from 'lucide-react'
import checkInOutService from '../../services/checkInService'

const LocationTypeButton = ({ type, currentType, icon, onClick, label }) => (
  <button
    onClick={() => onClick(type)}
    className={`flex items-center justify-center w-full sm:w-auto px-6 py-3 rounded-lg transition-all duration-200 ease-out ${
      currentType === type
        ? 'bg-green-500 text-white shadow-md'
        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
    } focus:outline-none focus:ring-2 focus:ring-blue-500`}
    aria-label={`Select ${label} location`}
  >
    {icon}
    <span className="ml-2 text-base">{label}</span>
  </button>
)

const LoadingSpinner = () => (
  <svg
    className="animate-spin h-5 w-5 text-white"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
)

// Success messages
const SIGN_IN_MESSAGES = [
  'Today is a great day to make an impact! Welcome!',
  'Rise and shine! Your contributions are valued today and always.',
  "Good morning! Ready to conquer today's challenges?",
  'Welcome! Your presence makes our team stronger.',
  "Another day, another opportunity to excel. Let's do this!",
]

const SIGN_OUT_MESSAGES = [
  'Have a wonderful evening! Rest well and recharge.',
  'Great job today! Enjoy your well-deserved time off.',
  'Your contributions today made a difference. Have a lovely evening!',
  'Time to relax and rejuvenate. See you soon!',
  'Thank you for your hard work today. Enjoy your evening!',
]

const getRandomMessage = (messageArray) => {
  const randomIndex = Math.floor(Math.random() * messageArray.length)
  return messageArray[randomIndex]
}

const AttendanceForm = ({
  user,
  locationType,
  setLocationType,
  onScanQrRequest,
  onAttendanceSuccess, 
  attendanceType: propAttendanceType,
  onSubmit: propOnSubmit, 
  loading: propLoading, 
  lastAttendance: propLastAttendance, 
}) => {
  const [attendanceType, setAttendanceType] = useState(
    propAttendanceType || 'sign-in'
  )
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(propLoading || false)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [lastAttendance, setLastAttendance] = useState(
    propLastAttendance || null
  )
  const [authError, setAuthError] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    if (propAttendanceType !== undefined) {
      setAttendanceType(propAttendanceType)
    }
  }, [propAttendanceType])

  useEffect(() => {
    if (propLoading !== undefined) {
      setLoading(propLoading)
    }
  }, [propLoading])

  useEffect(() => {
    if (propLastAttendance !== undefined) {
      setLastAttendance(propLastAttendance)
    }
  }, [propLastAttendance])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 60000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const handleAuthRequired = (event) => {
      console.log('Authentication required event received:', event.detail)
      setAuthError(true)
      setError(
        'Your session has expired. Please refresh the page and log in again.'
      )
    }

    document.addEventListener('app:auth-required', handleAuthRequired)

    return () => {
      document.removeEventListener('app:auth-required', handleAuthRequired)
    }
  }, [])

  const formattedTime = useCallback(() => {
    return currentTime.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }, [currentTime])

  const formattedDate = useCallback(() => {
    return currentTime.toLocaleDateString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }, [currentTime])

  useEffect(() => {
    if (user && user.employeeId && !authError && !propAttendanceType) {
      checkAttendanceStatus()
      fetchLastAttendance()
    }
  }, [user, locationType, authError])

  const checkAttendanceStatus = async () => {
    try {
      if (!user || !user.employeeId) {
        console.error('Cannot check attendance status: missing employeeId')
        return
      }

      setError('') 
      setAuthError(false)

      const type = await checkInOutService.determineAttendanceType(
        user.employeeId,
        locationType
      )
      setAttendanceType(type)
      setRetryCount(0)
    } catch (error) {
      console.error('Error checking attendance status:', error)

      if (error.message.includes('Authentication required')) {
        setAuthError(true)
        setError(
          'Authentication required. Please refresh the page and log in again.'
        )
      } else {
        setAttendanceType('sign-in')
        setError(
          'Unable to check current status. You can still mark attendance.'
        )

        if (retryCount < 2) {
          setTimeout(() => {
            setRetryCount((prev) => prev + 1)
            checkAttendanceStatus()
          }, 3000)
        }
      }
    }
  }

  const fetchLastAttendance = async () => {
    try {
      if (!user || !user.employeeId || authError) return

      const lastRecord = await checkInOutService.getLastAttendanceRecord(
        user.employeeId
      )
      setLastAttendance(lastRecord)
    } catch (error) {
      console.error('Error fetching last attendance:', error)
    }
  }

  const getLocationData = async () => {
    if (['office', 'site'].includes(locationType)) {
      try {
        const location = await checkInOutService.getCurrentLocation()

        return {
          ...location,
          address: '',
          locationType: locationType,
        }
      } catch (error) {
        console.error('Error getting location:', error)
        throw new Error(
          'Location access is required for office/site attendance'
        )
      }
    } else if (locationType === 'remote') {
      return {
        latitude: null,
        longitude: null,
        address: 'Remote Location',
        locationType: locationType,
      }
    }
  }

  const handleAttendanceSubmit = async (retryAttempt = 0) => {
    try {
      if (!user || !user.employeeId) {
        throw new Error('Employee ID is required for attendance')
      }

      if (authError) {
        setError('Please refresh the page and log in again to mark attendance.')
        return
      }

      if (propOnSubmit && typeof propOnSubmit === 'function') {
        return await propOnSubmit(retryAttempt)
      }

      setError('')
      setLoading(true)

      const locationData = await getLocationData()

      const result = await checkInOutService.recordAttendance(
        user.employeeId,
        attendanceType,
        locationData
      )

      if (result) {
        const messageType =
          attendanceType === 'sign-in' ? SIGN_IN_MESSAGES : SIGN_OUT_MESSAGES
        const successMessage = getRandomMessage(messageType)

        setAttendanceType(attendanceType === 'sign-in' ? 'sign-out' : 'sign-in')
        fetchLastAttendance()

        if (onAttendanceSuccess && typeof onAttendanceSuccess === 'function') {
          onAttendanceSuccess(successMessage, attendanceType)
        }
      }
    } catch (error) {
      console.error('Error marking attendance:', error)

      if (error.message.includes('Authentication required')) {
        setAuthError(true)
        setError(
          'Your session has expired. Please refresh the page and log in again.'
        )
      } else if (error.message.includes('Location access')) {
        setError(
          'Location access is required for this type of attendance. Please enable location services and try again.'
        )
      } else if (error.message.includes('network') && retryAttempt === 0) {
        setError('Network issue detected. Retrying...')
        setTimeout(() => handleAttendanceSubmit(1), 2000)
      } else {
        setError(`Failed to mark attendance: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleRefreshPage = () => {
    window.location.reload()
  }

  const getTimeIcon = () => {
    const hour = currentTime.getHours()
    return hour < 12 ? (
      <Sun className="h-5 w-5 mr-2 text-blue-500" />
    ) : hour < 18 ? (
      <Sun className="h-5 w-5 mr-2 text-yellow-500" />
    ) : (
      <Moon className="h-5 w-5 mr-2 text-indigo-500" />
    )
  }

  const getGreeting = () => {
    const hour = currentTime.getHours()
    if (hour < 12) return 'Good Morning!'
    if (hour < 18) return 'Good Afternoon!'
    return 'Good Evening!'
  }

  const getButtonText = () => {
    if (loading) {
      return (
        <span className="flex items-center">
          <LoadingSpinner />
          <span className="ml-2">Processing...</span>
        </span>
      )
    }

    return attendanceType === 'sign-out' ? 'Sign Out' : 'Sign In'
  }

  const formatTime = (dateString) => {
    if (!dateString) return 'N/A'

    const date = new Date(dateString)
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  return (
    <div className="space-y-6">
      {authError && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
          <div className="flex items-start">
            <AlertTriangle className="h-5 w-5 mr-3 mt-0.5 text-red-500" />
            <div className="flex-grow">
              <h4 className="font-medium mb-1">Session Expired</h4>
              <p className="text-sm mb-3">
                Your session has expired. Please refresh the page and log in
                again to continue.
              </p>
              <button
                onClick={handleRefreshPage}
                className="bg-red-600 text-white px-4 py-2 rounded-md text-sm hover:bg-red-700 transition-colors"
              >
                Refresh Page
              </button>
            </div>
          </div>
        </div>
      )}

      {error && !authError && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex items-start">
          <div className="flex-shrink-0 mt-0.5">
            <X className="h-5 w-5" />
          </div>
          <div className="ml-3 flex-grow text-sm">{error}</div>
          <button
            onClick={() => setError('')}
            className="ml-auto flex-shrink-0 text-red-500 hover:text-red-700"
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div
        className={`p-5 bg-white border border-gray-200 rounded-xl shadow-sm ${
          authError ? 'opacity-50' : ''
        }`}
      >
        <div className="text-center">
          <div className="inline-block p-2 bg-blue-500 rounded-full mb-2">
            {locationType === 'office' ? (
              <Building className="h-6 w-6 text-white" />
            ) : locationType === 'site' ? (
              <MapPin className="h-6 w-6 text-white" />
            ) : (
              <Users className="h-6 w-6 text-white" />
            )}
          </div>
          <h3 className="font-bold text-gray-800 text-lg">
            {locationType === 'office'
              ? 'Office Attendance'
              : locationType === 'site'
              ? 'Site Attendance'
              : 'Remote Work'}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            {locationType === 'office'
              ? 'Scan QR code for office attendance'
              : locationType === 'site'
              ? 'Your location will be recorded for site attendance'
              : 'Working remotely today'}
          </p>
        </div>
      </div>

      <div
        className={`p-5 rounded-xl shadow-md border ${
          attendanceType === 'sign-in'
            ? 'bg-red-50 border-red-200'
            : 'bg-green-50 border-green-200'
        } ${authError ? 'opacity-50' : ''}`}
      >
        <div className="font-medium text-center mb-3 text-gray-800">
          Current Status
        </div>
        <div
          className={`text-center p-3 rounded-full mb-3 flex items-center justify-center ${
            attendanceType === 'sign-in'
              ? 'bg-red-100 text-red-700'
              : 'bg-green-100 text-green-700'
          }`}
        >
          {attendanceType === 'sign-in' ? (
            <>
              <X className="h-5 w-5 mr-2" />
              <span className="font-medium">Signed Out</span>
            </>
          ) : (
            <>
              <CheckCircle className="h-5 w-5 mr-2" />
              <span className="font-medium">Signed In</span>
            </>
          )}
        </div>

        {lastAttendance && (
          <div className="text-xs text-gray-500 text-center">
            Last {attendanceType === 'sign-in' ? 'sign-out' : 'sign-in'} at:{' '}
            {formatTime(lastAttendance.timestamp)}
          </div>
        )}
      </div>

      {locationType === 'office' ? (
        <button
          onClick={onScanQrRequest}
          disabled={authError}
          className={`w-full py-4 px-6 rounded-xl transition-all transform hover:-translate-y-1 bg-blue-500 text-white shadow-lg hover:shadow-xl flex items-center justify-center font-medium text-sm ${
            authError
              ? 'opacity-50 cursor-not-allowed hover:transform-none'
              : ''
          }`}
        >
          <svg
            className="h-6 w-6 mr-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"
            />
          </svg>
          Scan QR Code
        </button>
      ) : (
        <button
          onClick={handleAttendanceSubmit}
          disabled={loading || authError}
          className={`w-full py-4 px-6 rounded-xl transition-all transform hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center font-medium text-lg ${
            attendanceType === 'sign-in'
              ? 'bg-blue-500 text-white'
              : 'bg-red-500 text-white'
          } shadow-lg hover:shadow-xl`}
        >
          {getButtonText()}
        </button>
      )}
    </div>
  )
}

export default AttendanceForm

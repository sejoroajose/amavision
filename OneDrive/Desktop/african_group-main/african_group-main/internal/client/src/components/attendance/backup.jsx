import React, { useState, useEffect, useCallback } from 'react'
import { Coffee, Calendar } from 'lucide-react'
import Card from '../common/Card'
import useAuth from '../../hooks/useAuth'
import { useMobileDetection } from '../../hooks/useMobileDetection'
import { useDeviceRegistration } from '../../hooks/useDeviceRegistration'
import EnhancedDeviceRegistration from './EnhancedDeviceRegistration'
import EnhancedAttendanceForm from './EnhancedAttendanceForm'
import AttendanceScanner from './AttendanceScanner'
import { ErrorMessage, SuccessMessage } from './StatusMessages'
import checkInOutService from '../../services/checkInService'

const ATTENDANCE_QR_CODE =
  'At African Group, our core mission is to deliver unparalleled excellence in every project we undertake. We provide a comprehensive suite of exceptional services spanning surveying, mapping, real estate, construction, and innovative agro solutions. Our commitment extends across the diverse landscapes of Africa, reaching further to engage with opportunities beyond the continent. We strive to be instrumental in fostering sustainable development and tangible progress for the communities and clients we serve. Partner with African Group for solutions that build value, drive success, and contribute to a thriving future, both locally and globally.'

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

const CheckInOut = () => {
  const { user } = useAuth()

  const {
    deviceInfo,
    webAuthnSupport,
    isMobileDevice,
    supportsWebAuthn,
    isReady: deviceDetectionReady,
  } = useMobileDetection()

  const {
    isDeviceRegistered,
    registrationInProgress,
    error: registrationError,
    loading: registrationLoading,
    registerDevice,
    checkDeviceRegistration,
    clearError: clearRegistrationError,
  } = useDeviceRegistration(user)

  const [locationType, setLocationType] = useState('office')
  const [attendanceType, setAttendanceType] = useState('sign-in')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())

  const [showScanner, setShowScanner] = useState(false)
  const [isQrScanned, setIsQrScanned] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (user && deviceDetectionReady) {
      checkDeviceRegistration()
    }
  }, [user, deviceDetectionReady, checkDeviceRegistration])

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000)
      return () => clearTimeout(timer)
    }
  }, [error])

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

  const handleDeviceRegistration = useCallback(
    async (deviceInfo) => {
      try {
        const result = await registerDevice(deviceInfo)
        if (result?.success) {
          setSuccess(true)
          setSuccessMessage(result.message)
        }
      } catch (error) {
        console.error('Registration failed:', error)
      }
    },
    [registerDevice]
  )

  const getLocationData = useCallback(async () => {
    try {
      if (['office', 'site'].includes(locationType)) {
        try {
          const location = await checkInOutService.getCurrentLocation()
          return {
            ...location,
            address: '',
            locationType: locationType,
            notes: '',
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
          locationType: 'remote',
          notes: 'Working remotely',
        }
      }
    } catch (error) {
      console.error('Error in getLocationData:', error)
      throw error
    }
  }, [locationType])

  const handleAttendanceSubmit = useCallback(async () => {
    try {
      if (!user) {
        throw new Error('User is not authenticated')
      }

      const employeeId =
        user.employeeId || user.employee_id || user.id || user._id

      if (!employeeId) {
        throw new Error('Could not determine employee ID for attendance')
      }

      const isRegistered = await checkDeviceRegistration()
      if (!isRegistered) {
        throw new Error(
          'Device is not registered. Please register your device first.'
        )
      }

      setError('')
      setLoading(true)
      setSuccess(false)

      const locationData = await getLocationData()

      console.log(
        `Recording attendance with biometric verification for employee: ${employeeId}`
      )
      console.log('Location data:', locationData)

      const result = await checkInOutService.recordAttendance(
        employeeId,
        attendanceType,
        locationData
      )

      if (result) {
        setSuccess(true)
        const messageType =
          attendanceType === 'sign-in' ? SIGN_IN_MESSAGES : SIGN_OUT_MESSAGES
        setSuccessMessage(getRandomMessage(messageType))

        const newType = attendanceType === 'sign-in' ? 'sign-out' : 'sign-in'
        setAttendanceType(newType)

        if (locationType === 'office') {
          setIsQrScanned(false)
          setShowScanner(false)
        }
      }
    } catch (error) {
      console.error('Error marking attendance:', error)

      if (
        error.message.includes('cancelled') ||
        error.message.includes('NotAllowedError')
      ) {
        setError(
          'Biometric authentication was cancelled. Please try again and use your fingerprint/face recognition when prompted.'
        )
      } else if (error.message.includes('timeout')) {
        setError(
          'Authentication timed out. Please try again and respond to the biometric prompt quickly.'
        )
      } else if (
        error.message.includes('biometric') ||
        error.message.includes('WebAuthn')
      ) {
        setError(
          'Biometric authentication failed. Please ensure you use your registered fingerprint/face recognition and try again.'
        )
      } else if (error.message.includes('not registered')) {
        setError(
          'Device registration issue detected. Please re-register your device.'
        )
        setTimeout(() => checkDeviceRegistration(), 1000)
      } else if (error.message.includes('Location access')) {
        setError(
          'Location access is required for office/site attendance. Please allow location access and try again.'
        )
      } else {
        setError(`Failed to mark attendance: ${error.message}`)
      }
    } finally {
      setLoading(false)
    }
  }, [
    user,
    attendanceType,
    locationType,
    getLocationData,
    checkDeviceRegistration,
  ])

  const handleQrCodeScanned = useCallback(
    (decodedText) => {
      setShowScanner(false)
      setIsQrScanned(true)

      if (decodedText === ATTENDANCE_QR_CODE) {
        handleAttendanceSubmit()
      } else {
        setError(
          'Invalid QR code. Please scan the official attendance QR code.'
        )
      }
    },
    [handleAttendanceSubmit]
  )

  const startScanner = useCallback(() => {
    setShowScanner(true)
    setError('')
  }, [])

  const handleReset = useCallback(() => {
    setSuccess(false)
    setError('')
    setIsQrScanned(false)
    setShowScanner(false)
    clearRegistrationError()
  }, [clearRegistrationError])

  if (!deviceDetectionReady) {
    return (
      <div className="container mx-auto">
        <Card>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Detecting device capabilities...</p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto">
      <Card>
        <div className="text-center mb-6">
          <div className="flex flex-col items-center justify-center space-y-1">
            <div className="flex items-center space-x-2">
              <Calendar size={20} />
              <span className="text-lg">{formattedDate()}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Coffee size={20} />
              <span className="text-lg">{formattedTime()}</span>
            </div>
          </div>
        </div>

        {(error || registrationError) && (
          <ErrorMessage message={error || registrationError} />
        )}

        {success && <SuccessMessage message={successMessage} />}

        {!isDeviceRegistered ? (
          <EnhancedDeviceRegistration
            user={user}
            loading={registrationLoading}
            deviceInfo={deviceInfo}
            webAuthnSupport={webAuthnSupport}
            error={registrationError}
            onRegister={handleDeviceRegistration}
            onClearError={clearRegistrationError}
          />
        ) : showScanner ? (
          <AttendanceScanner
            onResult={handleQrCodeScanned}
            onCancel={handleReset}
          />
        ) : locationType === 'office' && !isQrScanned ? (
          <div className="text-center">
            <button
              onClick={startScanner}
              disabled={loading}
              className="flex items-center justify-center w-full px-4 py-2 bg-[var(--bg-accent)] text-[var(--text-on-accent)] rounded-md hover:bg-primary-dark transition duration-200 disabled:opacity-50"
            >
              <QrCode className="mr-2" size={20} />
              Scan QR Code for{' '}
              {attendanceType === 'sign-in' ? 'Sign In' : 'Sign Out'}
            </button>
          </div>
        ) : (
          <EnhancedAttendanceForm
            user={user}
            locationType={locationType}
            setLocationType={setLocationType}
            attendanceType={attendanceType}
            loading={loading}
            deviceInfo={deviceInfo}
            onSubmit={handleAttendanceSubmit}
            error={error}
          />
        )}

        {success && (
          <div className="mt-4 text-center">
            <button
              onClick={handleReset}
              className="text-sm text-blue-600 hover:text-blue-800 underline"
            >
              Continue with another action
            </button>
          </div>
        )}
      </Card>
    </div>
  )
}

export default CheckInOut

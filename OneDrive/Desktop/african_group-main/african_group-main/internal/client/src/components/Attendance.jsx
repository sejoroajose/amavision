import React, { useState, useEffect } from 'react'
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import {
  Fingerprint,
  AlertCircle,
  CheckCircle,
  QrCode,
  Clock,
  MapPin,
  Building,
  Home,
  UserPlus,
  Shield,
  ArrowRight,
} from 'lucide-react'
import EnhancedAttendanceService from '../services/attendanceService'
import webauthnService from '../services/webauthnService'

const ATTENDANCE_QR_CODE =
  'At African Group, our core mission is to deliver unparalleled excellence in every project we undertake. We provide a comprehensive suite of exceptional services spanning surveying, mapping, real estate, construction, and innovative agro solutions. Our commitment extends across the diverse landscapes of Africa, reaching further to engage with opportunities beyond the continent. We strive to be instrumental in fostering sustainable development and tangible progress for the communities and clients we serve. Partner with African Group for solutions that build value, drive success, and contribute to a thriving future, both locally and globally.'

const SIGN_IN_MESSAGES = [
  'Welcome! Ready to make an impact today!',
  'Good morning! Your contributions matter.',
  "Great to see you! Let's have a productive day.",
  'Welcome back! Time to excel together.',
  "Ready for another amazing day? Let's go!",
]

const SIGN_OUT_MESSAGES = [
  'Great work today! Have a wonderful evening.',
  'Well done! Enjoy your time off.',
  'Thank you for your dedication today.',
  'Rest well and recharge for tomorrow!',
  'Excellent work! Have a great evening.',
]

const LOCATION_TYPES = [
  {
    id: 'office',
    name: 'Office',
    icon: Building,
    description: 'Working from office location',
    requiresQR: true,
    color: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'site',
    name: 'Site',
    icon: MapPin,
    description: 'Working from project site',
    requiresQR: false,
    color: 'text-orange-600 dark:text-orange-400',
  },
  {
    id: 'remote',
    name: 'Remote',
    icon: Home,
    description: 'Working from home/remote',
    requiresQR: false,
    color: 'text-green-600 dark:text-green-400',
  },
]

const QuickAttendanceCheck = ({ onAttendanceComplete }) => {
  const [step, setStep] = useState('location')
  const [locationType, setLocationType] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [employeeData, setEmployeeData] = useState(null)
  const [attendanceType, setAttendanceType] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [scannerReady, setScannerReady] = useState(false)
  const [registrationStep, setRegistrationStep] = useState('instructions')

  useEffect(() => {
    if (step === 'scan' && locationType === 'office') {
      const scanner = new Html5QrcodeScanner('qr-reader', {
        qrbox: { width: 250, height: 250 },
        fps: 5,
        disableScanFile: true,
        rememberLastUsedCamera: true,
        showTorchButtonIfSupported: true,
        verbose: false,
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      })

      setTimeout(() => {
        const style = document.createElement('style')
        style.textContent = `
          #qr-reader__scan_region {
            background: transparent !important;
            border-radius: 12px !important;
            border: 2px solid #263238 !important;
          }
          #qr-reader__dashboard_section_csr button {
            background: #263238 !important;
            color: white !important;
            padding: 8px 16px !important;
            border-radius: 8px !important;
            margin: 8px 4px !important;
            font-weight: 500 !important;
            font-size: 14px !important;
            border: none !important;
          }
          #qr-reader__dashboard_section_csr button:hover {
            background: #8BC34A !important;
          }
          #qr-reader__dashboard_section_swaplink,
          #qr-reader__dashboard_section_fileselection,
          #qr-reader__filescan_input,
          #qr-reader__filescan_input_label,
          input[type="file"],
          .custom-file-input {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
          }
          #qr-reader__dashboard_section > div:nth-child(2) {
            display: none !important;
          }
          #qr-reader__dashboard_section_fsr {
            display: none !important;
          }
        `
        document.head.appendChild(style)
        setScannerReady(true)
      }, 100)

      scanner.render(
        (result) => {
          if (result === ATTENDANCE_QR_CODE) {
            scanner.clear()
            setStep('input')
          }
        },
        (err) => {
          console.warn('QR Scanner:', err)
        }
      )

      return () => {
        scanner.clear()
        const styles = document.querySelectorAll('style')
        styles.forEach((style) => {
          if (style.textContent.includes('#qr-reader')) {
            style.remove()
          }
        })
      }
    }
  }, [step, locationType])

  const handleLocationSelect = (locationId) => {
    setLocationType(locationId)
    const selectedLocation = LOCATION_TYPES.find((loc) => loc.id === locationId)

    if (selectedLocation.requiresQR) {
      setStep('scan')
    } else {
      setStep('input')
    }
  }

  const handleEmployeeSubmit = async (e) => {
    e.preventDefault()
    if (!employeeId.trim()) return

    setLoading(true)
    setError('')
    setStep('processing')

    try {
      const upperEmployeeId = employeeId.toUpperCase()

      const response = await fetch(
        'https://african-group-qk4l.onrender.com/api/users/find-by-id',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employee_id: upperEmployeeId }),
        }
      )

      if (!response.ok) {
        throw new Error('Employee not found. Please check your ID.')
      }

      const employeeResponse = await response.json()
      setEmployeeData(employeeResponse.data)

      const credentialsCheck = await webauthnService.checkEmployeeCredentials(
        upperEmployeeId
      )

      if (!credentialsCheck.hasCredentials) {
        console.log(
          'Employee needs registration, switching to registration flow'
        )
        setStep('registration')
        setRegistrationStep('instructions')
        setLoading(false)
        return
      }

      const readiness = await EnhancedAttendanceService.checkEmployeeReadiness(
        upperEmployeeId
      )

      if (!readiness.ready && !readiness.needsRegistration) {
        throw new Error(`System not ready: ${readiness.issues.join(', ')}`)
      }

      const status = await EnhancedAttendanceService.getAttendanceStatus(
        upperEmployeeId
      )
      const type = status.isCheckedIn ? 'sign-out' : 'sign-in'
      setAttendanceType(type)

      const result = await EnhancedAttendanceService.recordAttendance(
        upperEmployeeId,
        type,
        locationType,
        {
          requireHighAccuracy: locationType !== 'remote',
          notes: `${locationType} attendance ${
            locationType === 'office' ? 'via QR scan' : ''
          }`,
        }
      )

      const messages = type === 'sign-in' ? SIGN_IN_MESSAGES : SIGN_OUT_MESSAGES
      const randomMessage =
        messages[Math.floor(Math.random() * messages.length)]

      setSuccess(randomMessage)
      setStep('success')

      if (onAttendanceComplete) {
        onAttendanceComplete({
          success: true,
          employeeName: employeeResponse.data?.fullName || 'Employee',
          type,
          locationType,
          time: new Date().toLocaleTimeString(),
        })
      }

      setTimeout(() => {
        resetComponent()
      }, 4000)
    } catch (error) {
      console.error('Attendance error:', error)
      
      const displayMessage = getDisplayErrorMessage(error)
      setError(displayMessage)
      setStep('error')
    
      setTimeout(() => {
        resetComponent()
      }, 5000)
    } finally {
      setLoading(false)
    }
  }


const getDisplayErrorMessage = (error) => {
  let errorMessage = 'An unexpected error occurred. Please try again.'
  
  // Extract the actual error message
  if (typeof error === 'string') {
    errorMessage = error
  } else if (error?.message) {
    errorMessage = error.message
  } else if (error?.error) {
    errorMessage = error.error
  }
  
  const lowerError = errorMessage.toLowerCase()
  
  if (lowerError.includes('same location type')) {
    return 'You need to sign out from the same location where you signed in. Please select the correct location type.'
  }
  
  if (lowerError.includes('already signed in')) {
    return 'You are already signed in. Please sign out first before signing in again.'
  }
  
  if (lowerError.includes('already signed out')) {
    return 'You are already signed out. Please sign in first.'
  }
  
  if (lowerError.includes('employee not found')) {
    return 'Employee ID not found. Please check your ID and try again.'
  }
  
  if (lowerError.includes('invalid credentials')) {
    return 'Invalid authentication. Please try the biometric authentication again.'
  }
  
  if (lowerError.includes('location type')) {
    return errorMessage
  }
  
  return errorMessage
}



  const handleRegistration = async () => {
    try {
      setRegistrationStep('processing')

      console.log('Starting registration for:', employeeId.toUpperCase())

      const result = await webauthnService.registerCredential(
        employeeId.toUpperCase()
      )

      console.log('Registration completed successfully:', result)

      setRegistrationStep('completed')

      setTimeout(async () => {
        try {
          const readiness =
            await EnhancedAttendanceService.checkEmployeeReadiness(
              employeeId.toUpperCase()
            )

          if (!readiness.ready) {
            throw new Error(`System not ready: ${readiness.issues.join(', ')}`)
          }

          const status = await EnhancedAttendanceService.getAttendanceStatus(
            employeeId.toUpperCase()
          )
          const type = status.isCheckedIn ? 'sign-out' : 'sign-in'
          setAttendanceType(type)

          const attendanceResult =
            await EnhancedAttendanceService.recordAttendance(
              employeeId.toUpperCase(),
              type,
              locationType,
              {
                requireHighAccuracy: locationType !== 'remote',
                notes: `${locationType} attendance ${
                  locationType === 'office' ? 'via QR scan' : ''
                } - First time registration`,
              }
            )

          const messages =
            type === 'sign-in' ? SIGN_IN_MESSAGES : SIGN_OUT_MESSAGES
          const randomMessage =
            messages[Math.floor(Math.random() * messages.length)]

          setSuccess(randomMessage)
          setStep('success')

          if (onAttendanceComplete) {
            onAttendanceComplete({
              success: true,
              employeeName: employeeData?.fullName || 'Employee',
              type,
              locationType,
              time: new Date().toLocaleTimeString(),
              isFirstTime: true,
            })
          }

          setTimeout(() => {
            resetComponent()
          }, 4000)
        } catch (attendanceError) {
          console.error('Post-registration attendance error:', attendanceError)
          setError(attendanceError.message)
          setStep('error')
          setTimeout(() => {
            resetComponent()
          }, 5000)
        }
      }, 2000)
    } catch (error) {
      console.error('Registration error:', error)
      setError(error.message)
      setStep('error')
      setTimeout(() => {
        resetComponent()
      }, 5000)
    }
  }

  

  const resetComponent = () => {
    setStep('location')
    setLocationType('')
    setEmployeeId('')
    setEmployeeData(null)
    setAttendanceType('')
    setError('')
    setSuccess('')
    setLoading(false)
    setScannerReady(false)
    setRegistrationStep('instructions')
  }

  const renderStepContent = () => {
    switch (step) {
      case 'location':
        return (
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <MapPin className="h-8 w-8 text-[#263238] dark:text-[#8BC34A]" />
            </div>
            <h3 className="text-lg font-semibold text-[#263238] dark:text-white mb-2">
              Welcome to work
            </h3>
            <p className="text-xs text-muted italic text-gray-600 dark:text-gray-300 ">
              Cheers to doing more together!
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300 mt-4 mb-4">
              Choose where you're working today
            </p>

            <div className="space-y-3">
              {LOCATION_TYPES.map((location) => {
                const IconComponent = location.icon
                return (
                  <button
                    key={location.id}
                    onClick={() => handleLocationSelect(location.id)}
                    className="w-full p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:border-[#8BC34A] dark:hover:border-[#8BC34A] hover:bg-gray-50 dark:hover:bg-gray-700 transition-all group bg-white dark:bg-gray-800"
                  >
                    <div className="flex items-center space-x-3">
                      <IconComponent className={`h-6 w-6 ${location.color}`} />
                      <div className="text-left flex-1">
                        <div className="font-medium text-gray-900 dark:text-white group-hover:text-[#263238] dark:group-hover:text-[#8BC34A]">
                          {location.name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {location.description}
                        </div>
                      </div>
                      {location.requiresQR && (
                        <QrCode className="h-4 w-4 text-gray-400 dark:text-gray-500" />
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )

      case 'scan':
        return (
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <QrCode className="h-12 w-12 text-[#263238] dark:text-[#8BC34A]" />
            </div>
            <h3 className="text-lg font-semibold text-[#263238] dark:text-white mb-2">
              Scan Office QR Code
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Point your camera at the QR code at the office entrance
            </p>
            <div id="qr-reader" className="w-full max-w-sm mx-auto" />
            {!scannerReady && (
              <div className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                Initializing camera...
              </div>
            )}
            <button
              onClick={resetComponent}
              className="mt-4 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 underline"
            >
              Change location
            </button>
          </div>
        )

      case 'input':
        const selectedLocation = LOCATION_TYPES.find(
          (loc) => loc.id === locationType
        )
        const IconComponent = selectedLocation?.icon || Fingerprint

        return (
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <Fingerprint className="h-12 w-12 text-[#8BC34A] dark:text-[#8BC34A]" />
            </div>
            <h3 className="text-lg font-semibold text-[#263238] dark:text-white mb-2">
              Enter Employee ID
            </h3>
            <div className="flex items-center justify-center space-x-2 mb-4">
              <IconComponent
                className={`h-4 w-4 ${
                  selectedLocation?.color || 'text-gray-500'
                }`}
              />
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {selectedLocation?.name} attendance • Use biometric
                authentication
              </p>
            </div>

            <form onSubmit={handleEmployeeSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Enter Employee ID"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#8BC34A] focus:border-[#8BC34A] dark:bg-gray-700 dark:text-white transition-colors"
                autoFocus
                disabled={loading}
              />
              <button
                type="submit"
                disabled={!employeeId.trim() || loading}
                className="w-full bg-[#8BC34A] hover:bg-[#263238] dark:hover:bg-[#263238] text-white font-medium py-3 px-4 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing...' : 'Sign Attendance'}
              </button>
            </form>

            <button
              onClick={resetComponent}
              className="mt-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 underline"
            >
              Change location
            </button>
          </div>
        )

      case 'registration':
        return (
          <div className="text-center">
            {registrationStep === 'instructions' && (
              <>
                <div className="flex justify-center mb-4">
                  <div className="rounded-full bg-blue-100 dark:bg-blue-900 p-4">
                    <UserPlus className="h-12 w-12 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-[#263238] dark:text-white mb-2">
                  First Time Setup
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                  Hi {employeeData?.fullName || 'there'}! You need to register
                  your {webauthnService.getBiometricName()} for secure
                  attendance tracking.
                </p>
                <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg p-4 mb-6">
                  <div className="flex items-start space-x-3">
                    <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    <div className="text-left">
                      <p className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-1">
                        Secure & Private
                      </p>
                      <p className="text-xs text-blue-700 dark:text-blue-300">
                        Your biometric data stays on your device and is never
                        sent to our servers.
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleRegistration}
                  className="w-full bg-[#8BC34A] hover:bg-[#263238] text-white font-medium py-3 px-4 rounded-lg transition-all flex items-center justify-center space-x-2"
                >
                  <span>Setup {webauthnService.getBiometricName()}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={resetComponent}
                  className="mt-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 underline"
                >
                  Go back
                </button>
              </>
            )}

            {registrationStep === 'processing' && (
              <>
                <div className="flex justify-center mb-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#8BC34A]"></div>
                </div>
                <h3 className="text-lg font-semibold text-[#263238] dark:text-white mb-2">
                  Setting Up Biometric Authentication
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Please complete the biometric authentication prompt...
                </p>
              </>
            )}

            {registrationStep === 'completed' && (
              <>
                <div className="flex justify-center mb-4">
                  <div className="rounded-full bg-green-100 dark:bg-green-900 p-4">
                    <CheckCircle className="h-12 w-12 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-green-700 dark:text-green-400 mb-2">
                  Registration Complete!
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Now processing your attendance...
                </p>
              </>
            )}
          </div>
        )

      case 'processing':
        return (
          <div className="text-center py-8">
            <div className="flex justify-center mb-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#8BC34A]"></div>
            </div>
            <h3 className="text-lg font-semibold text-[#263238] dark:text-white mb-2">
              Processing Attendance
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Please complete biometric authentication...
            </p>
          </div>
        )

      case 'success':
        const successLocation = LOCATION_TYPES.find(
          (loc) => loc.id === locationType
        )

        return (
          <div className="text-center py-8">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-green-100 dark:bg-green-900 p-4">
                <CheckCircle className="h-12 w-12 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-green-700 dark:text-green-400 mb-2">
              {attendanceType === 'sign-in'
                ? 'Signed In Successfully!'
                : 'Signed Out Successfully!'}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
              {success}
            </p>
            <div className="flex items-center justify-center text-sm text-gray-500 dark:text-gray-400 mb-2">
              <Clock className="h-4 w-4 mr-1" />
              {new Date().toLocaleTimeString()}
            </div>
            <div className="flex items-center justify-center text-xs text-gray-400 dark:text-gray-500">
              {successLocation?.icon &&
                React.createElement(successLocation.icon, {
                  className: 'h-3 w-3 mr-1',
                })}
              {successLocation?.name} location
            </div>
          </div>
        )

      case 'error':
        return (
          <div className="text-center py-8">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-red-100 dark:bg-red-900 p-4">
                <AlertCircle className="h-12 w-12 text-red-600 dark:text-red-400" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 mb-2">
              Attendance Failed
            </h3>
            <p className="text-sm text-red-600 dark:text-red-400 mb-4">
              {error}
            </p>
            <button
              onClick={resetComponent}
              className="px-4 py-2 bg-[#263238] dark:bg-[#8BC34A] text-white rounded-lg hover:bg-[#8BC34A] dark:hover:bg-[#263238] transition-colors"
            >
              Try Again
            </button>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white dark:bg-[#263238] border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm overflow-hidden transition-colors theme-transition">
        <div className="h-1 bg-gradient-to-r from-[#263238] to-[#8BC34A]"></div>
        <div className="p-6">{renderStepContent()}</div>
      </div>
    </div>
  )
}

export default QuickAttendanceCheck

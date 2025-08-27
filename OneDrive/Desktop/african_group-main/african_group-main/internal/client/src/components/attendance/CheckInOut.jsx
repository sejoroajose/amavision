import React, { useState, useEffect } from 'react'
import {
  Coffee,
  Calendar,
  Shield,
  MapPin,
  Wifi,
  Building2,
  AlertTriangle,
  RefreshCw,
  CheckCircle,
  Info,
  Zap,
  Eye,
  Fingerprint,
  Smartphone,
  XCircle,
} from 'lucide-react'
import Card from '../common/Card'
import useAuth from '../../hooks/useAuth'
import { ErrorMessage, SuccessMessage } from './StatusMessages'

const CheckInOut = () => {
  const { user } = useAuth()

  // Main state
  const [deviceStatus, setDeviceStatus] = useState({
    isRegistered: false,
    isChecking: true,
    confidence: 0,
    source: null,
    error: null,
  })
  const [locationType, setLocationType] = useState('office')
  const [attendanceType, setAttendanceType] = useState('sign-in')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [currentTime, setCurrentTime] = useState(new Date())
  const [attendanceState, setAttendanceState] = useState({
    attendanceType: 'sign-in',
    locationType: 'office',
    isLocked: false,
    message: 'Ready to sign in',
  })
  const [isMobile, setIsMobile] = useState(false)
  const [deviceInfo, setDeviceInfo] = useState(null)

  // Registration state
  const [registering, setRegistering] = useState(false)
  const [showInstructions, setShowInstructions] = useState(false)

  useEffect(() => {
    const mobile = /Mobi|Android|iPhone|iPad|iPod/.test(navigator.userAgent)
    setIsMobile(mobile)
    initializeDeviceCapabilities()
    const timer = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (user?.employeeId) initializeUserState()
  }, [user])

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 12000)
      return () => clearTimeout(timer)
    }
  }, [error])

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess(false)
        setSuccessMessage('')
      }, 8000)
      return () => clearTimeout(timer)
    }
  }, [success])

  const initializeDeviceCapabilities = async () => {
    try {
      const capabilities = await EnhancedCheckInService.getDeviceCapabilities()
      const deviceId = await EnhancedCheckInService.getPersistentDeviceId()
      setDeviceInfo({
        deviceId,
        capabilities,
        biometricName: EnhancedCheckInService.getBiometricName(),
      })
    } catch (error) {
      console.error('Failed to initialize device capabilities:', error)
    }
  }

  const initializeUserState = async () => {
    try {
      setLoading(true)
      setDeviceStatus((prev) => ({ ...prev, isChecking: true }))

      await checkSmartDeviceRegistration()

      if (user?.employeeId) {
        const state = await EnhancedCheckInService.determineAttendanceState(
          user.employeeId
        )
        setAttendanceState(state)
        setAttendanceType(state.attendanceType)
        setLocationType(state.locationType)
      }
    } catch (error) {
      console.error('Error initializing user state:', error)
      setError('Failed to initialize. Please refresh the page.')
      setDeviceStatus((prev) => ({
        ...prev,
        isChecking: false,
        error: 'Initialization failed',
      }))
    } finally {
      setLoading(false)
    }
  }

  const checkSmartDeviceRegistration = async () => {
    try {
      const registrationStatus =
        await EnhancedCheckInService.getDeviceRegistrationStatus(
          user.employeeId
        )
      setDeviceStatus({
        isRegistered: registrationStatus.isRegistered,
        isChecking: false,
        confidence: registrationStatus.confidence || 0,
        source: registrationStatus.source || 'unknown',
        error: registrationStatus.error || null,
        deviceId: registrationStatus.deviceId,
      })
    } catch (error) {
      console.error('Smart device registration check failed:', error)
      setDeviceStatus({
        isRegistered: false,
        isChecking: false,
        confidence: 0,
        source: null,
        error: error.message,
      })
    }
  }

  const fetchCurrentStatus = async () => {
    try {
      if (!user?.employeeId) return
      const state = await EnhancedCheckInService.determineAttendanceState(
        user.employeeId
      )
      setAttendanceState(state)
      setAttendanceType(state.attendanceType)
      setLocationType(state.locationType)
    } catch (error) {
      console.error('Error fetching current status:', error)
    }
  }

  const handleSmartDeviceRegistration = async () => {
    try {
      if (!user?.employeeId) throw new Error('Employee ID is required')

      setError('')
      setRegistering(true)

      const result = await EnhancedCheckInService.registerDevice(
        user.employeeId
      )

      if (result) {
        setDeviceStatus({
          isRegistered: true,
          isChecking: false,
          confidence: 100,
          source: 'fresh_registration',
          error: null,
        })
        setSuccess(true)
        setSuccessMessage(
          '🎉 Device registered successfully with smart detection! You can now use biometric authentication even if browser data is cleared.'
        )
      }
    } catch (error) {
      console.error('Smart registration error:', error)
      setError(error.message)
    } finally {
      setRegistering(false)
    }
  }

  const getLocationData = async () => {
    if (['office', 'site'].includes(locationType)) {
      try {
        const location = await EnhancedCheckInService.getCurrentLocation()
        return {
          ...location,
          locationType,
          address:
            locationType === 'office' ? 'Office Location' : 'Site Location',
          notes: `${locationType === 'office' ? 'Office' : 'Site'} attendance`,
        }
      } catch (error) {
        throw new Error(
          `Location access is required for ${locationType} attendance. Please enable location services and try again.`
        )
      }
    } else {
      return {
        latitude: null,
        longitude: null,
        address: 'Remote Location',
        locationType: 'remote',
        notes: 'Working remotely',
      }
    }
  }

  const handleSmartAttendanceSubmit = async () => {
    try {
      if (!user?.employeeId) throw new Error('Employee ID is required')

      setError('')
      setLoading(true)
      setSuccess(false)

      const prerequisites =
        await EnhancedCheckInService.validateAttendancePrerequisites(
          user.employeeId,
          attendanceType,
          locationType
        )
      if (prerequisites.errors.length > 0)
        throw new Error(prerequisites.errors[0])

      const locationData = await getLocationData()
      const result = await EnhancedCheckInService.recordAttendanceSmartly(
        user.employeeId,
        attendanceType,
        locationData
      )

      if (result) {
        await fetchCurrentStatus()
        const actionText =
          attendanceType === 'sign-in' ? 'signed in' : 'signed out'
        const locationText =
          locationType.charAt(0).toUpperCase() + locationType.slice(1)
        const timeText = currentTime.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })

        setSuccess(true)
        setSuccessMessage(
          `✅ Successfully ${actionText} at ${locationText} (${timeText}) with smart biometric verification!`
        )
      }
    } catch (error) {
      console.error('Error recording smart attendance:', error)

      let errorMessage = error.message
      if (error.message?.includes('cancelled')) {
        errorMessage = isMobile
          ? 'Biometric authentication was cancelled. Please try again and complete the authentication when prompted.'
          : 'Biometric authentication was cancelled. Please try again.'
      } else if (error.message?.includes('timeout')) {
        errorMessage = isMobile
          ? 'Authentication timed out. Please try again and complete the biometric prompt quickly.'
          : 'Authentication timed out. Please try again.'
      } else if (error.message?.includes('Device not registered')) {
        errorMessage =
          'Device registration issue detected. Please try re-registering your device.'
        setDeviceStatus((prev) => ({ ...prev, isRegistered: false }))
      }

      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  // Helper functions
  const getBiometricIcon = () => {
    if (!deviceInfo?.capabilities) return <Shield size={48} />
    if (deviceInfo.capabilities.isIOS)
      return <Eye size={48} className="text-blue-500" />
    if (deviceInfo.capabilities.isAndroid)
      return <Fingerprint size={48} className="text-green-500" />
    return <Shield size={48} className="text-blue-500" />
  }

  const getBiometricName = () => {
    return deviceInfo?.biometricName || 'Biometric Authentication'
  }

  const getLocationIcon = () => {
    switch (locationType) {
      case 'office':
        return <Building2 size={16} />
      case 'site':
        return <MapPin size={16} />
      case 'remote':
        return <Wifi size={16} />
      default:
        return <Building2 size={16} />
    }
  }

  const isRegistrationEnabled = () => {
    if (!deviceInfo?.capabilities) return false
    return (
      deviceInfo.capabilities.webauthn &&
      deviceInfo.capabilities.secureContext &&
      (!deviceInfo.capabilities.isMobile || deviceInfo.capabilities.platform)
    )
  }

  const getCompatibilityWarnings = () => {
    const warnings = []
    if (!deviceInfo?.capabilities) return warnings

    const caps = deviceInfo.capabilities
    if (!caps.webauthn) {
      warnings.push({
        type: 'error',
        message:
          'WebAuthn not supported. Please use Chrome, Safari, Firefox, or Edge browser.',
      })
    }
    if (!caps.secureContext) {
      warnings.push({
        type: 'error',
        message:
          'Secure HTTPS connection is required for biometric authentication.',
      })
    }
    if (caps.isMobile && !caps.platform) {
      warnings.push({
        type: 'error',
        message: `${getBiometricName()} is not available. Please enable biometric unlock in device settings.`,
      })
    }
    if (caps.isIOS && !caps.isSafari) {
      warnings.push({
        type: 'warning',
        message: 'For optimal iOS experience, Safari browser is recommended.',
      })
    }
    if (caps.isAndroid && !caps.isChrome) {
      warnings.push({
        type: 'warning',
        message:
          'For best Android compatibility, Chrome browser is recommended.',
      })
    }

    return warnings
  }

  const getMobileInstructions = () => {
    if (!deviceInfo?.capabilities) return null

    if (deviceInfo.capabilities.isIOS) {
      return (
        <div className="text-left text-sm text-gray-600 space-y-2">
          <p className="font-medium">iOS Smart Registration Setup:</p>
          <ul className="space-y-1 ml-4">
            <li>• Face ID or Touch ID must be enabled in Settings</li>
            <li>• Safari browser recommended for best compatibility</li>
            <li>• Screen lock must be enabled with passcode</li>
          </ul>
          <div className="bg-blue-50 border border-blue-200 rounded p-2 mt-2">
            <p className="text-xs text-blue-700 font-medium">
              💡 Smart Feature: Your device will be remembered even if you clear
              browser data
            </p>
          </div>
        </div>
      )
    } else if (deviceInfo.capabilities.isAndroid) {
      return (
        <div className="text-left text-sm text-gray-600 space-y-2">
          <p className="font-medium">Android Smart Registration Setup:</p>
          <ul className="space-y-1 ml-4">
            <li>• Fingerprint or face unlock must be configured</li>
            <li>• Chrome browser recommended for optimal performance</li>
            <li>• Screen lock enabled with PIN/password/pattern</li>
          </ul>
          <div className="bg-green-50 border border-green-200 rounded p-2 mt-2">
            <p className="text-xs text-green-700 font-medium">
              🔒 Smart Feature: Advanced device fingerprinting ensures
              persistent recognition
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  // Format time and date
  const formattedTime = currentTime.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
  const formattedDate = currentTime.toLocaleDateString([], {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="container mx-auto max-w-md">
      <Card>
        {/* Header */}
        <div className="text-center mb-6">
          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="flex items-center space-x-2 text-gray-600">
              <Calendar size={18} />
              <span className="text-base">{formattedDate}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Coffee size={20} className="text-blue-500" />
              <span className="text-xl font-semibold text-gray-800">
                {formattedTime}
              </span>
            </div>
          </div>
        </div>

        {/* Smart Device Status */}
        {deviceStatus.isChecking && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center">
              <RefreshCw className="w-4 h-4 mr-2 text-blue-600 animate-spin" />
              <div className="text-sm text-blue-700">
                <div className="font-medium">
                  Checking device registration...
                </div>
                <div className="text-xs">Using smart detection technology</div>
              </div>
            </div>
          </div>
        )}

        {deviceStatus.isRegistered && deviceStatus.confidence > 0 && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-start">
              <CheckCircle className="w-4 h-4 mr-2 mt-0.5 text-green-600 flex-shrink-0" />
              <div className="text-sm text-green-700">
                <div className="font-medium mb-1">Device Recognized</div>
                <div className="text-xs">
                  Smart detection confidence:{' '}
                  <span
                    className={
                      deviceStatus.confidence >= 90
                        ? 'text-green-600'
                        : deviceStatus.confidence >= 70
                        ? 'text-blue-600'
                        : 'text-amber-600'
                    }
                  >
                    {deviceStatus.confidence}%
                  </span>
                  {deviceStatus.source === 'server' && ' (Cloud verified)'}
                  {deviceStatus.source === 'local' && ' (Locally cached)'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Information */}
        {isMobile && !deviceStatus.isRegistered && (
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start">
              <Info className="w-4 h-4 mr-2 mt-0.5 text-blue-600 flex-shrink-0" />
              <div className="text-sm text-blue-700">
                <div className="font-medium mb-1">Smart Mobile Detection</div>
                <div>
                  Our system can recognize your device even if browser data is
                  cleared. Make sure {getBiometricName()} is enabled.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Messages */}
        {error && <ErrorMessage message={error} onClose={() => setError('')} />}
        {success && (
          <SuccessMessage
            message={successMessage}
            onClose={() => {
              setSuccess(false)
              setSuccessMessage('')
            }}
          />
        )}

        {!deviceStatus.isRegistered ? (
          /* Smart Device Registration */
          <div className="text-center">
            <div className="mb-6">
              <div className="mx-auto mb-4 w-16 h-16 bg-gradient-to-br from-blue-50 to-purple-50 rounded-full flex items-center justify-center border-2 border-blue-100">
                {getBiometricIcon()}
              </div>
              <h3 className="text-xl font-semibold mb-2 flex items-center justify-center gap-2">
                <Zap size={20} className="text-blue-500" />
                Smart {getBiometricName()} Registration
              </h3>
              <p className="text-gray-600 mb-4">
                Register your device with advanced smart detection technology.
                Your device will be recognized even if browser data is cleared.
              </p>

              {/* Smart Detection Features */}
              <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg">
                <div className="flex items-start">
                  <Zap className="w-4 h-4 mr-2 mt-0.5 text-blue-600 flex-shrink-0" />
                  <div className="text-left text-sm text-blue-700">
                    <div className="font-medium mb-1">
                      Smart Detection Features
                    </div>
                    <ul className="text-xs space-y-1">
                      <li>
                        • Persistent device recognition across browser sessions
                      </li>
                      <li>• Advanced hardware fingerprinting technology</li>
                      <li>
                        • Secure biometric-only authentication (no external
                        keys)
                      </li>
                      <li>
                        • Cross-platform compatibility (iOS, Android, Desktop)
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {deviceInfo?.capabilities?.isMobile && (
                <div className="mb-4">
                  <button
                    onClick={() => setShowInstructions(!showInstructions)}
                    className="text-blue-600 text-sm underline hover:text-blue-800 flex items-center justify-center gap-1"
                  >
                    <Info size={14} />
                    {showInstructions ? 'Hide' : 'Show'} setup instructions
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Instructions */}
            {showInstructions && deviceInfo?.capabilities?.isMobile && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                {getMobileInstructions()}
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                <div className="flex items-start">
                  <XCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
                  <div className="text-left">
                    <div className="font-semibold mb-1">
                      Smart Registration Failed
                    </div>
                    <div className="text-sm whitespace-pre-line">{error}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Compatibility Warnings */}
            {getCompatibilityWarnings().map((warning, index) => (
              <div
                key={index}
                className={`mb-4 p-4 border rounded-lg ${
                  warning.type === 'error'
                    ? 'bg-red-100 border-red-400 text-red-700'
                    : 'bg-yellow-100 border-yellow-400 text-yellow-700'
                }`}
              >
                <div className="flex items-center">
                  <AlertTriangle className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span className="text-sm">{warning.message}</span>
                </div>
              </div>
            ))}

            {/* Device Information */}
            {deviceInfo?.capabilities && (
              <div className="mb-6 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <div className="flex items-center justify-center text-gray-600 text-sm mb-2">
                  <Smartphone className="w-4 h-4 mr-2" />
                  <span>
                    {deviceInfo.capabilities.isMobile
                      ? 'Mobile Device'
                      : 'Desktop'}{' '}
                    •{deviceInfo.capabilities.isIOS ? ' iOS' : ''}
                    {deviceInfo.capabilities.isAndroid ? ' Android' : ''}
                    {!deviceInfo.capabilities.isMobile ? ' Computer' : ''}
                  </span>
                </div>
                {deviceInfo?.deviceId && (
                  <div className="text-xs text-gray-500">
                    Device ID: {deviceInfo.deviceId.substring(0, 12)}...
                  </div>
                )}
              </div>
            )}

            {/* Smart Register Button */}
            <button
              onClick={handleSmartDeviceRegistration}
              disabled={loading || registering || !isRegistrationEnabled()}
              className={`w-full px-6 py-4 rounded-lg font-medium flex items-center justify-center transition-all ${
                isRegistrationEnabled()
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 disabled:opacity-50'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {loading || registering ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  {deviceInfo?.capabilities?.isMobile
                    ? `Setting up Smart ${getBiometricName()}...`
                    : 'Registering Smart Device...'}
                </>
              ) : (
                <>
                  <Zap className="mr-3" size={20} />
                  <span>Smart Register with {getBiometricName()}</span>
                </>
              )}
            </button>

            {/* Refresh Status Button */}
            <button
              onClick={checkSmartDeviceRegistration}
              disabled={loading || registering}
              className="mt-3 w-full px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4 mr-2 inline" />
              Check Registration Status Again
            </button>

            {/* Help Text */}
            <div className="mt-4 space-y-2">
              <p className="text-sm text-gray-500">
                🔒 Your biometric data stays on your device and is never sent to
                our servers.
              </p>
              <div className="text-xs text-blue-500 bg-blue-50 border border-blue-200 rounded p-2">
                💡 Smart Detection Advantage: Once registered, your device will
                be recognized even if you: clear browser data, use incognito
                mode, or switch browsers on the same device.
              </div>
            </div>
          </div>
        ) : (
          /* Main Attendance Interface */
          <div className="space-y-6">
            {/* Current Status Display */}
            {attendanceState.attendanceType === 'sign-out' &&
            attendanceState.checkInTime ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center text-green-700 mb-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                  <span className="text-sm font-medium">
                    Currently signed in at {attendanceState.checkInLocation}
                  </span>
                </div>
                {attendanceState.checkInTime && (
                  <div className="text-xs text-green-600 mb-2">
                    Since{' '}
                    {new Date(attendanceState.checkInTime).toLocaleTimeString(
                      [],
                      { hour: '2-digit', minute: '2-digit', hour12: true }
                    )}
                  </div>
                )}
                {attendanceState.isLocked && (
                  <div className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded p-2 mt-2">
                    🔒 You must sign out at the same location where you signed
                    in
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <div className="flex items-center text-gray-600">
                  <div className="w-2 h-2 bg-gray-400 rounded-full mr-2"></div>
                  <span className="text-sm">{attendanceState.message}</span>
                </div>
              </div>
            )}

            {/* Location Type Selector */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Work Location
                {attendanceState.isLocked && (
                  <span className="text-amber-600 text-xs ml-2">
                    🔒 Locked to {attendanceState.locationType}
                  </span>
                )}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    value: 'office',
                    label: 'Office',
                    icon: <Building2 size={16} />,
                  },
                  { value: 'site', label: 'Site', icon: <MapPin size={16} /> },
                  {
                    value: 'remote',
                    label: 'Remote',
                    icon: <Wifi size={16} />,
                  },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() =>
                      !attendanceState.isLocked && setLocationType(option.value)
                    }
                    disabled={
                      attendanceState.isLocked && option.value !== locationType
                    }
                    className={`p-3 rounded-lg border-2 transition-all ${
                      locationType === option.value
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : attendanceState.isLocked &&
                          option.value !== locationType
                        ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-1">
                      {option.icon}
                      <span className="text-xs font-medium">
                        {option.label}
                      </span>
                      {attendanceState.isLocked &&
                        option.value === locationType && (
                          <span className="text-xs text-amber-600">🔒</span>
                        )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Smart Attendance Button */}
            <button
              onClick={handleSmartAttendanceSubmit}
              disabled={loading}
              className={`w-full px-6 py-4 rounded-lg font-medium flex items-center justify-center transition-all text-white ${
                attendanceType === 'sign-in'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-orange-600 hover:bg-orange-700'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  {isMobile
                    ? `Please use your ${getBiometricName()}...`
                    : 'Verifying Smart Biometric...'}
                </>
              ) : (
                <>
                  <Shield className="mr-3" size={20} />
                  <span className="flex items-center">
                    {attendanceType === 'sign-in' ? 'Sign In' : 'Sign Out'}
                    <span className="mx-2">at</span>
                    {getLocationIcon()}
                    <span className="ml-1 capitalize">{locationType}</span>
                  </span>
                </>
              )}
            </button>

            {/* Help Text */}
            <div className="text-center">
              <p className="text-xs text-gray-500">
                {attendanceType === 'sign-in'
                  ? '👆 Tap to sign in and start your work day'
                  : '👆 Tap to sign out and end your work day'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {isMobile
                  ? `You'll be prompted to use ${getBiometricName()}`
                  : "You'll be prompted to use your biometric authentication"}
              </p>
              {deviceStatus.confidence && deviceStatus.confidence < 90 && (
                <p className="text-xs text-amber-500 mt-2">
                  💡 Device recognized with {deviceStatus.confidence}%
                  confidence
                </p>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}

export default CheckInOut

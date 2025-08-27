import { useState, useCallback } from 'react'
import checkInOutService from '../services/checkInService'

export const useDeviceRegistration = (user) => {
  const [isDeviceRegistered, setIsDeviceRegistered] = useState(false)
  const [registrationInProgress, setRegistrationInProgress] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const checkDeviceRegistration = useCallback(async () => {
    try {
      if (!user?.employeeId) {
        console.error(
          'Cannot check device registration: missing user or employeeId'
        )
        return false
      }

      setLoading(true)
      const deviceIdentifier = checkInOutService.deviceIdentifier
      const userId =
        user.id || user._id || user.uid || user.userId || user.employeeId

      console.log('Checking device registration with server...')

      const response = await checkInOutService.getUserDevices(userId)
      const devices = Array.isArray(response)
        ? response
        : response.devices || []

      const isRegistered = devices.some(
        (device) =>
          device.device_identifier === deviceIdentifier ||
          device.deviceIdentifier === deviceIdentifier
      )

      console.log(
        `Server registration status: ${
          isRegistered ? 'Registered' : 'Not registered'
        }`
      )

      if (isRegistered) {
        localStorage.setItem(`device-registered-${deviceIdentifier}`, 'true')
      } else {
        localStorage.removeItem(`device-registered-${deviceIdentifier}`)
      }

      setIsDeviceRegistered(isRegistered)
      return isRegistered
    } catch (apiError) {
      console.error('Device registration API check failed:', apiError)
      localStorage.removeItem(
        `device-registered-${checkInOutService.deviceIdentifier}`
      )
      setIsDeviceRegistered(false)
      setError('Unable to verify device registration. Please try again.')
      return false
    } finally {
      setLoading(false)
    }
  }, [user])

  const registerDevice = useCallback(
    async (deviceInfo) => {
      if (registrationInProgress) {
        console.log('Registration already in progress, skipping...')
        return null
      }

      try {
        setRegistrationInProgress(true)
        setError('')
        setLoading(true)

        if (!user) {
          throw new Error('User authentication required')
        }

        const employeeId =
          user.employeeId || user.employee_id || user.id || user._id

        if (!employeeId) {
          throw new Error('Could not determine employee ID for registration')
        }

        if (deviceInfo?.isMobile) {
          console.log('Mobile device detected, performing additional checks...')

          if (!window.isSecureContext) {
            throw new Error(
              "Biometric authentication requires HTTPS. Please ensure you're accessing the site securely."
            )
          }

          if (deviceInfo.isIOS && !deviceInfo.supportsPlatformAuth) {
            throw new Error(
              "Face ID or Touch ID is not available. Please ensure it's enabled in your device settings."
            )
          } else if (deviceInfo.isAndroid && !deviceInfo.supportsPlatformAuth) {
            throw new Error(
              "Fingerprint or face unlock is not available. Please ensure it's enabled in your device settings."
            )
          }
        }

        const alreadyRegistered = await checkDeviceRegistration()
        if (alreadyRegistered) {
          return {
            success: true,
            message: 'Device is already registered and ready for use!',
          }
        }

        console.log(
          `Starting device registration for employee ID: ${employeeId}`
        )

        checkInOutService.clearDeviceRegistration()

        const result = await checkInOutService.registerDevice(employeeId)

        if (result) {
          setIsDeviceRegistered(true)
          return {
            success: true,
            message:
              'Device registered successfully! Your biometric authentication is now active for attendance.',
            result,
          }
        }
      } catch (error) {
        console.error('Device registration error:', error)

        const errorMessage = formatRegistrationError(
          error,
          deviceInfo?.isMobile
        )
        setError(errorMessage)
        throw new Error(errorMessage)
      } finally {
        setLoading(false)
        setRegistrationInProgress(false)
      }
    },
    [user, registrationInProgress, checkDeviceRegistration]
  )

  const clearError = useCallback(() => {
    setError('')
  }, [])

  return {
    isDeviceRegistered,
    registrationInProgress,
    error,
    loading,
    registerDevice,
    checkDeviceRegistration,
    clearError,
    setIsDeviceRegistered,
  }
}

const formatRegistrationError = (error, isMobile = false) => {
  if (isMobile) {
    if (
      error.message.includes('cancelled') ||
      error.message.includes('NotAllowedError')
    ) {
      return "Registration was cancelled. Please try again and:\n• Allow biometric authentication when prompted\n• Use your fingerprint or face recognition\n• Don't cancel the biometric prompt"
    } else if (
      error.message.includes('timeout') ||
      error.message.includes('not allowed')
    ) {
      return "Registration timed out. On mobile devices:\n• Make sure Face ID/Touch ID is enabled\n• Respond quickly to biometric prompts\n• Ensure you're not in private browsing mode\n• Try refreshing the page and trying again"
    } else if (error.message.includes('NotSupportedError')) {
      return "Your mobile device doesn't support biometric authentication for web apps. Please:\n• Update your browser to the latest version\n• Ensure biometric authentication is enabled in device settings\n• Try using Chrome or Safari"
    } else if (error.message.includes('SecurityError')) {
      return "Security error on mobile. Please ensure:\n• You're using HTTPS (secure connection)\n• You're not in private/incognito mode\n• Your browser supports WebAuthn"
    } else {
      return `Mobile registration failed: ${error.message}\n\nTip: Try using the device's default browser (Safari on iOS, Chrome on Android)`
    }
  } else {
    if (
      error.message.includes('cancelled') ||
      error.message.includes('NotAllowedError')
    ) {
      return 'Registration was cancelled. Please try again and follow the biometric prompts on your device.'
    } else if (
      error.message.includes('timeout') ||
      error.message.includes('not allowed')
    ) {
      return "Registration timed out. This may happen if:\n• Your device doesn't support biometric authentication\n• You didn't respond to the biometric prompt\n• You cancelled the registration\n\nPlease try again or use a different device."
    } else if (error.message.includes('already registered')) {
      return "This device is already registered. If you're having issues, please contact support."
    } else if (error.message.includes('Maximum number of devices')) {
      return 'You have reached the maximum number of registered devices. Please remove an existing device first.'
    } else {
      return `Device registration failed: ${error.message}`
    }
  }
}

import React, { useState, useEffect } from 'react'
import {
  Shield,
  AlertTriangle,
  Smartphone,
  Fingerprint,
  Eye,
  RefreshCw,
  CheckCircle,
  XCircle,
  Info,
  Zap,
} from 'lucide-react'

const SmartDeviceRegistration = ({
  user,
  loading,
  error,
  deviceInfo,
  onRegister,
  onClearError,
  onRefreshStatus,
}) => {
  const [registering, setRegistering] = useState(false)
  const [deviceCapabilities, setDeviceCapabilities] = useState(null)
  const [showMobileInstructions, setShowMobileInstructions] = useState(false)
  const [smartDetectionInfo, setSmartDetectionInfo] = useState(false)

  useEffect(() => {
    if (deviceInfo?.capabilities) {
      setDeviceCapabilities(deviceInfo.capabilities)
    } else {
      checkDeviceCapabilities()
    }
  }, [deviceInfo])

  const checkDeviceCapabilities = async () => {
    const capabilities = {
      webauthn: !!window.PublicKeyCredential,
      platform: false,
      secureContext: window.isSecureContext,
      isMobile: /Mobi|Android|iPhone|iPad|iPod/.test(navigator.userAgent),
      isIOS: /iPhone|iPad|iPod/.test(navigator.userAgent),
      isAndroid: /Android/.test(navigator.userAgent),
      isSafari:
        /Safari/.test(navigator.userAgent) &&
        !/Chrome/.test(navigator.userAgent),
      isChrome: /Chrome/.test(navigator.userAgent),
    }

    if (capabilities.webauthn) {
      try {
        const platformCheck = await Promise.race([
          window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(),
          new Promise((resolve) => setTimeout(() => resolve(false), 2000)),
        ])
        capabilities.platform = platformCheck
      } catch (error) {
        console.warn(
          'Could not check platform authenticator availability:',
          error
        )
        if (capabilities.isIOS || capabilities.isAndroid) {
          capabilities.platform = true
        }
      }
    }

    setDeviceCapabilities(capabilities)
  }

  const handleSmartRegister = async () => {
    onClearError()
    setRegistering(true)
    try {
      await onRegister()
    } finally {
      setRegistering(false)
    }
  }

  const getBiometricIcon = () => {
    if (!deviceCapabilities) return <Shield size={48} />

    if (deviceCapabilities.isIOS) {
      return <Eye size={48} className="text-blue-500" />
    } else if (deviceCapabilities.isAndroid) {
      return <Fingerprint size={48} className="text-green-500" />
    } else {
      return <Shield size={48} className="text-blue-500" />
    }
  }

  const getBiometricName = () => {
    if (deviceInfo?.biometricName) return deviceInfo.biometricName
    if (!deviceCapabilities) return 'Biometric Authentication'

    if (deviceCapabilities.isIOS) {
      return 'Face ID or Touch ID'
    } else if (deviceCapabilities.isAndroid) {
      return 'Fingerprint or Face Unlock'
    } else {
      return 'Biometric Authentication'
    }
  }

  const getMobileInstructions = () => {
    if (!deviceCapabilities) return null

    if (deviceCapabilities.isIOS) {
      return (
        <div className="text-left text-sm text-gray-600 space-y-2">
          <p className="font-medium">iOS Smart Registration Setup:</p>
          <ul className="space-y-1 ml-4">
            <li>• Face ID or Touch ID must be enabled in Settings</li>
            <li>• Safari browser recommended for best compatibility</li>
            <li>• Screen lock must be enabled with passcode</li>
            <li>• Stable internet connection required</li>
          </ul>
          <div className="bg-blue-50 border border-blue-200 rounded p-2 mt-2">
            <p className="text-xs text-blue-700 font-medium">
              💡 Smart Feature: Your device will be remembered even if you clear
              browser data
            </p>
          </div>
        </div>
      )
    } else if (deviceCapabilities.isAndroid) {
      return (
        <div className="text-left text-sm text-gray-600 space-y-2">
          <p className="font-medium">Android Smart Registration Setup:</p>
          <ul className="space-y-1 ml-4">
            <li>• Fingerprint or face unlock must be configured</li>
            <li>• Chrome browser recommended for optimal performance</li>
            <li>• Screen lock enabled with PIN/password/pattern</li>
            <li>• Device security settings properly configured</li>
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

  const getCompatibilityWarnings = () => {
    const warnings = []

    if (!deviceCapabilities) return warnings

    if (!deviceCapabilities.webauthn) {
      warnings.push({
        type: 'error',
        message:
          'WebAuthn not supported. Please use Chrome, Safari, Firefox, or Edge browser.',
      })
    }

    if (!deviceCapabilities.secureContext) {
      warnings.push({
        type: 'error',
        message:
          'Secure HTTPS connection is required for biometric authentication.',
      })
    }

    if (deviceCapabilities.isMobile && !deviceCapabilities.platform) {
      warnings.push({
        type: 'error',
        message: `${getBiometricName()} is not available. Please enable biometric unlock in device settings.`,
      })
    }

    if (deviceCapabilities.isIOS && !deviceCapabilities.isSafari) {
      warnings.push({
        type: 'warning',
        message: 'For optimal iOS experience, Safari browser is recommended.',
      })
    }

    if (deviceCapabilities.isAndroid && !deviceCapabilities.isChrome) {
      warnings.push({
        type: 'warning',
        message:
          'For best Android compatibility, Chrome browser is recommended.',
      })
    }

    return warnings
  }

  const isRegistrationEnabled = () => {
    if (!deviceCapabilities) return false

    return (
      deviceCapabilities.webauthn &&
      deviceCapabilities.secureContext &&
      (!deviceCapabilities.isMobile || deviceCapabilities.platform)
    )
  }

  const warnings = getCompatibilityWarnings()
  const canRegister = isRegistrationEnabled()

  return (
    <div className="text-center">
      {/* Smart Detection Header */}
      <div className="mb-6">
        <div className="mx-auto mb-4 w-16 h-16 bg-gradient-to-br from-blue-50 to-purple-50 rounded-full flex items-center justify-center border-2 border-blue-100">
          {getBiometricIcon()}
        </div>
        <h3 className="text-xl font-semibold mb-2 flex items-center justify-center gap-2">
          <Zap size={20} className="text-blue-500" />
          Smart {getBiometricName()} Registration
        </h3>
        <p className="text-gray-600 mb-4">
          Register your device with advanced smart detection technology. Your
          device will be recognized even if browser data is cleared.
        </p>

        {/* Smart Detection Features */}
        <div className="mb-4 p-3 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg">
          <div className="flex items-start">
            <Zap className="w-4 h-4 mr-2 mt-0.5 text-blue-600 flex-shrink-0" />
            <div className="text-left text-sm text-blue-700">
              <div className="font-medium mb-1">Smart Detection Features</div>
              <ul className="text-xs space-y-1">
                <li>• Persistent device recognition across browser sessions</li>
                <li>• Advanced hardware fingerprinting technology</li>
                <li>
                  • Secure biometric-only authentication (no external keys)
                </li>
                <li>• Cross-platform compatibility (iOS, Android, Desktop)</li>
              </ul>
            </div>
          </div>
        </div>

        {deviceCapabilities?.isMobile && (
          <div className="mb-4">
            <button
              onClick={() => setShowMobileInstructions(!showMobileInstructions)}
              className="text-blue-600 text-sm underline hover:text-blue-800 flex items-center justify-center gap-1"
            >
              <Info size={14} />
              {showMobileInstructions ? 'Hide' : 'Show'} setup instructions
            </button>
          </div>
        )}

        {/* Smart Detection Info Toggle */}
        <div className="mb-4">
          <button
            onClick={() => setSmartDetectionInfo(!smartDetectionInfo)}
            className="text-purple-600 text-sm underline hover:text-purple-800 flex items-center justify-center gap-1"
          >
            <Shield size={14} />
            {smartDetectionInfo ? 'Hide' : 'Learn about'} smart detection
          </button>
        </div>
      </div>

      {/* Mobile Instructions */}
      {showMobileInstructions && deviceCapabilities?.isMobile && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          {getMobileInstructions()}
        </div>
      )}

      {/* Smart Detection Information */}
      {smartDetectionInfo && (
        <div className="mb-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
          <div className="text-left text-sm text-purple-700 space-y-2">
            <p className="font-medium">How Smart Detection Works:</p>
            <ul className="space-y-1 ml-4 text-xs">
              <li>• Creates unique hardware-based device fingerprints</li>
              <li>• Uses multiple identification factors for 99%+ accuracy</li>
              <li>• Stores encrypted device signatures on secure servers</li>
              <li>
                • Works even after clearing cookies, cache, or browser data
              </li>
              <li>
                • Only allows built-in biometrics (blocks USB/Bluetooth keys)
              </li>
              <li>• Automatically detects device changes for security</li>
            </ul>
            <div className="bg-purple-100 border border-purple-200 rounded p-2 mt-2">
              <p className="text-xs text-purple-800">
                🔐 Your biometric data never leaves your device - only device
                signatures are stored
              </p>
            </div>
          </div>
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
              {deviceCapabilities?.isMobile && (
                <div className="text-xs mt-2 text-red-600">
                  Try enabling {getBiometricName()} in your device settings and
                  refresh this page.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compatibility Warnings */}
      {warnings.map((warning, index) => (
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
      {deviceCapabilities && (
        <div className="mb-6 p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-center text-gray-600 text-sm mb-2">
            <Smartphone className="w-4 h-4 mr-2" />
            <span>
              {deviceCapabilities.isMobile ? 'Mobile Device' : 'Desktop'} •
              {deviceCapabilities.isIOS ? ' iOS' : ''}
              {deviceCapabilities.isAndroid ? ' Android' : ''}
              {!deviceCapabilities.isMobile ? ' Computer' : ''}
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
        onClick={handleSmartRegister}
        disabled={loading || registering || !canRegister}
        className={`w-full px-6 py-4 rounded-lg font-medium flex items-center justify-center transition-all ${
          canRegister
            ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 disabled:opacity-50'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        {loading || registering ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
            {deviceCapabilities?.isMobile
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
      {onRefreshStatus && (
        <button
          onClick={onRefreshStatus}
          disabled={loading || registering}
          className="mt-3 w-full px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all disabled:opacity-50"
        >
          <RefreshCw className="w-4 h-4 mr-2 inline" />
          Check Registration Status Again
        </button>
      )}

      {/* Enhanced Help Text */}
      <div className="mt-4 space-y-2">
        <p className="text-sm text-gray-500">
          🔒 Your biometric data stays on your device and is never sent to our
          servers.
        </p>

        {deviceCapabilities?.isMobile && canRegister && (
          <div className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded p-3">
            <p className="font-medium text-gray-600 mb-1">
              Smart Registration Process:
            </p>
            <ol className="text-left space-y-1 ml-4">
              <li>1. System prompt will appear for {getBiometricName()}</li>
              <li>2. Complete the biometric verification</li>
              <li>3. Device fingerprint is securely generated and stored</li>
              <li>4. Smart detection is activated for future sessions</li>
            </ol>
          </div>
        )}

        {!canRegister && deviceCapabilities && (
          <div className="text-xs text-red-500 bg-red-50 border border-red-200 rounded p-3">
            Please resolve the compatibility issues above before proceeding with
            smart registration.
          </div>
        )}

        <div className="text-xs text-blue-500 bg-blue-50 border border-blue-200 rounded p-2">
          💡 Smart Detection Advantage: Once registered, your device will be
          recognized even if you: clear browser data, use incognito mode, or
          switch browsers on the same device.
        </div>
      </div>
    </div>
  )
}

export default SmartDeviceRegistration

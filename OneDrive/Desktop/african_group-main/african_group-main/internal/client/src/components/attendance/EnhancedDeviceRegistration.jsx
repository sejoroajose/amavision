import React, { useState } from 'react'
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  Smartphone,
  Monitor,
} from 'lucide-react'
import DebugInfo from './DebugInfo'

const EnhancedDeviceRegistration = ({
  user,
  loading,
  deviceInfo,
  webAuthnSupport,
  error,
  onRegister,
  onClearError,
}) => {
  const [showDebug, setShowDebug] = useState(false)

  const handleRegister = async () => {
    onClearError()
    try {
      await onRegister(deviceInfo)
    } catch (error) {
      setShowDebug(true) 
    }
  }

  const renderCompatibilityChecks = () => {
    if (!deviceInfo || !webAuthnSupport) return null

    const checks = [
      {
        label: 'WebAuthn Support',
        status: webAuthnSupport.webAuthn,
        required: true,
      },
      {
        label: 'Platform Authenticator',
        status: webAuthnSupport.platformAuthenticator,
        required: true,
      },
      {
        label: 'Secure Context (HTTPS)',
        status: webAuthnSupport.secureContext,
        required: true,
      },
    ]

    return (
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2 text-sm">Device Compatibility</h4>
        <div className="space-y-1">
          {checks.map((check, index) => (
            <div key={index} className="flex items-center text-sm">
              {check.status ? (
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-500 mr-2" />
              )}
              <span
                className={check.status ? 'text-green-700' : 'text-red-700'}
              >
                {check.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const getDeviceIcon = () => {
    if (deviceInfo?.isMobile) {
      return <Smartphone className="w-12 h-12 text-blue-500" />
    }
    return <Monitor className="w-12 h-12 text-blue-500" />
  }

  const getInstructions = () => {
    if (!deviceInfo) return 'Loading device information...'

    if (deviceInfo.isMobile) {
      if (deviceInfo.isIOS) {
        return "On iOS, you'll be prompted to use Face ID or Touch ID to register your device securely."
      } else if (deviceInfo.isAndroid) {
        return "On Android, you'll use your fingerprint or face unlock to register your device securely."
      } else {
        return "You'll be prompted to use your device's biometric authentication to register securely."
      }
    } else {
      return "You'll be prompted to use Windows Hello, Touch ID, or another biometric method to register your device securely."
    }
  }

  const canRegister =
    webAuthnSupport?.webAuthn && webAuthnSupport?.secureContext

  return (
    <div className="text-center">
      <div className="mb-6">
        <div className="flex justify-center mb-4">{getDeviceIcon()}</div>
        <h3 className="text-xl font-semibold mb-2">
          Biometric Authentication Required
        </h3>
        <p className="text-gray-600 mb-4">
          To ensure secure attendance tracking, please register your device for
          biometric authentication.
        </p>
        <p className="text-sm text-gray-500 mb-4">{getInstructions()}</p>
      </div>

      {renderCompatibilityChecks()}

      {error && (
        <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded text-left">
          <div className="flex items-start">
            <AlertTriangle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-semibold mb-1">Registration Failed</div>
              <div className="text-sm whitespace-pre-line">{error}</div>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={handleRegister}
        disabled={loading || !canRegister}
        className={`w-full px-6 py-3 rounded-lg font-medium flex items-center justify-center transition-all ${
          canRegister
            ? 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Registering Device...
          </>
        ) : (
          <>
            <Shield className="mr-2" size={20} />
            Register Device for Biometric Authentication
          </>
        )}
      </button>

      {!canRegister && (
        <div className="mt-3 p-3 bg-yellow-100 border border-yellow-400 rounded">
          <div className="flex items-center text-yellow-700">
            <AlertTriangle className="w-4 h-4 mr-2" />
            <span className="text-sm">
              Your device or browser doesn't meet the requirements for biometric
              authentication.
            </span>
          </div>
        </div>
      )}

      <p className="text-sm text-gray-500 mt-3">
        Your biometric data is stored securely on your device and never sent to
        our servers.
      </p>

      {(process.env.NODE_ENV === 'development' || error) && (
        <button
          onClick={() => setShowDebug(!showDebug)}
          className="mt-3 text-xs text-gray-500 underline"
        >
          {showDebug ? 'Hide' : 'Show'} Debug Info
        </button>
      )}

      <DebugInfo
        deviceInfo={deviceInfo}
        webAuthnSupport={webAuthnSupport}
        show={showDebug}
      />
    </div>
  )
}

export default EnhancedDeviceRegistration

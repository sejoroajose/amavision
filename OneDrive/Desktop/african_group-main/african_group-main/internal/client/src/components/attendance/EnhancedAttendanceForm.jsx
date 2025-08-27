import React, { useState } from 'react'
import { Shield, MapPin, Globe, Building } from 'lucide-react'
import { LocationTypeSelector } from './StatusMessages'

const EnhancedAttendanceForm = ({
  user,
  locationType,
  setLocationType,
  attendanceType,
  loading,
  deviceInfo,
  onSubmit,
  error,
}) => {
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      await onSubmit()
    } finally {
      setSubmitting(false)
    }
  }

  const getLocationIcon = () => {
    switch (locationType) {
      case 'office':
        return <Building className="w-5 h-5" />
      case 'site':
        return <MapPin className="w-5 h-5" />
      case 'remote':
        return <Globe className="w-5 h-5" />
      default:
        return <Building className="w-5 h-5" />
    }
  }

  const getLocationDescription = () => {
    switch (locationType) {
      case 'office':
        return 'You will be required to provide your location for office attendance.'
      case 'site':
        return 'You will be required to provide your location for site attendance.'
      case 'remote':
        return 'Remote work location will be recorded.'
      default:
        return ''
    }
  }

  const getBiometricInstructions = () => {
    if (!deviceInfo) return 'Prepare your biometric authentication.'

    if (deviceInfo.isMobile) {
      if (deviceInfo.isIOS) {
        return 'You will be prompted to use Face ID or Touch ID.'
      } else if (deviceInfo.isAndroid) {
        return 'You will be prompted to use your fingerprint or face unlock.'
      } else {
        return "You will be prompted to use your device's biometric authentication."
      }
    } else {
      return 'You will be prompted to use Windows Hello, Touch ID, or another biometric method.'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <LocationTypeSelector
          locationType={locationType}
          setLocationType={setLocationType}
          attendanceType={attendanceType}
        />
        <div className="mt-2 flex items-center text-sm text-gray-600">
          {getLocationIcon()}
          <span className="ml-2">{getLocationDescription()}</span>
        </div>
      </div>

      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start">
          <Shield className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-900 mb-1">
              Biometric Verification Required
            </h4>
            <p className="text-sm text-blue-700">
              {getBiometricInstructions()}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="text-sm text-red-700 whitespace-pre-line">
            {error}
          </div>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={loading || submitting}
        className={`w-full px-6 py-4 rounded-lg font-medium flex items-center justify-center transition-all ${
          attendanceType === 'sign-in'
            ? 'bg-green-600 text-white hover:bg-green-700'
            : 'bg-orange-600 text-white hover:bg-orange-700'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {loading || submitting ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
            Verifying Biometric...
          </>
        ) : (
          <>
            <Shield className="mr-3" size={20} />
            {attendanceType === 'sign-in' ? 'Sign In' : 'Sign Out'} with
            Biometric
          </>
        )}
      </button>

      <div className="text-center">
        <p className="text-sm text-gray-500">
          {deviceInfo?.isMobile
            ? 'Touch your fingerprint sensor or look at your camera when prompted'
            : 'Follow the biometric authentication prompt when it appears'}
        </p>
      </div>
    </div>
  )
}

export default EnhancedAttendanceForm

import React from 'react'
import {
  AlertTriangle,
  CheckCircle,
  X,
  Building2,
  MapPin,
  Wifi,
} from 'lucide-react'

// Error Message Component
export const ErrorMessage = ({ message, onClose }) => (
  <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
    <div className="flex items-start justify-between">
      <div className="flex items-start">
        <AlertTriangle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0 text-red-500" />
        <div>
          <div className="font-medium mb-1">Error</div>
          <div className="text-sm">{message}</div>
        </div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="ml-2 text-red-400 hover:text-red-600 transition-colors"
        >
          <X size={16} />
        </button>
      )}
    </div>
  </div>
)

// Success Message Component
export const SuccessMessage = ({ message, onClose }) => (
  <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg">
    <div className="flex items-start justify-between">
      <div className="flex items-start">
        <CheckCircle className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0 text-green-500" />
        <div>
          <div className="font-medium mb-1">Success</div>
          <div className="text-sm">{message}</div>
        </div>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="ml-2 text-green-400 hover:text-green-600 transition-colors"
        >
          <X size={16} />
        </button>
      )}
    </div>
  </div>
)

// Location Type Selector Component
export const LocationTypeSelector = ({
  locationType,
  setLocationType,
  attendanceType,
}) => {
  const locationOptions = [
    {
      value: 'office',
      label: 'Office',
      icon: <Building2 size={20} />,
      description: 'Working from office premises',
      requiresLocation: true,
    },
    {
      value: 'site',
      label: 'Site',
      icon: <MapPin size={20} />,
      description: 'Working at client site or field location',
      requiresLocation: true,
    },
    {
      value: 'remote',
      label: 'Remote',
      icon: <Wifi size={20} />,
      description: 'Working from home or remote location',
      requiresLocation: false,
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-gray-700">
          Work Location
        </label>
        <span className="text-xs text-gray-500 capitalize">
          for {attendanceType.replace('-', ' ')}
        </span>
      </div>

      <div className="space-y-2">
        {locationOptions.map((option) => (
          <button
            key={option.value}
            onClick={() => setLocationType(option.value)}
            className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
              locationType === option.value
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center">
              <div
                className={`mr-3 ${
                  locationType === option.value
                    ? 'text-blue-600'
                    : 'text-gray-400'
                }`}
              >
                {option.icon}
              </div>
              <div className="flex-1">
                <div
                  className={`font-medium ${
                    locationType === option.value
                      ? 'text-blue-700'
                      : 'text-gray-700'
                  }`}
                >
                  {option.label}
                  {option.requiresLocation && (
                    <span className="ml-1 text-xs text-orange-500">📍</span>
                  )}
                </div>
                <div
                  className={`text-sm ${
                    locationType === option.value
                      ? 'text-blue-600'
                      : 'text-gray-500'
                  }`}
                >
                  {option.description}
                </div>
              </div>
              <div
                className={`w-4 h-4 rounded-full border-2 ml-2 ${
                  locationType === option.value
                    ? 'border-blue-500 bg-blue-500'
                    : 'border-gray-300'
                }`}
              >
                {locationType === option.value && (
                  <div className="w-full h-full rounded-full bg-white scale-50"></div>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {['office', 'site'].includes(locationType) && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-start">
            <MapPin className="w-4 h-4 mr-2 mt-0.5 text-yellow-600 flex-shrink-0" />
            <div className="text-sm text-yellow-700">
              <div className="font-medium mb-1">Location Required</div>
              <div>
                Your device location will be captured for {locationType}{' '}
                attendance verification.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

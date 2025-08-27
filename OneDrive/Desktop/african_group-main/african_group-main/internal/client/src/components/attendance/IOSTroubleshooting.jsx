import React, { useState } from 'react'
import { AlertTriangle, CheckCircle, Smartphone, Settings } from 'lucide-react'

const IOSTroubleshooting = ({
  deviceInfo,
  webAuthnSupport,
  onRetry,
  onClose,
}) => {
  const [expandedSection, setExpandedSection] = useState(null)

  if (!deviceInfo?.isIOS) return null

  const troubleshootingSteps = [
    {
      id: 'face-touch-id',
      title: 'Check Face ID / Touch ID Settings',
      icon: <Settings className="w-5 h-5" />,
      steps: [
        'Open Settings app on your iPhone/iPad',
        'Go to "Face ID & Passcode" (or "Touch ID & Passcode")',
        'Make sure "iPhone Unlock" or "iPad Unlock" is enabled',
        'Test Face ID/Touch ID by locking and unlocking your device',
      ],
    },
    {
      id: 'browser',
      title: 'Use Safari Browser',
      icon: <Smartphone className="w-5 h-5" />,
      steps: [
        'Close any other browsers (Chrome, Firefox, etc.)',
        'Open Safari browser',
        'Navigate back to this attendance page',
        'Try registration again in Safari',
      ],
    },
    {
      id: 'private-browsing',
      title: 'Disable Private Browsing',
      icon: <AlertTriangle className="w-5 h-5" />,
      steps: [
        'In Safari, tap the tabs button (bottom right)',
        'Make sure you\'re not in "Private" mode',
        'If you see "Private" at the bottom, tap it to switch to regular browsing',
        'Refresh this page and try again',
      ],
    },
    {
      id: 'ios-version',
      title: 'Check iOS Version',
      icon: <CheckCircle className="w-5 h-5" />,
      steps: [
        'Go to Settings > General > About',
        'Check your iOS version (needs iOS 14.0 or later)',
        'If older, update to the latest iOS version',
        'Restart your device after updating',
      ],
    },
  ]

  const currentIOSVersion =
    deviceInfo.userAgent.match(/OS (\d+)_(\d+)/)?.[0] || 'Unknown'

  return (
    <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-start mb-4">
        <Smartphone className="w-6 h-6 text-blue-600 mr-3 mt-0.5" />
        <div>
          <h3 className="font-semibold text-blue-900 mb-1">
            iOS Face ID / Touch ID Setup Help
          </h3>
          <p className="text-sm text-blue-700 mb-2">
            Having trouble with biometric registration on your iPhone/iPad? Try
            these steps:
          </p>
          <div className="text-xs text-blue-600 mb-4">
            Device: {deviceInfo.platform} • iOS Version: {currentIOSVersion}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {troubleshootingSteps.map((section) => (
          <div key={section.id} className="border border-blue-200 rounded">
            <button
              onClick={() =>
                setExpandedSection(
                  expandedSection === section.id ? null : section.id
                )
              }
              className="w-full p-3 text-left flex items-center justify-between hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center">
                {section.icon}
                <span className="ml-2 font-medium text-blue-900">
                  {section.title}
                </span>
              </div>
              <span className="text-blue-600">
                {expandedSection === section.id ? '−' : '+'}
              </span>
            </button>

            {expandedSection === section.id && (
              <div className="px-3 pb-3">
                <ol className="space-y-2">
                  {section.steps.map((step, index) => (
                    <li
                      key={index}
                      className="flex items-start text-sm text-blue-700"
                    >
                      <span className="inline-block w-5 h-5 bg-blue-200 text-blue-800 rounded-full text-xs flex items-center justify-center mt-0.5 mr-2 flex-shrink-0">
                        {index + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
        <div className="flex items-start">
          <AlertTriangle className="w-4 h-4 text-yellow-600 mr-2 mt-0.5" />
          <div className="text-sm text-yellow-700">
            <strong>Important:</strong> Web biometric authentication requires
            iOS 14.0+ and Safari browser. Some older iPhone/iPad models may not
            support this feature.
          </div>
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <button
          onClick={onRetry}
          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
        >
          Try Again
        </button>
        <button
          onClick={onClose}
          className="px-4 py-2 border border-blue-300 text-blue-700 rounded hover:bg-blue-50 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  )
}

export default IOSTroubleshooting

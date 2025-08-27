import React from 'react'

const DebugInfo = ({ deviceInfo, webAuthnSupport, show = false }) => {
  if (!show || !deviceInfo || !webAuthnSupport) return null

  return (
    <div className="mt-4 p-4 bg-gray-100 rounded-lg text-sm">
      <h3 className="font-bold mb-2">Debug Information</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <div>
          <h4 className="font-semibold mb-1">Device Info</h4>
          <div className="space-y-1">
            <div>Mobile: {deviceInfo.isMobile ? '✅ Yes' : '❌ No'}</div>
            <div>iOS: {deviceInfo.isIOS ? '✅ Yes' : '❌ No'}</div>
            <div>Android: {deviceInfo.isAndroid ? '✅ Yes' : '❌ No'}</div>
            <div>Chrome: {deviceInfo.isChrome ? '✅ Yes' : '❌ No'}</div>
            <div>Safari: {deviceInfo.isSafari ? '✅ Yes' : '❌ No'}</div>
            <div>HTTPS: {deviceInfo.isHttps ? '✅ Yes' : '❌ No'}</div>
            <div>Touch Points: {deviceInfo.maxTouchPoints}</div>
          </div>
        </div>
        <div>
          <h4 className="font-semibold mb-1">WebAuthn Support</h4>
          <div className="space-y-1">
            <div>WebAuthn: {webAuthnSupport.webAuthn ? '✅ Yes' : '❌ No'}</div>
            <div>
              Platform Auth:{' '}
              {webAuthnSupport.platformAuthenticator ? '✅ Yes' : '❌ No'}
            </div>
            <div>
              Secure Context:{' '}
              {webAuthnSupport.secureContext ? '✅ Yes' : '❌ No'}
            </div>
            <div>
              Conditional:{' '}
              {webAuthnSupport.conditionalMediation ? '✅ Yes' : '❌ No'}
            </div>
          </div>
        </div>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs text-gray-600">
          Show User Agent
        </summary>
        <div className="mt-1 text-xs text-gray-500 break-all">
          {deviceInfo.userAgent}
        </div>
      </details>
    </div>
  )
}

export default DebugInfo

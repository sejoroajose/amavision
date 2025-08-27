import { useState, useEffect } from 'react'

export const useMobileDetection = () => {
  const [deviceInfo, setDeviceInfo] = useState(null)
  const [webAuthnSupport, setWebAuthnSupport] = useState(null)

  useEffect(() => {
    const detectDevice = async () => {
      const ua = navigator.userAgent.toLowerCase()

      const info = {
        isMobile:
          /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(
            ua
          ),
        isIOS: /iphone|ipad|ipod/i.test(ua),
        isAndroid: /android/i.test(ua),
        isSafari: /safari/i.test(ua) && !/chrome/i.test(ua),
        isChrome: /chrome/i.test(ua),
        isFirefox: /firefox/i.test(ua),
        isHttps: window.location.protocol === 'https:',
        isLocalhost:
          window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1',
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        maxTouchPoints: navigator.maxTouchPoints || 0,
      }

      const support = {
        webAuthn: !!window.PublicKeyCredential,
        platformAuthenticator: false,
        conditionalMediation: false,
        secureContext: window.isSecureContext,
      }

      if (window.PublicKeyCredential) {
        try {
          support.platformAuthenticator =
            await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        } catch (e) {
          console.warn(
            'Could not check platform authenticator availability:',
            e
          )
        }

        try {
          if (PublicKeyCredential.isConditionalMediationAvailable) {
            support.conditionalMediation =
              await PublicKeyCredential.isConditionalMediationAvailable()
          }
        } catch (e) {
          console.warn('Conditional mediation not available:', e)
        }
      }

      setDeviceInfo(info)
      setWebAuthnSupport(support)
    }

    detectDevice()
  }, [])

  const isMobileDevice = deviceInfo?.isMobile || false
  const supportsWebAuthn = webAuthnSupport?.webAuthn || false
  const supportsPlatformAuth = webAuthnSupport?.platformAuthenticator || false

  return {
    deviceInfo,
    webAuthnSupport,
    isMobileDevice,
    supportsWebAuthn,
    supportsPlatformAuth,
    isReady: deviceInfo !== null && webAuthnSupport !== null,
  }
}

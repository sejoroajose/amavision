import api from './api'

class SimplifiedWebAuthnService {
  constructor() {
    this.authToken = null
    this.debugMode = true
  }


  /**
   * Enhanced debug logging
   */
  log(message, data = null) {
    if (this.debugMode) {
      console.log(`[WebAuthn] ${message}`, data || '')
    }
  }

  error(message, error = null) {
    console.error(`[WebAuthn ERROR] ${message}`, error || '')
  }

  /**
   * Debug domain info
   */
  getDomainInfo() {
    return {
      origin: window.location.origin,
      hostname: window.location.hostname,
      protocol: window.location.protocol,
      port: window.location.port,
    }
  }

  /**
   * Register WebAuthn credential (working - keeping as is)
   */
  async registerCredential(employeeId) {
    try {
      this.log('Current domain info:', this.getDomainInfo())
      this.log('Starting WebAuthn registration for:', employeeId)

      // Pre-flight checks
      if (!window.PublicKeyCredential) {
        throw new Error('WebAuthn is not supported by this browser')
      }

      const platformSupported = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      if (!platformSupported) {
        throw new Error('Biometric authentication not available. Please ensure biometrics are set up on your device.')
      }

      this.log('Platform authenticator available:', platformSupported)

      // Request registration options
      const requestPayload = {
        employeeId,
        origin: window.location.origin,
        hostname: window.location.hostname,
        // Add device info that might be missing
        deviceInfo: this.getDeviceInfo()
      }

      this.log('Sending registration request with payload:', requestPayload)

      const response = await api.post('/attendance/register/request', requestPayload)

      let options = response.data || response
      if (options && typeof options === 'object' && !options.hasOwnProperty('challenge')) {
        if (options.data) {
          options = options.data
        }
      }

      this.log('Registration options received:', {
        hasChallenge: !!options.challenge,
        challengeLength: options.challenge?.length,
        rpId: options.rp?.id,
        rpName: options.rp?.name,
        userId: options.user?.id,
        userName: options.user?.name,
        timeout: options.timeout,
        excludeCredentialsCount: options.excludeCredentials?.length || 0
      })

      if (!options || !options.challenge) {
        this.error('Invalid registration options received:', options)
        throw new Error('Invalid registration options received from server')
      }

      // Convert base64 data to ArrayBuffers
      let challenge, userId
      try {
        challenge = this.base64ToArrayBuffer(options.challenge)
        userId = this.base64ToArrayBuffer(options.user.id)
        this.log('Successfully converted challenge and user ID to ArrayBuffers')
      } catch (conversionError) {
        this.error('Failed to convert base64 data:', conversionError)
        throw new Error('Invalid data format received from server')
      }

      const publicKey = {
        ...options,
        challenge,
        user: {
          ...options.user,
          id: userId,
        },
        excludeCredentials: options.excludeCredentials?.map((cred) => {
          try {
            return {
              ...cred,
              id: this.base64ToArrayBuffer(cred.id),
            }
          } catch (e) {
            this.error('Failed to convert credential ID:', e)
            return null
          }
        }).filter(Boolean) || [],
        timeout: 300000, // 5 minutes
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'preferred',
          requireResidentKey: false,
          residentKey: 'discouraged',
        },
        attestation: 'none',
      }

      this.log('Final publicKey configuration:', {
        rpId: publicKey.rp?.id,
        challengeLength: publicKey.challenge.byteLength,
        userIdLength: publicKey.user.id.byteLength,
        excludeCredentialsCount: publicKey.excludeCredentials.length,
        timeout: publicKey.timeout
      })

      // Show user feedback
      this.showAuthenticationStatus('Please complete biometric setup when prompted...')

      this.log('Creating credential...')
      
      // Create the credential with timeout handling
      const credentialPromise = navigator.credentials.create({ publicKey })
      
      // Add a timeout wrapper for additional safety
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Registration timed out after 5 minutes')), 300000)
      })

      const credential = await Promise.race([credentialPromise, timeoutPromise])

      if (!credential) {
        this.error('No credential returned from create()')
        throw new Error('Failed to create credential - no response from authenticator')
      }

      this.log('Credential created successfully:', {
        id: credential.id,
        type: credential.type,
        responseType: credential.response.constructor.name
      })

      // Prepare registration data
      let registrationData
      try {
        registrationData = {
          credential: {
            id: credential.id,
            rawId: this.arrayBufferToBase64url(credential.rawId),
            type: credential.type,
            response: {
              clientDataJSON: this.arrayBufferToBase64url(credential.response.clientDataJSON),
              attestationObject: this.arrayBufferToBase64url(credential.response.attestationObject),
            },
          },
          token: options.token,
          registrationDomain: window.location.hostname,
          registrationOrigin: window.location.origin,
          // Add additional context
          deviceInfo: this.getDeviceInfo()
        }

        this.log('Registration data prepared, sending to server...')
      } catch (conversionError) {
        this.error('Failed to prepare registration data:', conversionError)
        throw new Error('Failed to process credential data')
      }

      // Send registration response
      this.showAuthenticationStatus('Saving biometric registration...')
      
      const result = await api.post('/attendance/register/response', registrationData)

      this.log('Registration response received:', result)

      let resultData = result.data || result
      if (resultData && typeof resultData === 'object' && resultData.data) {
        resultData = resultData.data
      }

      this.showAuthenticationStatus('Biometric setup completed successfully!')
      this.log('WebAuthn registration completed successfully')

      return resultData
    } catch (error) {
      this.error('Registration failed:', error)
      this.showAuthenticationStatus('Registration failed', true)
      this.handleWebAuthnError(error, 'registration')
      throw error
    }
  }

  /**
   * 🔧 IMPROVED: Authentication with better timeout and UX
   */
  async recordAttendance(employeeId, type, locationType, locationData = {}) {
    try {
      this.log('Current domain info:', this.getDomainInfo())
      this.log('Starting attendance recording:', { employeeId, type, locationType })

      this.showAuthenticationStatus('Preparing biometric authentication...')

      const authResponse = await api.post('/attendance/signin/request', {
        employee_id: employeeId,
        type,
        locationType,
        origin: window.location.origin,
        hostname: window.location.hostname,
      })

      let options = authResponse.data || authResponse
      if (options && typeof options === 'object' && !options.hasOwnProperty('challenge')) {
        if (options.data) {
          options = options.data
        }
      }

      this.log('Authentication options received:', options)
      this.log('rpId being used:', options.rpId)
      this.log('allowCredentials count:', options.allowCredentials?.length || 0)

      if (options.allowCredentials?.length > 0) {
        this.log('Credential IDs:', options.allowCredentials.map((c) => c.id))
      }

      if (!options || !options.challenge) {
        throw new Error('Invalid authentication options received from server')
      }

      if (!options.allowCredentials || options.allowCredentials.length === 0) {
        this.error('No credentials available for authentication')
        throw new Error('No passkeys found for this employee. Please register your biometric credentials first.')
      }

      const publicKey = {
        ...options,
        challenge: this.base64ToArrayBuffer(options.challenge),
        allowCredentials: options.allowCredentials.map((cred) => ({
          ...cred,
          id: this.base64ToArrayBuffer(cred.id),
        })),
        timeout: 180000,
        userVerification: 'preferred',
      }

      this.log('Starting authentication with rpId:', publicKey.rpId)
      this.showAuthenticationStatus('Please complete biometric authentication when prompted...')

      if (this.isIOSSafari()) {
        this.log('iOS Safari detected - ensuring user gesture activation')
      }

      this.log('About to authenticate with:', {
        rpId: publicKey.rpId,
        allowCredentials: publicKey.allowCredentials.map((c) => ({
          id: this.arrayBufferToBase64url(c.id).substring(0, 20) + '...',
          type: c.type,
          transports: c.transports,
        })),
        timeout: publicKey.timeout,
        userVerification: publicKey.userVerification,
      })

      const assertion = await navigator.credentials.get({ publicKey })

      if (!assertion) {
        throw new Error('Authentication failed - no assertion returned')
      }

      this.log('Authentication successful:', assertion.id)
      this.showAuthenticationStatus('Authentication successful, recording attendance...')

      const attendanceData = {
        id: assertion.id,
        rawId: this.arrayBufferToBase64url(assertion.rawId),
        type: assertion.type,
        response: {
          authenticatorData: this.arrayBufferToBase64url(assertion.response.authenticatorData),
          clientDataJSON: this.arrayBufferToBase64url(assertion.response.clientDataJSON),
          signature: this.arrayBufferToBase64url(assertion.response.signature),
          userHandle: assertion.response.userHandle
            ? this.arrayBufferToBase64url(assertion.response.userHandle)
            : null,
        },
        token: options.token,
        locationType,
        ...locationData,
      }

      const result = await api.post('/attendance/signin/response', attendanceData)

      this.log('Attendance recorded successfully')
      this.showAuthenticationStatus('Attendance recorded successfully!')

      let resultData = result.data || result
      if (resultData && typeof resultData === 'object' && resultData.data) {
        resultData = resultData.data
      }

      return resultData
    } catch (error) {
      this.error('Attendance error:', error)
      this.showAuthenticationStatus('Authentication failed', true)
      this.handleWebAuthnError(error, 'authentication')
      throw error
    }
  }

  isIOSSafari() {
    const ua = navigator.userAgent
    return /iPad|iPhone|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua)
  }

  /**
   * 🔧 NEW: Show authentication status to user
   */
  showAuthenticationStatus(message, isError = false) {
    let statusElement = document.getElementById('webauthn-status')

    if (!statusElement) {
      statusElement = document.createElement('div')
      statusElement.id = 'webauthn-status'
      statusElement.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        padding: 12px 24px;
        border-radius: 8px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 14px;
        font-weight: 500;
        z-index: 10000;
        transition: all 0.3s ease;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 90vw;
        text-align: center;
      `
      document.body.appendChild(statusElement)
    }

    statusElement.textContent = message
    statusElement.style.backgroundColor = isError ? '#ef4444' : '#3b82f6'
    statusElement.style.color = 'white'
    statusElement.style.opacity = '1'
    statusElement.style.transform = 'translateX(-50%) translateY(0)'

    setTimeout(() => {
      if (statusElement) {
        statusElement.style.opacity = '0'
        statusElement.style.transform = 'translateX(-50%) translateY(-10px)'
        setTimeout(() => {
          if (statusElement && statusElement.parentNode) {
            statusElement.parentNode.removeChild(statusElement)
          }
        }, 300)
      }
    }, isError ? 5000 : 3000)
  }

  /**
   * 🔧 NEW: Detect iOS Safari
   */
  isIOSSafari() {
    const ua = navigator.userAgent
    return (
      /iPad|iPhone|iPod/.test(ua) &&
      /Safari/.test(ua) &&
      !/CriOS|FxiOS/.test(ua)
    )
  }

  /**
   * 🔧 IMPROVED: Better error handling with user-friendly messages
   */
  handleWebAuthnError(error, operation) {
    const operationType = operation === 'registration' ? 'Registration' : 'Authentication'

    this.log(`Handling ${operationType} error:`, {
      name: error.name,
      message: error.message,
      code: error.code
    })

    switch (error.name) {
      case 'NotAllowedError':
        if (operation === 'registration') {
          throw new Error(
            'Biometric registration was cancelled or failed.\n\n' +
            'Please try again and complete the biometric setup when prompted.\n' +
            'Make sure to:\n' +
            '• Allow the biometric authentication when prompted\n' +
            '• Use your fingerprint, face, or PIN as requested\n' +
            '• Ensure your device supports biometric authentication'
          )
        } else {
          if (error.message?.includes('timeout')) {
            throw new Error('Authentication timed out. Please try again and complete the biometric authentication more quickly.')
          } else {
            throw new Error(
              'Biometric authentication was cancelled or failed.\n\n' +
              'Tips:\n' +
              '• Make sure you complete the biometric prompt when it appears\n' +
              '• Try using your fingerprint or face unlock\n' +
              "• If the prompt doesn't appear, try again"
            )
          }
        }

      case 'SecurityError':
        throw new Error('Security error: Please ensure you are on a secure connection (HTTPS) and try again.')

      case 'NotSupportedError':
        throw new Error('WebAuthn is not supported on this device or browser. Please use a supported device.')

      case 'InvalidStateError':
        if (operation === 'registration') {
          throw new Error('This device may already be registered. Please try signing in instead.')
        } else {
          throw new Error('Authentication failed. You may need to register your biometric credentials first.')
        }

      case 'ConstraintError':
        throw new Error('Device constraints not met. Please ensure biometric authentication is enabled on your device.')

      case 'TimeoutError':
        throw new Error(
          `${operationType} timed out. Please try again and complete the biometric authentication promptly.`
        )

      case 'AbortError':
        throw new Error(`${operationType} was aborted. Please try again.`)

      case 'UnknownError':
        throw new Error(
          `An unexpected error occurred during ${operation}. Please try again or contact support if the problem persists.`
        )

      default:
        if (error.message && !error.name) {
          throw error
        }
        throw new Error(
          `${operationType} failed: ${error.message || error.name || 'Unknown error'}\n\n` +
          'If this problem persists, please try:\n' +
          '• Refreshing the page\n' +
          '• Using a different browser\n' +
          '• Contacting support'
        )
    }
  }

  /**
   * 🔧 IMPROVED: Pre-authenticate check to give better feedback
   */
  async preAuthenticationCheck(employeeId) {
    try {
      if (!window.PublicKeyCredential) {
        throw new Error('WebAuthn not supported')
      }

      const platformSupported = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      if (!platformSupported) {
        throw new Error('Biometric authentication not available')
      }

      const credentials = await this.checkEmployeeCredentials(employeeId)
      if (!credentials.hasCredentials) {
        throw new Error('No biometric credentials registered')
      }

      return { ready: true, credentialCount: credentials.credentialCount }
    } catch (error) {
      return { ready: false, error: error.message }
    }
  }

  async getAttendanceStatus(employeeId, date = null) {
    try {
      const params = { employeeId }
      if (date) params.date = date

      const response = await api.get('/attendance/status', params)

      let data = response.data || response
      if (data && typeof data === 'object' && data.data) {
        data = data.data
      }

      return data
    } catch (error) {
      this.error('Status error:', error)
      throw error
    }
  }

  async checkEmployeeCredentials(employeeId) {
    try {
      this.log('Checking credentials for employee:', employeeId)
      const response = await api.get(`/attendance/credentials/check/${employeeId}`)

      let data = response.data || response
      if (data && typeof data === 'object' && !data.hasOwnProperty('credentialCount')) {
        if (data.data) {
          data = data.data
        }
      }

      this.log('Credential check response:', data)

      if (!data) {
        return {
          employeeId,
          credentialCount: 0,
          hasCredentials: false,
          lastRegistered: null,
        }
      }

      return {
        employeeId: data.employeeId || employeeId,
        credentialCount: data.credentialCount || 0,
        hasCredentials: data.hasCredentials || false,
        lastRegistered: data.lastRegistered || null,
      }
    } catch (error) {
      this.error('Credential check error:', error)
      return {
        employeeId,
        credentialCount: 0,
        hasCredentials: false,
        lastRegistered: null,
      }
    }
  }

  async getUserCredentials(employeeId) {
    try {
      const response = await api.get(`/attendance/credentials/${employeeId}`)
      let data = response.data || response
      if (data && typeof data === 'object' && data.data) {
        data = data.data
      }
      return data
    } catch (error) {
      this.error('Credentials error:', error)
      throw error
    }
  }

  async removeCredential(credentialId, employeeId) {
    try {
      const response = await api.delete(`/attendance/credentials/${credentialId}`, {
        data: { employeeId },
      })
      let data = response.data || response
      if (data && typeof data === 'object' && data.data) {
        data = data.data
      }
      return data
    } catch (error) {
      this.error('Remove credential error:', error)
      throw error
    }
  }

  async checkWebAuthnAvailability(employeeId) {
    try {
      this.log('Checking WebAuthn availability for:', employeeId)

      if (!window.PublicKeyCredential) {
        return { available: false, reason: 'Browser not supported' }
      }

      const platformSupported = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
      if (!platformSupported) {
        return {
          available: false,
          reason: 'No biometric authentication available',
        }
      }

      const credentials = await this.checkEmployeeCredentials(employeeId)
      const credentialCount = credentials?.credentialCount || 0
      const hasCredentials = credentialCount > 0

      this.log('WebAuthn availability result:', {
        available: true,
        hasCredentials,
        credentialCount,
        needsRegistration: !hasCredentials,
      })

      return {
        available: true,
        hasCredentials,
        credentialCount,
        needsRegistration: !hasCredentials,
      }
    } catch (error) {
      this.error('Availability check error:', error)
      return { available: false, reason: error.message }
    }
  }

  getBiometricName() {
    const ua = navigator.userAgent
    if (ua.includes('iPhone') || ua.includes('iPad')) {
      return 'Face ID or Touch ID'
    } else if (ua.includes('Android')) {
      return 'Fingerprint or Face Unlock'
    }
    return 'Biometric Authentication'
  }

  base64ToArrayBuffer(base64) {
    try {
      // Handle both base64 and base64url formats
      const base64Url = base64.replace(/-/g, '+').replace(/_/g, '/')
      const padded = base64Url + '==='.slice(0, (4 - (base64Url.length % 4)) % 4)
      
      const binaryString = atob(padded)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      return bytes.buffer
    } catch (error) {
      this.error('Base64 decode error for input:', { input: base64, error })
      throw new Error(`Invalid base64 data: ${error.message}`)
    }
  }


  arrayBufferToBase64url(buffer) {
    try {
      const bytes = new Uint8Array(buffer)
      let binary = ''
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i])
      }
      const base64 = btoa(binary)
      return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
    } catch (error) {
      this.error('ArrayBuffer to base64url conversion error:', error)
      throw new Error(`Failed to encode data: ${error.message}`)
    }
  }

  getDeviceInfo() {
    const ua = navigator.userAgent
    let deviceName = 'Unknown Device'
    let deviceType = 'desktop'
    let platform = 'unknown'

    if (ua.includes('iPhone')) {
      deviceName = 'iPhone'
      deviceType = 'mobile'
      platform = 'ios'
    } else if (ua.includes('iPad')) {
      deviceName = 'iPad'
      deviceType = 'tablet'
      platform = 'ios'
    } else if (ua.includes('Android')) {
      deviceName = 'Android Device'
      deviceType = /Mobile/.test(ua) ? 'mobile' : 'tablet'
      platform = 'android'
    } else if (ua.includes('Windows')) {
      deviceName = 'Windows PC'
      platform = 'windows'
    } else if (ua.includes('Mac')) {
      deviceName = 'Mac'
      platform = 'macos'
    }

    return {
      deviceName,
      deviceType,
      platform,
      userAgent: ua,
      isMobile: deviceType === 'mobile',
      browser: this.getBrowserInfo()
    }
  }
  
  getBrowserInfo() {
    const ua = navigator.userAgent
    if (ua.includes('Chrome') && !ua.includes('Edge')) return 'chrome'
    if (ua.includes('Firefox')) return 'firefox'
    if (ua.includes('Safari') && !ua.includes('Chrome')) return 'safari'
    if (ua.includes('Edge')) return 'edge'
    return 'unknown'
  }

  getBiometricName() {
    const ua = navigator.userAgent
    if (ua.includes('iPhone') || ua.includes('iPad')) {
      return 'Face ID or Touch ID'
    } else if (ua.includes('Android')) {
      return 'Fingerprint or Face Unlock'
    }
    return 'Biometric Authentication'
  }

  setAuthToken(token) {
    this.authToken = token
  }

  clearAuthToken() {
    this.authToken = null
  }

  getCurrentToken() {
    return this.authToken
  }
}

export default new SimplifiedWebAuthnService()

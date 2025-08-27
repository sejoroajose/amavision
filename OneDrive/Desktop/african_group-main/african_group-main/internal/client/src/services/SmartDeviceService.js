import api from './api'
import EnhancedDeviceDetection from './EnhancedDeviceDetection'

const API_URL = 'https://african-group-qk4l.onrender.com/api'

class SmartDeviceService {
  constructor(baseUrl = API_URL) {
    this.baseUrl = baseUrl
    this.deviceDetection = EnhancedDeviceDetection
    this.authToken = null
  }

  /**
   * Smart device registration check that works even after cookie clearing
   */
  async checkSmartDeviceRegistration(employeeId) {
    try {
      console.log('Starting smart device registration check...')

      // Get persistent device identifier
      const deviceId = await this.deviceDetection.getPersistentDeviceId()
      const capabilities = await this.deviceDetection.getDeviceCapabilities()

      console.log('Device capabilities:', capabilities)

      // Check locally first
      const localRegistration = this.getLocalRegistrationStatus(deviceId)
      if (localRegistration.isRegistered) {
        console.log('Found local registration')
        return { isRegistered: true, source: 'local', deviceId }
      }

      // Check with server using multiple identification methods
      const serverCheck = await this.checkServerRegistration(employeeId, {
        deviceId,
        fingerprint: capabilities.fingerprint,
        platform: capabilities.platform,
        isMobile: capabilities.isMobile,
        userAgent: navigator.userAgent,
      })

      if (serverCheck.isRegistered) {
        console.log('Found server registration')
        // Update local storage
        this.setLocalRegistrationStatus(deviceId, true)
        return {
          isRegistered: true,
          source: 'server',
          deviceId: serverCheck.deviceId,
          matchConfidence: serverCheck.confidence,
        }
      }

      console.log('No registration found')
      return { isRegistered: false, deviceId }
    } catch (error) {
      console.error('Smart registration check failed:', error)
      return { isRegistered: false, error: error.message }
    }
  }

  /**
   * Check server registration with multiple matching strategies
   */
  async checkServerRegistration(employeeId, deviceInfo) {
    try {
      const response = await api.post('/attendance/device/status', {
        employeeId,
        deviceInfo,
      })

      return response
    } catch (error) {
      console.warn('Server registration check failed:', error)
      return { isRegistered: false }
    }
  }

  /**
   * Enhanced device registration that stores comprehensive device info
   */
  async registerDeviceSmartly(employeeId) {
    try {
      console.log('Starting smart device registration...')

      const capabilities = await this.deviceDetection.getDeviceCapabilities()
      const deviceId = await this.deviceDetection.getPersistentDeviceId()
      if (!capabilities.webauthn) {
        throw new Error('WebAuthn not supported on this device')
      }

      if (!capabilities.platform) {
        throw new Error(
          `${this.getBiometricName(
            capabilities
          )} not available. Please enable biometric authentication in your device settings.`
        )
      }

      // Enhanced device info for server storage
      const enhancedDeviceInfo = {
        deviceIdentifier: deviceId,
        deviceName: this.getDeviceName(),
        deviceType: this.detectDeviceType(),
        platform: capabilities.platform ? 'platform' : 'cross-platform',
        fingerprint: capabilities.fingerprint,
        hardwareFingerprint:
          await this.deviceDetection.generateHardwareFingerprint(),
        userAgent: navigator.userAgent,
        capabilities: {
          webauthn: capabilities.webauthn,
          platform: capabilities.platform,
          isMobile: capabilities.isMobile,
          isIOS: capabilities.isIOS,
          isAndroid: capabilities.isAndroid,
          biometricType: this.getBiometricType(capabilities),
        },
        browserInfo: this.getBrowserInfo(),
        screenResolution: `${screen.width}x${screen.height}`,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        language: navigator.language,
        timestamp: new Date().toISOString(),
      }

      console.log('Enhanced device info:', enhancedDeviceInfo)

      const options = await api.post('/attendance/register/request', {
        employeeId,
        deviceIdentifier: deviceId,
        deviceInfo: enhancedDeviceInfo,
      })

      // Create WebAuthn credential with mobile optimization
      const publicKey = this.createOptimizedCredentialOptions(
        options,
        capabilities
      )
      const credential = await this.createCredentialWithRetry(
        publicKey,
        capabilities
      )

      // Send registration response
      const registrationData = {
        credential: {
          id: credential.id,
          type: credential.type,
          rawId: this.arrayBufferToBase64url(credential.rawId),
          response: {
            clientDataJSON: this.arrayBufferToBase64url(
              credential.response.clientDataJSON
            ),
            attestationObject: this.arrayBufferToBase64url(
              credential.response.attestationObject
            ),
          },
        },
        deviceInfo: enhancedDeviceInfo,
        state: options.state,
      }

      const result = await api.post(
        '/attendance/register/response',
        registrationData
      )

      // Store registration locally
      this.setLocalRegistrationStatus(deviceId, true, {
        registeredAt: new Date().toISOString(),
        credentialId: credential.id,
        capabilities: enhancedDeviceInfo.capabilities,
      })

      console.log('Smart device registration completed')
      return result
    } catch (error) {
      console.error('Smart device registration failed:', error)
      this.handleRegistrationError(error, capabilities)
      throw error
    }
  }

  /**
   * Smart attendance recording with fallback mechanisms
   */
  async recordAttendanceSmartly(employeeId, type, locationData) {
    try {
      console.log('Starting smart attendance recording...')

      const capabilities = await this.deviceDetection.getDeviceCapabilities()
      const deviceId = await this.deviceDetection.getPersistentDeviceId()

      // Verify device is still registered
      const registrationCheck = await this.checkSmartDeviceRegistration(
        employeeId
      )
      if (!registrationCheck.isRegistered) {
        throw new Error(
          'Device not registered. Please register your device first.'
        )
      }

      // Get authentication options
      const authOptions = await api.post('/attendance/signin/request', {
        employee_id: employeeId,
        type,
        locationType: locationData.locationType,
        deviceInfo: {
          deviceIdentifier: deviceId,
          fingerprint: capabilities.fingerprint,
        },
      })

      // Create authentication request
      const publicKey = {
        ...authOptions,
        challenge: this.base64ToArrayBuffer(authOptions.challenge),
        allowCredentials:
          authOptions.allowCredentials?.map((cred) => ({
            ...cred,
            id: this.base64ToArrayBuffer(cred.id),
          })) || [],
        userVerification: 'preferred',
        timeout: capabilities.isMobile ? 120000 : 60000,
      }

      // Authenticate with retry logic
      const credential = await this.authenticateWithRetry(
        publicKey,
        capabilities
      )

      // Send authentication response
      const authResponse = {
        id: credential.id,
        rawId: this.arrayBufferToBase64url(credential.rawId),
        type: credential.type,
        response: {
          clientDataJSON: this.arrayBufferToBase64url(
            credential.response.clientDataJSON
          ),
          authenticatorData: this.arrayBufferToBase64url(
            credential.response.authenticatorData
          ),
          signature: this.arrayBufferToBase64url(credential.response.signature),
        },
        deviceInfo: {
          deviceIdentifier: deviceId,
          fingerprint: capabilities.fingerprint,
        },
        locationType: locationData.locationType,
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        address: locationData.address,
        notes: locationData.notes || '',
        token: authOptions.token,
      }

      if (credential.response.userHandle) {
        authResponse.response.userHandle = this.arrayBufferToBase64url(
          credential.response.userHandle
        )
      }

      const result = await api.post('/attendance/signin/response', authResponse)

      // Update local registration timestamp
      this.updateLocalRegistrationUsage(deviceId)

      console.log('Smart attendance recording completed')
      return result
    } catch (error) {
      console.error('Smart attendance recording failed:', error)
      this.handleAuthenticationError(error, capabilities)
      throw error
    }
  }

  /**
   * Create optimized credential options for different platforms
   */
  createOptimizedCredentialOptions(options, capabilities) {
    const baseOptions = {
      ...options,
      challenge: this.base64ToArrayBuffer(options.challenge),
      user: {
        ...options.user,
        id: this.base64ToArrayBuffer(options.user.id),
      },
      excludeCredentials:
        options.excludeCredentials?.map((cred) => ({
          ...cred,
          id: this.base64ToArrayBuffer(cred.id),
        })) || [],
    }

    // Platform-specific optimizations
    if (capabilities.isIOS) {
      return {
        ...baseOptions,
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'preferred',
          requireResidentKey: false,
          residentKey: 'discouraged',
        },
        attestation: 'none',
        timeout: 300000, // 5 minutes for iOS
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' }, // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
      }
    } else if (capabilities.isAndroid) {
      return {
        ...baseOptions,
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'preferred',
          requireResidentKey: false,
          residentKey: 'discouraged',
        },
        attestation: 'none',
        timeout: 180000, // 3 minutes for Android
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' }, // ES256
          { alg: -257, type: 'public-key' }, // RS256
        ],
      }
    }

    // Desktop fallback
    return {
      ...baseOptions,
      authenticatorSelection: {
        authenticatorAttachment: capabilities.platform ? 'platform' : undefined,
        userVerification: 'preferred',
        requireResidentKey: false,
        residentKey: 'discouraged',
      },
      attestation: 'none',
      timeout: 60000,
    }
  }

  /**
   * Create credential with smart retry logic
   */
  async createCredentialWithRetry(publicKey, capabilities, maxRetries = 2) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Credential creation attempt ${attempt + 1}`)

        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, 2000))
          publicKey = this.relaxCredentialOptions(
            publicKey,
            capabilities,
            attempt
          )
        }

        return await navigator.credentials.create({ publicKey })
      } catch (error) {
        console.warn(`Attempt ${attempt + 1} failed:`, error.name)

        if (attempt === maxRetries || !this.isRetryableError(error)) {
          throw error
        }
      }
    }
  }

  /**
   * Authenticate with smart retry logic
   */
  async authenticateWithRetry(publicKey, capabilities, maxRetries = 2) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Authentication attempt ${attempt + 1}`)

        if (attempt > 0) {
          await new Promise((resolve) => setTimeout(resolve, 1500))
          publicKey = this.relaxAuthOptions(publicKey, capabilities, attempt)
        }

        return await navigator.credentials.get({ publicKey })
      } catch (error) {
        console.warn(`Auth attempt ${attempt + 1} failed:`, error.name)

        if (attempt === maxRetries || !this.isRetryableError(error)) {
          throw error
        }
      }
    }
  }

  // Utility methods
  getLocalRegistrationStatus(deviceId) {
    try {
      const stored = localStorage.getItem(`smart-registration-${deviceId}`)
      return stored ? JSON.parse(stored) : { isRegistered: false }
    } catch {
      return { isRegistered: false }
    }
  }

  setLocalRegistrationStatus(deviceId, isRegistered, additionalData = {}) {
    try {
      const data = {
        isRegistered,
        timestamp: new Date().toISOString(),
        ...additionalData,
      }
      localStorage.setItem(
        `smart-registration-${deviceId}`,
        JSON.stringify(data)
      )
    } catch (error) {
      console.warn('Could not store registration status locally:', error)
    }
  }

  updateLocalRegistrationUsage(deviceId) {
    try {
      const stored = this.getLocalRegistrationStatus(deviceId)
      if (stored.isRegistered) {
        stored.lastUsed = new Date().toISOString()
        localStorage.setItem(
          `smart-registration-${deviceId}`,
          JSON.stringify(stored)
        )
      }
    } catch (error) {
      console.warn('Could not update local usage:', error)
    }
  }

  getBiometricName(capabilities) {
    if (capabilities.isIOS) return 'Face ID or Touch ID'
    if (capabilities.isAndroid) return 'Fingerprint or Face Unlock'
    return 'Biometric Authentication'
  }

  getBiometricType(capabilities) {
    if (capabilities.isIOS) return 'face-touch-id'
    if (capabilities.isAndroid) return 'fingerprint-face'
    return 'platform-biometric'
  }

  getDeviceName() {
    const ua = navigator.userAgent
    if (ua.includes('iPhone')) return 'iPhone'
    if (ua.includes('iPad')) return 'iPad'
    if (ua.includes('Android')) return 'Android Device'
    if (ua.includes('Windows')) return 'Windows PC'
    if (ua.includes('Mac')) return 'Mac'
    return 'Unknown Device'
  }

  detectDeviceType() {
    const ua = navigator.userAgent
    if (/Mobi|Android|iPhone|iPad|iPod/.test(ua)) return 'mobile'
    if (/Tablet|iPad/.test(ua)) return 'tablet'
    return 'desktop'
  }

  getBrowserInfo() {
    return {
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      cookieEnabled: navigator.cookieEnabled,
      onLine: navigator.onLine,
    }
  }

  relaxCredentialOptions(options, capabilities, attempt) {
    return {
      ...options,
      authenticatorSelection: {
        ...options.authenticatorSelection,
        userVerification: attempt === 1 ? 'discouraged' : 'preferred',
      },
      timeout: options.timeout + 30000 * attempt,
    }
  }

  relaxAuthOptions(options, capabilities, attempt) {
    return {
      ...options,
      userVerification: attempt === 1 ? 'discouraged' : 'preferred',
      timeout: options.timeout + 20000 * attempt,
    }
  }

  isRetryableError(error) {
    const nonRetryableErrors = [
      'NotAllowedError',
      'SecurityError',
      'InvalidStateError',
    ]
    return !nonRetryableErrors.includes(error.name)
  }

  handleRegistrationError(error, capabilities) {
    if (error.name === 'NotAllowedError') {
      const biometricName = this.getBiometricName(capabilities)
      throw new Error(
        `${biometricName} was cancelled or failed. Please try again and complete the biometric authentication.`
      )
    }
    // Re-throw the original error if not handled
    throw error
  }

  handleAuthenticationError(error, capabilities) {
    if (error.name === 'NotAllowedError') {
      const biometricName = this.getBiometricName(capabilities)
      throw new Error(
        `${biometricName} authentication was cancelled. Please try again.`
      )
    }
    // Re-throw the original error if not handled
    throw error
  }

  // Utility methods for base64 conversion
  base64ToArrayBuffer(base64) {
    const base64Url = base64.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64Url + '==='.slice(0, (4 - (base64Url.length % 4)) % 4)
    const binaryString = atob(padded)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    return bytes.buffer
  }

  arrayBufferToBase64url(buffer) {
    const bytes = new Uint8Array(buffer)
    const binary = String.fromCharCode(...bytes)
    const base64 = btoa(binary)
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  }

  // Token management
  setAuthToken(token) {
    this.authToken = token
  }

  clearAuthToken() {
    this.authToken = null
  }

  getCurrentToken() {
    return this.authToken || localStorage.getItem('token')
  }
}

export default new SmartDeviceService()

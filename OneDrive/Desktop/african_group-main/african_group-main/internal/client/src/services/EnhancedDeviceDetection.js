class EnhancedDeviceDetection {
  constructor() {
    this.deviceFingerprint = null
    this.hardwareFingerprint = null
  }

  /**
   * Generate a comprehensive device fingerprint that survives cookie clearing
   */
  async generateDeviceFingerprint() {
    try {
      const components = []

      components.push(navigator.hardwareConcurrency || 'unknown')
      components.push(navigator.deviceMemory || 'unknown')
      components.push(screen.width + 'x' + screen.height)
      components.push(screen.colorDepth)
      components.push(navigator.maxTouchPoints || 0)

      // Platform-specific identifiers
      components.push(navigator.userAgentData.platform)
      components.push(navigator.userAgent)
      components.push(new Date().getTimezoneOffset())
      components.push(navigator.language)
      components.push(navigator.languages?.join(',') || '')

      // Canvas fingerprinting (more persistent)
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      ctx.textBaseline = 'top'
      ctx.font = '14px Arial'
      ctx.fillText('Device fingerprint test', 2, 2)
      components.push(canvas.toDataURL())

      // WebGL fingerprinting
      const gl =
        canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
      if (gl) {
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
        if (debugInfo) {
          components.push(
            gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || ''
          )
          components.push(
            gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || ''
          )
        }
      }

      if (window.AudioContext || window.webkitAudioContext) {
        const audioCtx = new (window.AudioContext ||
          window.webkitAudioContext)()
        const oscillator = audioCtx.createOscillator()
        const analyser = audioCtx.createAnalyser()
        const gain = audioCtx.createGain()

        oscillator.connect(analyser)
        analyser.connect(gain)
        gain.connect(audioCtx.destination)

        components.push(audioCtx.sampleRate.toString())
        components.push(analyser.frequencyBinCount.toString())

        audioCtx.close()
      }

      // Combine all components
      const fingerprint = components.join('|')
      const hash = await this.generateHash(fingerprint)

      this.deviceFingerprint = hash
      return hash
    } catch (error) {
      console.warn('Error generating device fingerprint:', error)
      // Fallback to basic fingerprint
      return await this.generateBasicFingerprint()
    }
  }

  /**
   * Generate hardware-specific fingerprint for WebAuthn
   */
  async generateHardwareFingerprint() {
    try {
      // Check for platform authenticator availability
      let platformSupport = false
      if (window.PublicKeyCredential) {
        try {
          platformSupport =
            await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        } catch (e) {
          platformSupport = false
        }
      }

      const components = [
        navigator.userAgent,
        navigator.userAgentData.platform,
        screen.width + 'x' + screen.height,
        navigator.hardwareConcurrency || 0,
        navigator.deviceMemory || 0,
        platformSupport ? 'platform-auth' : 'no-platform-auth',
        navigator.maxTouchPoints || 0,
      ]

      const fingerprint = components.join('|')
      const hash = await this.generateHash(fingerprint)

      this.hardwareFingerprint = hash
      return hash
    } catch (error) {
      console.warn('Error generating hardware fingerprint:', error)
      return 'hardware-unknown-' + Date.now()
    }
  }

  /**
   * Generate SHA-256 hash
   */
  async generateHash(data) {
    if (crypto.subtle) {
      const encoder = new TextEncoder()
      const dataBuffer = encoder.encode(data)
      const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
    } else {
      // Fallback for older browsers
      let hash = 0
      for (let i = 0; i < data.length; i++) {
        const char = data.charCodeAt(i)
        hash = (hash << 5) - hash + char
        hash = hash & hash // Convert to 32-bit integer
      }
      return Math.abs(hash).toString(16)
    }
  }

  /**
   * Basic fingerprint fallback
   */
  async generateBasicFingerprint() {
    const components = [
      navigator.userAgent,
      navigator.platform,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      navigator.language,
    ]

    return await this.generateHash(components.join('|'))
  }

  /**
   * Get persistent device identifier
   */
  async getPersistentDeviceId() {
    // Try to get from multiple storage locations
    let deviceId =
      localStorage.getItem('attendance-device-id') ||
      sessionStorage.getItem('attendance-device-id')

    if (!deviceId) {
      // Generate new persistent ID
      const fingerprint = await this.generateDeviceFingerprint()
      const hardwareFingerprint = await this.generateHardwareFingerprint()

      deviceId = `dev_${fingerprint.substring(
        0,
        16
      )}_${hardwareFingerprint.substring(0, 8)}_${Date.now().toString(36)}`

      // Store in multiple locations
      try {
        localStorage.setItem('attendance-device-id', deviceId)
        sessionStorage.setItem('attendance-device-id', deviceId)
      } catch (e) {
        console.warn('Storage not available:', e)
      }
    }

    return deviceId
  }

  /**
   * Check if device capabilities match registered device
   */
  async verifyDeviceCapabilities(expectedCapabilities) {
    try {
      const currentFingerprint = await this.generateHardwareFingerprint()
      const currentCapabilities = await this.getDeviceCapabilities()

      return {
        fingerprintMatch:
          currentFingerprint === expectedCapabilities.fingerprint,
        platformMatch:
          currentCapabilities.platform === expectedCapabilities.platform,
        isMobileMatch:
          currentCapabilities.isMobile === expectedCapabilities.isMobile,
        confidence: this.calculateMatchConfidence(
          currentCapabilities,
          expectedCapabilities
        ),
      }
    } catch (error) {
      console.warn('Error verifying device capabilities:', error)
      return { fingerprintMatch: false, confidence: 0 }
    }
  }

  /**
   * Get current device capabilities
   */
  async getDeviceCapabilities() {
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
      fingerprint: await this.generateHardwareFingerprint(),
    }

    if (capabilities.webauthn) {
      try {
        capabilities.platform = await Promise.race([
          PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(),
          new Promise((resolve) => setTimeout(() => resolve(false), 2000)),
        ])
      } catch (error) {
        console.warn('Platform authenticator check failed:', error)
        capabilities.platform = capabilities.isMobile 
      }
    }

    return capabilities
  }

  /**
   * Calculate match confidence between device capabilities
   */
  calculateMatchConfidence(current, expected) {
    let matches = 0
    let total = 0

    const compareFields = [
      'platform',
      'isMobile',
      'isIOS',
      'isAndroid',
      'webauthn',
    ]

    compareFields.forEach((field) => {
      total++
      if (current[field] === expected[field]) {
        matches++
      }
    })

    return (matches / total) * 100
  }
}

export default new EnhancedDeviceDetection()

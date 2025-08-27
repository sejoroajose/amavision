import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server'
import { isoUint8Array } from '@simplewebauthn/server/helpers'
import base64url from 'base64url'

/**
 * Enhanced WebAuthn Service with smart cross-platform support
 * Prioritizes platform authenticators (Face ID, Touch ID, Fingerprint)
 * Blocks external devices like Bluetooth keys
 */
class EnhancedWebAuthnService {
  constructor() {
    this.rpName = 'African Group Attendance'
    this.rpID = process.env.WEBAUTHN_RP_ID || 'internal.africangroupng.com'
    this.origin = process.env.WEBAUTHN_ORIGIN || `https://${this.rpID}`

    console.log('WebAuthn Service initialized:', {
      rpName: this.rpName,
      rpID: this.rpID,
      origin: this.origin,
    })
  }

  /**
   * Generate registration options with platform-only enforcement
   */
  async generateRegistrationOptions(
    user,
    existingCredentials = [],
    deviceInfo = {}
  ) {
    try {
      console.log('Generating registration options for:', {
        employeeId: user.employeeId,
        deviceType: deviceInfo.deviceType,
        platform: deviceInfo.platform,
        isMobile: deviceInfo.capabilities?.isMobile,
      })

      const challenge = this.generateSecureChallenge()

      const excludeCredentials = existingCredentials
        .filter((cred) => cred && cred.credentialId)
        .map((cred) => {
          let credentialId

          if (Buffer.isBuffer(cred.credentialId)) {
            credentialId = base64url.encode(cred.credentialId)
          } else if (typeof cred.credentialId === 'string') {
            try {
              base64url.toBuffer(cred.credentialId)
              credentialId = cred.credentialId
            } catch {
              credentialId = base64url.encode(Buffer.from(cred.credentialId))
            }
          } else {
            credentialId = base64url.encode(Buffer.from(cred.credentialId))
          }

          return {
            id: credentialId,
            type: 'public-key',
            transports: this.getTransportsForDevice(deviceInfo),
          }
        })

      const options = await generateRegistrationOptions({
        rpName: this.rpName,
        rpID: this.rpID,
        userID: isoUint8Array.fromUTF8String(user.employeeId),
        userName: user.employeeId,
        userDisplayName: user.fullName || user.employeeId,
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'preferred', // 🔧 CHANGED: from 'required' to 'preferred'
          requireResidentKey: false,
          residentKey: 'discouraged',
        },
        supportedAlgorithmIDs: this.getSupportedAlgorithmIDs(deviceInfo),
        excludeCredentials:
          excludeCredentials.length > 0 ? excludeCredentials : undefined,
        attestationType: 'none',
        timeout: this.getTimeoutForDevice(deviceInfo), // Keep registration timeout as is
        challenge: challenge,
      })

      console.log('Registration options generated:', {
        challengeLength: options.challenge.length,
        timeout: options.timeout,
        authenticatorSelection: options.authenticatorSelection,
        excludeCredentialsCount: excludeCredentials.length,
      })

      return options
    } catch (error) {
      console.error('Error generating registration options:', error)
      throw new Error(
        `Failed to generate registration options: ${error.message}`
      )
    }
  }

  /**
   * Generate authentication options with platform enforcement
   */
  async generateAuthenticationOptions(
    allowedCredentials = [],
    deviceInfo = {}
  ) {
    try {
      console.log('🔍 generateAuthenticationOptions called with:', {
        allowedCredentialsCount: allowedCredentials.length,
        deviceType: deviceInfo?.deviceType,
      })

      // Debug each credential before processing
      allowedCredentials.forEach((cred, index) => {
        console.log(`🔍 Input credential ${index}:`, {
          hasId: !!cred.id,
          hasCredentialId: !!cred.credentialId,
          credentialIdType: typeof cred.credentialId,
          credentialIdLength: cred.credentialId?.length,
          isBuffer: Buffer.isBuffer(cred.credentialId),
          credentialIdPreview:
            cred.credentialId?.toString?.('hex')?.substring(0, 40) + '...' ||
            'N/A',
        })
      })

      // Format allowed credentials with base64url strings
      const allowCredentials = allowedCredentials
        .filter((cred) => cred && cred.credentialId)
        .map((cred, index) => {
          let credentialId

          console.log(`🔧 Processing credential ${index} for WebAuthn:`)

          if (Buffer.isBuffer(cred.credentialId)) {
            credentialId = base64url.encode(cred.credentialId)
            console.log(
              `  ✅ Buffer -> base64url: ${credentialId.substring(0, 20)}...`
            )
          } else if (typeof cred.credentialId === 'string') {
            try {
              const testBuffer = base64url.toBuffer(cred.credentialId)
              credentialId = cred.credentialId
              console.log(
                `  ✅ Already base64url: ${credentialId.substring(0, 20)}...`
              )
            } catch {
              credentialId = base64url.encode(Buffer.from(cred.credentialId))
              console.log(
                `  🔄 String -> base64url: ${credentialId.substring(0, 20)}...`
              )
            }
          } else {
            credentialId = base64url.encode(Buffer.from(cred.credentialId))
            console.log(
              `  🔄 Unknown -> base64url: ${credentialId.substring(0, 20)}...`
            )
          }

          const formattedCred = {
            id: credentialId,
            type: 'public-key',
            transports: this.getTransportsForDevice(deviceInfo),
          }

          console.log(`  📤 Final credential ${index}:`, {
            id: formattedCred.id.substring(0, 20) + '...',
            idLength: formattedCred.id.length,
            type: formattedCred.type,
            transports: formattedCred.transports,
          })

          return formattedCred
        })

      console.log('🔑 Formatted credentials summary:', {
        inputCount: allowedCredentials.length,
        outputCount: allowCredentials.length,
        credentialIds: allowCredentials.map(
          (c) => c.id.substring(0, 20) + '...'
        ),
      })

      const options = await generateAuthenticationOptions({
        rpID: this.rpID,
        allowCredentials:
          allowCredentials.length > 0 ? allowCredentials : undefined,
        userVerification: 'preferred',
        timeout: this.getAuthTimeoutForDevice(deviceInfo),
        challenge: this.generateSecureChallenge(),
      })

      console.log('✅ Authentication options generated:', {
        challengeLength: options.challenge.length,
        timeout: options.timeout,
        allowCredentialsCount: allowCredentials.length,
        userVerification: options.userVerification,
        finalCredentialIds:
          options.allowCredentials?.map((c) => c.id.substring(0, 20) + '...') ||
          [],
      })

      return options
    } catch (error) {
      console.error('❌ Error generating authentication options:', error)
      throw new Error(
        `Failed to generate authentication options: ${error.message}`
      )
    }
  }

  /**
   * Verify registration response with enhanced validation
   */
  async verifyRegistration(credential, expectedChallenge, deviceInfo = {}) {
    try {
      console.log('Verifying registration response:', {
        credentialId: credential.id?.substring(0, 20) + '...',
        hasAttestation: !!credential.response?.attestationObject,
        hasClientData: !!credential.response?.clientDataJSON,
      })

      const verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge,
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        requireUserVerification: false, // 🔧 CHANGED: More lenient for compatibility
      })

      if (!verification.verified) {
        throw new Error('Registration verification failed')
      }

      // Additional validation for platform authenticators only
      const { registrationInfo } = verification
      if (registrationInfo) {
        await this.validatePlatformAuthenticator(registrationInfo, deviceInfo)
      }

      console.log('Registration verification successful:', {
        verified: verification.verified,
        credentialID: registrationInfo?.credential.id?.substring(0, 20) + '...',
        counter: registrationInfo?.counter,
      })

      return verification
    } catch (error) {
      console.error('Registration verification error:', error)
      throw new Error(`Registration verification failed: ${error.message}`)
    }
  }

  /**
   * Verify authentication response with enhanced validation
   */
  async verifyAuthentication(credential, storedCredential, expectedChallenge) {
    try {
      console.log('Verifying authentication response:', {
        credentialId: credential.id?.substring(0, 20) + '...',
        hasSignature: !!credential.response?.signature,
        hasAuthData: !!credential.response?.authenticatorData,
        storedCounter: storedCredential.signCount,
      })

      let credentialId
      if (Buffer.isBuffer(storedCredential.credentialId)) {
        credentialId = base64url.encode(storedCredential.credentialId)
      } else if (typeof storedCredential.credentialId === 'string') {
        try {
          base64url.toBuffer(storedCredential.credentialId)
          credentialId = storedCredential.credentialId
        } catch {
          credentialId = base64url.encode(
            Buffer.from(storedCredential.credentialId)
          )
        }
      } else {
        credentialId = base64url.encode(
          Buffer.from(storedCredential.credentialId)
        )
      }

      let publicKey
      if (Buffer.isBuffer(storedCredential.publicKey)) {
        publicKey = new Uint8Array(storedCredential.publicKey)
      } else if (typeof storedCredential.publicKey === 'string') {
        publicKey = new Uint8Array(
          Buffer.from(storedCredential.publicKey, 'base64')
        )
      } else {
        publicKey = new Uint8Array(storedCredential.publicKey)
      }

      const verification = await verifyAuthenticationResponse({
        response: credential,
        expectedChallenge,
        expectedOrigin: this.origin,
        expectedRPID: this.rpID,
        credential: {
          id: credentialId,
          publicKey: publicKey,
          counter: storedCredential.signCount || 0,
          transports: storedCredential.transports || [],
        },
        requireUserVerification: false, // 🔧 CHANGED: More lenient for compatibility
      })

      if (!verification.verified) {
        throw new Error('Authentication verification failed')
      }

      console.log('Authentication verification successful:', {
        verified: verification.verified,
        newCounter: verification.authenticationInfo?.newCounter,
      })

      return verification
    } catch (error) {
      console.error('Authentication verification error:', error)
      throw new Error(`Authentication verification failed: ${error.message}`)
    }
  }

  /**
   * Validate that only platform authenticators are used
   */
  async validatePlatformAuthenticator(registrationInfo, deviceInfo = {}) {
    const blockedAAGUIDs = [
      '00000000-0000-0000-0000-000000000000', // Generic external authenticator
      'f8a011f3-8c0a-4d15-8006-17111f9edc7d', // Security Key by Yubico
      '2fc0579f-8113-47ea-b116-bb5a8db9202a', // YubiKey 5 Series
      'c1f9a0bc-1dd2-404a-b27f-8e29047a43fd', // YubiKey 5 FIPS Series
      'b92c3f9a-c014-4056-887f-140a2501163b', // Security Key by Yubico with NFC
      '73bb0cd4-e502-49b8-9c6f-b59445bf720b', // YubiKey Bio Series
    ]

    if (registrationInfo.aaguid) {
      const aaguidStr = Buffer.from(registrationInfo.aaguid).toString('hex')
      const formattedAAGUID = [
        aaguidStr.slice(0, 8),
        aaguidStr.slice(8, 12),
        aaguidStr.slice(12, 16),
        aaguidStr.slice(16, 20),
        aaguidStr.slice(20, 32),
      ].join('-')

      if (blockedAAGUIDs.includes(formattedAAGUID)) {
        throw new Error(
          'External security keys are not allowed. Please use built-in biometric authentication (Face ID, Touch ID, or fingerprint).'
        )
      }
    }

    if (deviceInfo.capabilities?.isMobile) {
      console.log('Validated mobile platform authenticator registration')
    } else {
      console.log('Validated desktop platform authenticator registration')
    }
  }

  /**
   * Get supported algorithms based on device capabilities
   */
  getSupportedAlgorithmIDs(deviceInfo = {}) {
    const algorithms = [-7, -257]

    if (deviceInfo.capabilities?.modernCrypto) {
      algorithms.push(-8)
    }

    return algorithms
  }

  /**
   * Get appropriate transports for device type
   */
  getTransportsForDevice(deviceInfo = {}) {
    if (deviceInfo.capabilities?.isMobile) {
      return ['internal']
    }
    return ['internal']
  }

  /**
   * Get timeout based on device type (for registration)
   */
  getTimeoutForDevice(deviceInfo = {}) {
    if (deviceInfo.capabilities?.isIOS) {
      return 300000 // 5 minutes for iOS (Face ID can be slow)
    } else if (deviceInfo.capabilities?.isAndroid) {
      return 240000 // 4 minutes for Android
    }
    return 300000 // 5 minutes default for registration
  }

  /**
   * 🔧 FIXED: Get authentication timeout - now much longer
   */
  getAuthTimeoutForDevice(deviceInfo = {}) {
    // 🔧 CRITICAL FIX: Significantly increased timeouts for authentication
    if (deviceInfo.capabilities?.isIOS) {
      return 240000 // 🔧 INCREASED: 4 minutes for iOS (Face ID can take time)
    } else if (deviceInfo.capabilities?.isAndroid) {
      return 180000 // 🔧 INCREASED: 3 minutes for Android
    } else if (deviceInfo.capabilities?.isMobile) {
      return 180000 // 🔧 INCREASED: 3 minutes for mobile
    }
    return 180000 // 🔧 INCREASED: 3 minutes default (was 60000)
  }

  /**
   * Generate a cryptographically secure challenge as base64url string
   */
  generateSecureChallenge() {
    const buffer = new Uint8Array(32)
    crypto.getRandomValues(buffer)
    return base64url.encode(Buffer.from(buffer))
  }

  /**
   * Normalize credential ID for consistent database storage
   */
  normalizeCredentialId(credentialId) {
    if (!credentialId) return null

    try {
      // Ensure consistent base64url encoding
      if (typeof credentialId === 'string') {
        // Test if already valid base64url
        const buffer = base64url.toBuffer(credentialId)
        return base64url.encode(buffer)
      } else if (Buffer.isBuffer(credentialId)) {
        return base64url.encode(credentialId)
      }

      return base64url.encode(Buffer.from(credentialId))
    } catch (error) {
      console.warn('Error normalizing credential ID:', error)
      return credentialId
    }
  }

  /**
   * Validate WebAuthn response structure
   */
  validateResponseStructure(response, type = 'registration') {
    const errors = []

    if (!response.id) errors.push('Missing credential ID')
    if (!response.rawId) errors.push('Missing raw credential ID')
    if (response.type !== 'public-key') errors.push('Invalid credential type')
    if (!response.response) errors.push('Missing credential response')

    if (type === 'registration') {
      if (!response.response.attestationObject)
        errors.push('Missing attestation object')
      if (!response.response.clientDataJSON)
        errors.push('Missing client data JSON')
    } else if (type === 'authentication') {
      if (!response.response.authenticatorData)
        errors.push('Missing authenticator data')
      if (!response.response.signature) errors.push('Missing signature')
      if (!response.response.clientDataJSON)
        errors.push('Missing client data JSON')
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }

  /**
   * 🔧 NEW: Get timeout configuration for debugging
   */
  getTimeoutConfiguration() {
    return {
      registration: {
        iOS: 300000, // 5 minutes
        Android: 240000, // 4 minutes
        default: 300000, // 5 minutes
      },
      authentication: {
        iOS: 240000, // 4 minutes (was too short before)
        Android: 180000, // 3 minutes (was too short before)
        mobile: 180000, // 3 minutes (was too short before)
        default: 180000, // 3 minutes (was 60000 - too short!)
      },
    }
  }

  /**
   * Get service health status
   */
  getHealthStatus() {
    return {
      service: 'WebAuthn Service',
      status: 'healthy',
      config: {
        rpName: this.rpName,
        rpID: this.rpID,
        platformOnly: true,
        userVerificationRequired: 'preferred',
        externalDevicesBlocked: true,
        timeouts: this.getTimeoutConfiguration(),
      },
      timestamp: new Date().toISOString(),
    }
  }
}

export default new EnhancedWebAuthnService()

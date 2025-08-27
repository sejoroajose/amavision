import WebAuthnService from '../services/WebAuthnService.js'
import { User, WebAuthnCredential, TempAuthData } from '../models/index.js'
import asyncHandler from '../utils/asyncHandler.js'
import base64url from 'base64url'
import { v4 as uuidv4 } from 'uuid'
import { Op } from 'sequelize'

const WebAuthnController = {
  /**
   * Simple registration request - no device tracking
   */
  registerRequest: asyncHandler(async (req, res) => {
    const { employeeId } = req.body

    if (!employeeId) {
      return res.status(400).json({ error: 'Employee ID is required' })
    }

    const user = await User.findOne({ where: { employeeId } })
    if (!user) {
      return res.status(404).json({ error: 'Employee not found' })
    }

    // Get existing credentials for this user
    const existingCredentials = await WebAuthnCredential.findAll({
      where: { userId: user.id },
    })

    console.log('Generating registration options for user:', employeeId)

    // Generate WebAuthn registration options
    const options = await WebAuthnService.generateRegistrationOptions(
      {
        employeeId: user.employeeId,
        username: user.username || user.employeeId,
        fullName: user.fullName,
      },
      existingCredentials
    )

    // Store challenge temporarily
    const token = uuidv4()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

    await TempAuthData.create({
      token,
      challenge: options.challenge,
      userId: user.id,
      attendanceType: 'registration',
      locationType: 'webauthn_registration',
      expiresAt,
    })

    res.json({
      ...options,
      token,
    })
  }),

  /**
   * Simple registration response - no device tracking
   */
  registerResponse: asyncHandler(async (req, res) => {
    const { credential, token } = req.body

    if (!token) {
      return res.status(400).json({ error: 'Registration token is required' })
    }

    if (!credential) {
      return res.status(400).json({ error: 'Credential is required' })
    }

    if (!credential.id || !credential.response) {
      return res.status(400).json({ error: 'Invalid credential structure' })
    }

    const tempData = await TempAuthData.findOne({ where: { token } })
    if (!tempData || tempData.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Registration session expired' })
    }

    const { challenge: expectedChallenge, userId } = tempData

    try {
      console.log('🔍 Raw credential received:', {
        id: credential.id?.substring(0, 20) + '...',
        idType: typeof credential.id,
        rawId: credential.rawId?.substring?.(0, 20) + '...' || credential.rawId,
        rawIdType: typeof credential.rawId,
        type: credential.type,
        responseKeys: Object.keys(credential.response || {}),
      })

      const verificationCredential = {
        id: credential.id,
        rawId: credential.rawId,
        type: credential.type || 'public-key',
        response: {
          clientDataJSON: credential.response.clientDataJSON,
          attestationObject: credential.response.attestationObject,
        },
      }

      const validateBase64url = (value, fieldName) => {
        if (typeof value !== 'string') {
          throw new Error(`${fieldName} must be a string, got ${typeof value}`)
        }

        if (!/^[A-Za-z0-9_-]+$/.test(value)) {
          throw new Error(
            `${fieldName} contains invalid characters for base64url: ${value.substring(
              0,
              50
            )}...`
          )
        }

        console.log(
          `✅ ${fieldName} is valid base64url (length: ${value.length})`
        )
      }

      validateBase64url(verificationCredential.id, 'credential.id')
      validateBase64url(verificationCredential.rawId, 'credential.rawId')
      validateBase64url(
        verificationCredential.response.clientDataJSON,
        'clientDataJSON'
      )
      validateBase64url(
        verificationCredential.response.attestationObject,
        'attestationObject'
      )

      console.log(
        '🔐 All credential fields validated. Calling WebAuthn verification...'
      )

      const verification = await WebAuthnService.verifyRegistration(
        verificationCredential,
        expectedChallenge
      )

      if (!verification.verified) {
        console.error('❌ WebAuthn verification failed:', verification)
        return res.status(400).json({
          error: 'WebAuthn registration verification failed',
          details: verification.error || 'Unknown verification error',
        })
      }

      console.log('✅ WebAuthn verification successful!')

      const registrationInfo = verification.registrationInfo
      if (!registrationInfo) {
        return res.status(400).json({
          error: 'Invalid registration response: missing registration info',
        })
      }

      const credentialID = registrationInfo.credential.id
      const credentialPublicKey = registrationInfo.credential.publicKey

      if (!credentialID) {
        return res.status(400).json({
          error:
            'Invalid registration response: missing credential ID from verification',
        })
      }

      if (!credentialPublicKey) {
        return res.status(400).json({
          error:
            'Invalid registration response: missing public key from verification',
        })
      }

      console.log('🔍 Processing credential for storage:', {
        credentialIDType: typeof credentialID,
        credentialIDLength: credentialID?.length,
        isBuffer: Buffer.isBuffer(credentialID),
        rawCredentialId: credential.id,
        rawCredentialIdType: typeof credential.id,
      })

      let credentialBuffer
      if (typeof credential.id === 'string') {
        credentialBuffer = base64url.toBuffer(credential.id)
        console.log('✅ Decoded base64url to raw bytes:', {
          originalLength: credential.id.length,
          decodedLength: credentialBuffer.length,
          hexPreview: credentialBuffer.toString('hex').substring(0, 40) + '...',
        })
      } else {
        credentialBuffer = Buffer.isBuffer(credentialID)
          ? credentialID
          : Buffer.from(credentialID)
        console.log('⚠️ Used fallback buffer conversion')
      }

      const publicKeyBuffer = Buffer.isBuffer(credentialPublicKey)
        ? credentialPublicKey
        : Buffer.from(credentialPublicKey)

      console.log('💾 Saving to database...', {
        credentialIdLength: credentialBuffer.length,
        credentialIdHex:
          credentialBuffer.toString('hex').substring(0, 40) + '...',
        publicKeyLength: publicKeyBuffer.length,
        counter: registrationInfo.counter,
      })

      const existingCredential = await WebAuthnCredential.findOne({
        where: { credentialId: credentialBuffer },
      })

      if (existingCredential) {
        return res.status(409).json({
          error: 'This biometric credential is already registered',
        })
      }

      const webauthnCredential = await WebAuthnCredential.create({
        userId,
        credentialId: credentialBuffer, 
        publicKey: publicKeyBuffer,
        signCount: registrationInfo.counter || 0,
        aaguid: registrationInfo.aaguid || null,
        lastUsedAt: new Date(),
        platform: 'platform',
      })

      await tempData.destroy()

    
      console.log('🎉 WebAuthn credential registered successfully!', {
        userId,
        credentialDbId: webauthnCredential.id,
        signCount: webauthnCredential.signCount,
        storedCredentialIdHex:
          webauthnCredential.credentialId.toString('hex').substring(0, 40) +
          '...',
      })

      res.json({
        success: true,
        message: 'WebAuthn credential registered successfully',
        credentialId: webauthnCredential.id,
      })
    } catch (error) {
      console.error('💥 Registration error:', error)
      console.error('Error stack:', error.stack)

      let errorMessage = 'Registration verification failed'
      if (error.message.includes('base64url')) {
        errorMessage = 'Credential format error: ' + error.message
      } else if (error.message.includes('challenge')) {
        errorMessage = 'Challenge validation failed: ' + error.message
      } else if (
        error.message.includes('deviceId') ||
        error.message.includes('not-null constraint')
      ) {
        errorMessage = 'Database constraint error: ' + error.message
      }

      return res.status(400).json({
        error: errorMessage,
        details: error.message,
      })
    }
  }),

  /**
   * Get user's registered credentials
   */
  getUserCredentials: asyncHandler(async (req, res) => {
    const { employeeId } = req.params

    if (!employeeId) {
      return res.status(400).json({ error: 'Employee ID is required' })
    }

    try {
      const user = await User.findOne({ where: { employeeId } })
      if (!user) {
        return res.status(404).json({ error: 'Employee not found' })
      }

      const credentials = await WebAuthnCredential.findAll({
        where: { userId: user.id },
        attributes: ['id', 'createdAt', 'lastUsedAt', 'signCount'],
        order: [['createdAt', 'DESC']],
      })

      res.json({
        employeeId: user.employeeId,
        credentialCount: credentials.length,
        credentials: credentials.map((cred) => ({
          id: cred.id,
          createdAt: cred.createdAt,
          lastUsedAt: cred.lastUsedAt,
          signCount: cred.signCount,
        })),
      })
    } catch (error) {
      console.error('Error fetching user credentials:', error)
      res.status(500).json({
        error: 'Failed to fetch user credentials',
        details: error.message,
      })
    }
  }),

  /**
   * Remove a credential
   */
  removeCredential: asyncHandler(async (req, res) => {
    const { credentialId } = req.params
    const { employeeId } = req.body

    if (!credentialId || !employeeId) {
      return res.status(400).json({
        error: 'Credential ID and Employee ID are required',
      })
    }

    try {
      const user = await User.findOne({ where: { employeeId } })
      if (!user) {
        return res.status(404).json({ error: 'Employee not found' })
      }

      const credential = await WebAuthnCredential.findOne({
        where: { id: credentialId, userId: user.id },
      })

      if (!credential) {
        return res.status(404).json({
          error: 'Credential not found or not owned by user',
        })
      }

      await credential.destroy()

      res.json({
        success: true,
        message: 'Credential removed successfully',
      })
    } catch (error) {
      console.error('Error removing credential:', error)
      res.status(500).json({
        error: 'Failed to remove credential',
        details: error.message,
      })
    }
  }),
}

export default WebAuthnController

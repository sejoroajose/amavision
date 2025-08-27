import {
  User,
  Attendance,
  WebAuthnCredential,
  TempAuthData,
} from '../models/index.js'
import WebAuthnService from '../services/WebAuthnService.js'
import asyncHandler from '../utils/asyncHandler.js'
import TimeHelper from '../utils/timeHelper.js'
import { Op } from 'sequelize'
import base64url from 'base64url'
import { v4 as uuidv4 } from 'uuid'

const AttendanceController = {
  /**
   * PUBLIC: Check if employee has registered credentials (no auth required)
   */
  checkEmployeeCredentials: asyncHandler(async (req, res) => {
    const { employeeId } = req.params

    if (!employeeId) {
      return res.status(400).json({ error: 'Employee ID is required' })
    }

    try {
      const user = await User.findOne({ where: { employeeId } })
      if (!user) {
        return res.status(404).json({ error: 'Employee not found' })
      }

      // Check if user has any registered WebAuthn credentials
      const credentials = await WebAuthnCredential.findAll({
        where: { userId: user.id },
      })

      res.json({
        employeeId,
        credentialCount: credentials.length,
        hasCredentials: credentials.length > 0,
        lastRegistered:
          credentials.length > 0
            ? Math.max(
                ...credentials.map((c) => new Date(c.createdAt).getTime())
              )
            : null,
      })
    } catch (error) {
      console.error('Error checking employee credentials:', error)
      res.status(500).json({
        error: 'Failed to check credentials',
        details: error.message,
      })
    }
  }),

  /**
   * PROTECTED: Get detailed credential information (requires auth)
   */
  getUserCredentials: asyncHandler(async (req, res) => {
    const { employeeId } = req.params
    const currentUserId = req.user?.id

    try {
      let user
      if (employeeId) {
        user = await User.findOne({ where: { employeeId } })
        if (!user) {
          return res.status(404).json({ error: 'Employee not found' })
        }

        // Check if user can access this data (either their own or admin/manager)
        if (
          currentUserId !== user.id &&
          !['admin', 'manager'].includes(req.user.role)
        ) {
          return res.status(403).json({ error: 'Access denied' })
        }
      } else {
        user = await User.findByPk(currentUserId)
        if (!user) {
          return res.status(404).json({ error: 'User not found' })
        }
      }

      const credentials = await WebAuthnCredential.findAll({
        where: { userId: user.id },
        attributes: [
          'id',
          'credentialId',
          'createdAt',
          'lastUsedAt',
          'signCount',
        ],
        order: [['createdAt', 'DESC']],
      })

      res.json({
        employeeId: user.employeeId,
        credentialCount: credentials.length,
        hasCredentials: credentials.length > 0,
        credentials: credentials.map((cred) => ({
          id: cred.id,
          createdAt: cred.createdAt,
          lastUsedAt: cred.lastUsedAt,
          signCount: cred.signCount,
        })),
      })
    } catch (error) {
      console.error('Error getting user credentials:', error)
      res.status(500).json({
        error: 'Failed to get credentials',
        details: error.message,
      })
    }
  }),

  /**
   * Generate authentication options for sign-in/sign-out
   */
  signInRequest: asyncHandler(async (req, res) => {
    const { employee_id, type, locationType } = req.body

    if (!employee_id) {
      return res.status(400).json({ error: 'Employee ID is required' })
    }

    if (!type || !['sign-in', 'sign-out'].includes(type)) {
      return res.status(400).json({
        error: 'Valid attendance type is required (sign-in or sign-out)',
      })
    }

    const validLocationTypes = ['office', 'site', 'remote']
    if (!locationType || !validLocationTypes.includes(locationType)) {
      return res.status(400).json({
        error: 'Valid location type is required (office, site, or remote)',
      })
    }

    console.log('signInRequest - Input:', { employee_id, type, locationType })

    const user = await User.findOne({ where: { employeeId: employee_id } })
    if (!user) {
      return res.status(404).json({ error: 'Employee not found' })
    }

    if (user.leaveStatus) {
      return res.status(400).json({
        error:
          'Employee is currently on leave and not required to sign attendance',
      })
    }

    const credentials = await WebAuthnCredential.findAll({
      where: { userId: user.id },
    })

    if (credentials.length === 0) {
      return res.status(400).json({
        error:
          'No registered credentials found. Please register a WebAuthn credential first.',
      })
    }

    // Get today's attendance records for validation
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const latestAttendance = await Attendance.findOne({
      where: {
        userId: user.id,
        timestamp: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
      order: [['timestamp', 'DESC']],
    })

    if (latestAttendance) {
      if (type === 'sign-in' && latestAttendance.type === 'sign-in') {
        return res.status(400).json({
          error: `You must sign out of your previous ${latestAttendance.locationType} session before signing in again`,
        })
      }

      if (type === 'sign-out' && latestAttendance.type === 'sign-out') {
        return res.status(400).json({
          error: 'You must sign in before signing out again',
        })
      }

      if (
        type === 'sign-out' &&
        latestAttendance.type === 'sign-in' &&
        latestAttendance.locationType !== locationType
      ) {
        return res.status(400).json({
          error: `You must sign out with the same location type as your sign-in (${latestAttendance.locationType})`,
        })
      }
    } else if (type === 'sign-out') {
      return res.status(400).json({
        error: 'You must sign in before signing out',
      })
    }

    const formattedCredentials = credentials.map((cred) => {
      console.log('🔍 Processing credential:', {
        id: cred.id,
        credentialIdType: typeof cred.credentialId,
        credentialIdLength: cred.credentialId?.length,
        isBuffer: Buffer.isBuffer(cred.credentialId),
      })

      let credentialIdBuffer

      // Ensure credentialId is a Buffer
      if (Buffer.isBuffer(cred.credentialId)) {
        credentialIdBuffer = cred.credentialId
      } else if (typeof cred.credentialId === 'string') {
        try {
          // Try to decode as base64url first
          credentialIdBuffer = base64url.toBuffer(cred.credentialId)
        } catch {
          // If that fails, treat as regular string
          credentialIdBuffer = Buffer.from(cred.credentialId)
        }
      } else {
        credentialIdBuffer = Buffer.from(cred.credentialId)
      }

      console.log('✅ Formatted credential:', {
        originalLength: cred.credentialId?.length,
        bufferLength: credentialIdBuffer.length,
        base64urlEncoded: base64url.encode(credentialIdBuffer),
      })

      return {
        id: cred.id,
        credentialId: credentialIdBuffer, 
        publicKey: cred.publicKey,
        signCount: cred.signCount,
        transports: cred.transports || ['internal'],
      }
    })

    const options = await WebAuthnService.generateAuthenticationOptions(
      formattedCredentials,
      {
        deviceType: 'unknown',
        capabilities: {
          isMobile: req.headers['user-agent']?.includes('Mobile'),
          isIOS:
            req.headers['user-agent']?.includes('iPhone') ||
            req.headers['user-agent']?.includes('iPad'),
          isAndroid: req.headers['user-agent']?.includes('Android'),
        },
      }
    )

    console.log('🔑 Generated auth options:', {
      challengeLength: options.challenge?.length,
      allowCredentialsCount: options.allowCredentials?.length,
      timeout: options.timeout,
      credentialIds: options.allowCredentials?.map(
        (c) => c.id.substring(0, 20) + '...'
      ),
    })

    const token = uuidv4()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000) 

    await TempAuthData.create({
      token,
      challenge: options.challenge,
      userId: user.id,
      attendanceType: type,
      locationType: locationType,
      expiresAt,
    })

    res.json({ ...options, token })
  }),

  /**
   * Verify authentication and record attendancee
   */
  signInResponse: asyncHandler(async (req, res) => {
    console.log(
      'signInResponse received body:',
      JSON.stringify(req.body, null, 2)
    )

    const {
      id,
      rawId,
      type,
      response,
      locationType,
      siteId = null,
      latitude,
      longitude,
      address = null,
      notes = '',
      token,
    } = req.body

    if (!token) {
      return res.status(400).json({ error: 'Authentication token is missing' })
    }

    const credential = { id, rawId, type, response }

    if (!credential.id || !credential.response) {
      console.error('Missing required credential properties')
      return res.status(400).json({ error: 'Invalid credential structure' })
    }

    // Get temporary authentication data
    const tempData = await TempAuthData.findOne({ where: { token } })
    if (!tempData || tempData.expiresAt < new Date()) {
      return res.status(400).json({ error: 'Authentication session expired' })
    }

    const {
      challenge: expectedChallenge,
      userId,
      attendanceType,
      locationType: storedLocationType,
    } = tempData

    // Find the credential for verification
    const credentialId = WebAuthnService.normalizeCredentialId(credential.id)

    let storedCredential = await WebAuthnCredential.findOne({
      where: {
        credentialId: Buffer.from(base64url.toBuffer(credential.id)),
      },
    })

    if (!storedCredential) {
      console.log('Credential not found, trying alternative methods')

      const allCredentials = await WebAuthnCredential.findAll({
        where: { userId },
      })

      const rawBytes = base64url.toBuffer(credential.id)

      storedCredential = allCredentials.find((cred) => {
        const storedBytes = Buffer.isBuffer(cred.credentialId)
          ? cred.credentialId
          : Buffer.from(cred.credentialId)

        return Buffer.compare(rawBytes, storedBytes) === 0
      })

      if (storedCredential) {
        console.log('Found credential through byte comparison')
      }
    }

    if (!storedCredential) {
      return res.status(400).json({
        error:
          'No matching credential found. Credential may need to be re-registered.',
      })
    }

    // Validate location type for sign-out
    if (attendanceType === 'sign-out') {
      if (storedLocationType === undefined || storedLocationType === null) {
        console.error('Stored locationType is missing for sign-out:', tempData)
        return res.status(500).json({
          error: 'Internal server error: stored location type is missing',
        })
      }
      if (locationType !== storedLocationType) {
        return res.status(400).json({
          error: `Location type mismatch. Expected: ${storedLocationType}, Received: ${locationType}`,
        })
      }
    }

    try {
      // Verify WebAuthn authentication
      const verification = await WebAuthnService.verifyAuthentication(
        credential,
        storedCredential,
        expectedChallenge
      )

      if (!verification.verified) {
        return res.status(400).json({
          error: 'WebAuthn authentication verification failed',
        })
      }

      const user = await User.findByPk(userId)
      if (!user) {
        return res.status(404).json({ error: 'User not found' })
      }

      // Validate location requirements
      if (!['office', 'site', 'remote'].includes(locationType)) {
        return res.status(400).json({ error: 'Invalid location type' })
      }

      if (
        ['office', 'site'].includes(locationType) &&
        (!latitude || !longitude)
      ) {
        return res.status(400).json({
          error:
            'Latitude and longitude are required for office and site locations',
        })
      }

      // Update the credential's sign count
      storedCredential.signCount = verification.authenticationInfo.newCounter
      storedCredential.lastUsedAt = new Date()
      await storedCredential.save()

      // Double-check attendance sequence validation
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)

      const latestAttendance = await Attendance.findOne({
        where: {
          userId,
          timestamp: {
            [Op.gte]: today,
            [Op.lt]: tomorrow,
          },
        },
        order: [['timestamp', 'DESC']],
      })

      // Final sequence validation
      if (latestAttendance) {
        if (
          attendanceType === 'sign-in' &&
          latestAttendance.type === 'sign-in'
        ) {
          return res.status(400).json({
            error: `You must sign out of your previous ${latestAttendance.locationType} session before signing in again`,
          })
        }

        if (
          attendanceType === 'sign-out' &&
          latestAttendance.type === 'sign-out'
        ) {
          return res.status(400).json({
            error: 'You must sign in before signing out again',
          })
        }

        if (
          attendanceType === 'sign-out' &&
          latestAttendance.type === 'sign-in' &&
          latestAttendance.locationType !== locationType
        ) {
          return res.status(400).json({
            error: `You must sign out with the same location type as your sign-in (${latestAttendance.locationType})`,
          })
        }
      } else if (attendanceType === 'sign-out') {
        return res.status(400).json({
          error: 'You must sign in before signing out',
        })
      }

      // Create the attendance record (without deviceId)
      const attendance = await Attendance.create({
        userId,
        type: attendanceType,
        timestamp: TimeHelper.getNigerianTime(),
        locationType,
        siteId,
        latitude,
        longitude,
        address,
        notes,
      })

      // Clean up temporary authentication data
      await tempData.destroy()

      res.status(201).json({
        success: true,
        message: `${
          attendanceType === 'sign-in' ? 'Sign in' : 'Sign out'
        } recorded successfully with biometric verification`,
        timestamp: attendance.timestamp,
        attendance,
      })
    } catch (error) {
      console.error('Authentication verification error:', error)
      return res.status(400).json({
        error: 'WebAuthn authentication verification failed',
        details: error.message,
      })
    }
  }),

  /**
   * Get current attendance status
   */
  getUserAttendanceStatus: asyncHandler(async (req, res) => {
    const { employeeId, date } = req.query
    const userId = req.user?.id || null

    try {
      let user
      if (employeeId) {
        user = await User.findOne({ where: { employeeId } })
        if (!user) {
          return res.status(404).json({ error: 'Employee not found' })
        }
      } else if (userId) {
        user = await User.findByPk(userId)
        if (!user) {
          return res.status(404).json({ error: 'User not found' })
        }
      } else {
        return res.status(400).json({
          error: 'Employee ID or user authentication required',
        })
      }

      const targetDate = date ? new Date(date) : new Date()
      targetDate.setHours(0, 0, 0, 0)

      const nextDay = new Date(targetDate)
      nextDay.setDate(nextDay.getDate() + 1)

      const todayRecords = await Attendance.findAll({
        where: {
          userId: user.id,
          timestamp: {
            [Op.gte]: targetDate,
            [Op.lt]: nextDay,
          },
        },
        order: [['timestamp', 'DESC']],
      })

      const signInRecord = todayRecords.find(
        (record) => record.type === 'sign-in'
      )
      const signOutRecord = todayRecords.find(
        (record) => record.type === 'sign-out'
      )

      let status = 'not-checked-in'
      let checkInTime = null
      let checkOutTime = null
      let locationType = null
      let isCheckedIn = false

      if (signInRecord) {
        checkInTime = signInRecord.timestamp
        locationType = signInRecord.locationType

        if (signOutRecord && signOutRecord.timestamp > signInRecord.timestamp) {
          status = 'checked-out'
          checkOutTime = signOutRecord.timestamp
          isCheckedIn = false
        } else {
          status = 'checked-in'
          isCheckedIn = true
        }
      }

      res.json({
        status,
        isCheckedIn,
        checkInTime,
        checkOutTime,
        locationType,
        employeeId: user.employeeId,
        today: targetDate.toISOString().split('T')[0],
        records: todayRecords.map((record) => ({
          id: record.id,
          type: record.type,
          timestamp: record.timestamp,
          locationType: record.locationType,
          latitude: record.latitude,
          longitude: record.longitude,
          address: record.address,
        })),
      })
    } catch (error) {
      console.error('Error fetching attendance status:', error)
      res.status(500).json({
        error: 'Failed to fetch attendance status',
        details: error.message,
      })
    }
  }),

  /**
   * Get current user's latest attendance status
   */
  getUserCurrentStatus: asyncHandler(async (req, res) => {
    const userId = req.user.id
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const todayRecords = await Attendance.findAll({
      where: {
        userId: userId,
        timestamp: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
      order: [['timestamp', 'DESC']],
    })

    const checkIn = todayRecords.find((record) => record.type === 'sign-in')
    const checkOut = todayRecords.find((record) => record.type === 'sign-out')

    let status = 'not-checked-in'
    let checkInTime = null
    let checkOutTime = null

    if (checkIn) {
      status = checkOut ? 'checked-out' : 'checked-in'
      checkInTime = checkIn.timestamp

      if (checkOut) {
        checkOutTime = checkOut.timestamp
      }
    }

    res.json({
      status,
      checkInTime,
      checkOutTime,
      today: new Date(),
    })
  }),
}

export default AttendanceController

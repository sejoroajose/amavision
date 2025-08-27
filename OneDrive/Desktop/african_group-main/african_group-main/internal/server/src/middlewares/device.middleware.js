import { Device } from '../models/index.js'
import { v4 as uuidv4 } from 'uuid'
import UAParser from 'ua-parser-js'

const DeviceMiddleware = {
  /**
   * Identify and validate the device making the request
   */
  async identifyDevice(req, res, next) {
    try {
      // Extract device information from headers
      const userAgent = req.headers['user-agent']
      const parser = new UAParser(userAgent)
      const browserInfo = `${parser.getBrowser().name || 'Unknown'} ${
        parser.getBrowser().version || ''
      }`
      const osInfo = `${parser.getOS().name || 'Unknown'} ${
        parser.getOS().version || ''
      }`
      const deviceInfo = parser.getDevice()
      const deviceType = deviceInfo.type || 'desktop'

      // Generate or retrieve device identifier from cookies
      let deviceIdentifier = req.cookies.deviceId

      if (!deviceIdentifier) {
        deviceIdentifier = uuidv4()
        // Set a persistent cookie for device identification
        res.cookie('deviceId', deviceIdentifier, {
          maxAge: 365 * 24 * 60 * 60 * 1000, 
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
        })
      }

      // Add device info to request object
      req.deviceInfo = {
        deviceIdentifier,
        deviceType,
        browserInfo,
        osInfo,
        uaString: userAgent,
      }

      next()
    } catch (error) {
      console.error('Error identifying device:', error)
      next(error)
    }
  },

  /**
   * Validate device for WebAuthn registration
   * Check if the platform supports WebAuthn
   */
  async validatePlatform(req, res, next) {
    try {
      const { deviceType, browserInfo, osInfo } = req.deviceInfo

      // Check if device is likely to support WebAuthn
      const isMobile = deviceType === 'mobile' || deviceType === 'tablet'
      const browserLower = browserInfo.toLowerCase()
      const osLower = osInfo.toLowerCase()

      // Basic check for platforms and browsers that generally support WebAuthn
      const supportsWebAuthn =
        (browserLower.includes('chrome') &&
          parseFloat(browserLower.split('chrome')[1]) >= 67) ||
        (browserLower.includes('firefox') &&
          parseFloat(browserLower.split('firefox')[1]) >= 60) ||
        (browserLower.includes('safari') &&
          parseFloat(browserLower.split('safari')[1]) >= 13) ||
        (browserLower.includes('edge') &&
          parseFloat(browserLower.split('edge')[1]) >= 79) ||
        (osLower.includes('ios') &&
          parseFloat(osLower.split('ios')[1]) >= 13) ||
        (osLower.includes('android') &&
          parseFloat(osLower.split('android')[1]) >= 7)

      if (!supportsWebAuthn) {
        return res.status(400).json({
          error:
            'Your device or browser does not appear to support WebAuthn. Please use a modern browser or device.',
        })
      }

      next()
    } catch (error) {
      console.error('Error validating platform:', error)
      next(error)
    }
  },

  /**
   * Validate that the device is authorized for this user
   * This checks if the current device is registered to the user for attendance
   */
  async validateAuthorizedDevice(req, res, next) {
    try {
      const { userId } = req.body

      if (!userId) {
        return res.status(400).json({ error: 'User ID is required' })
      }

      // Look up the device by identifier
      let device = await Device.findOne({
        where: {
          deviceIdentifier: req.deviceInfo.deviceIdentifier,
          userId,
        },
      })

      // If device exists but is not authorized
      if (device && !device.isAuthorized) {
        return res.status(403).json({
          error:
            'This device is not authorized for attendance. Please contact your administrator.',
        })
      }

      if (!device) {
        device = await Device.create({
          deviceIdentifier: req.deviceInfo.deviceIdentifier,
          userId,
          deviceType: req.deviceInfo.deviceType,
          browserInfo: req.deviceInfo.browserInfo,
          osInfo: req.deviceInfo.osInfo,
          isAuthorized: false, 
          lastUsed: new Date(),
        })

        return res.status(403).json({
          error:
            'This device has not been authorized yet. Please contact your administrator for approval.',
          deviceId: device.id,
        })
      }

      device.lastUsed = new Date()
      await device.save()

      req.device = device

      next()
    } catch (error) {
      console.error('Error validating authorized device:', error)
      next(error)
    }
  },
}

export default DeviceMiddleware

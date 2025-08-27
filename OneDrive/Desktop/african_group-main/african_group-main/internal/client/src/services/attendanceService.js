import api from './api'
import SimplifiedWebAuthnService from './webauthnService'
import SimplifiedLocationService from './locationService'

class AttendanceService {
  constructor() {
    this.webauthn = SimplifiedWebAuthnService
    this.location = SimplifiedLocationService
  }

  /**
   * Helper method to safely extract data from API responses
   */
  extractResponseData(response) {
    console.log('🔍 Extracting response data:', response)

    try {
      if (Array.isArray(response)) {
        console.log('✅ Direct array response:', response.length, 'items')
        return response
      }

      if (response?.data) {
        if (Array.isArray(response.data)) {
          console.log(
            '✅ Array from response.data:',
            response.data.length,
            'items'
          )
          return response.data
        }
        if (response.data?.users && Array.isArray(response.data.users)) {
          console.log(
            '✅ Nested users from response.data.users:',
            response.data.users.length,
            'items'
          )
          return response.data
        }
      }

      if (response?.users && Array.isArray(response.users)) {
        console.log(
          '✅ Group stats response with users:',
          response.users.length,
          'items'
        )
        return response
      }

      if (response?.success && response?.data) {
        if (Array.isArray(response.data)) {
          console.log(
            '✅ Array from success response.data:',
            response.data.length,
            'items'
          )
          return response.data
        }
      }

      if (
        response &&
        typeof response === 'object' &&
        !Array.isArray(response)
      ) {
        console.log('✅ Single object response, returning as-is')
        return response
      }

      console.log(
        '⚠️ Could not extract data from response, returning empty array'
      )
      return []
    } catch (error) {
      console.error('❌ Error extracting response data:', error)
      return []
    }
  }

  /**
   * Format date for API calls
   */
  formatDate(date) {
    if (!date) return ''
    const d = date instanceof Date ? date : new Date(date)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(d.getDate()).padStart(2, '0')}`
  }

  /**
   * Register WebAuthn credential for an employee
   */
  async registerEmployee(employeeId) {
    try {
      const result = await this.webauthn.registerCredential(employeeId)
      return {
        success: true,
        message: 'Biometric registration completed successfully',
        ...result,
      }
    } catch (error) {
      throw new Error(`Registration failed: ${error.message}`)
    }
  }

  /**
   * Check if employee can use biometric attendance
   */
  async checkEmployeeReadiness(employeeId) {
    try {
      const availability = await this.webauthn.checkWebAuthnAvailability(
        employeeId
      )
      const locationStatus = await this.location.getLocationStatus()

      return {
        webauthn: availability,
        location: locationStatus,
        ready: availability.available && availability.hasCredentials,
        needsRegistration:
          availability.available && !availability.hasCredentials,
        issues: this.identifyIssues(availability, locationStatus),
      }
    } catch (error) {
      return {
        ready: false,
        error: error.message,
        issues: ['Failed to check system readiness'],
      }
    }
  }
  async recordAttendance(employeeId, type, locationType, options = {}) {
    try {
      console.log('Recording attendance:', { employeeId, type, locationType })

      // Validate inputs
      if (!['sign-in', 'sign-out'].includes(type)) {
        throw new Error(
          'Invalid attendance type. Must be "sign-in" or "sign-out".'
        )
      }

      if (!['office', 'site', 'remote'].includes(locationType)) {
        throw new Error(
          'Invalid location type. Must be "office", "site", or "remote".'
        )
      }

      // Enhanced options for office attendance
      const enhancedOptions = {
        ...options,
        maxRetries: options.maxRetries || 2,
        // Don't require a default office location
        allowLocationFallback: locationType !== 'site',
      }

      let locationData
      try {
        locationData = await this.getLocationWithFallbacks(
          locationType,
          enhancedOptions
        )
      } catch (locationError) {
        // Provide user-friendly error messages
        if (locationType === 'office') {
          throw new Error(
            'Cannot determine your location for office attendance. Please:\n' +
              '1. Enable location services in your browser\n' +
              '2. Clear your browser cache and cookies\n' +
              '3. Refresh the page and try again\n' +
              "4. Make sure you're connected to the internet"
          )
        }
        throw locationError
      }

      const result = await this.recordAttendanceWithRetry(
        employeeId,
        type,
        locationType,
        locationData,
        enhancedOptions.maxRetries
      )

      return {
        success: true,
        message: `${
          type === 'sign-in' ? 'Signed in' : 'Signed out'
        } successfully`,
        timestamp: result.timestamp,
        locationType,
        address: locationData.address,
        locationMethod: locationData.strategy || 'GPS',
        ...result,
      }
    } catch (error) {
      console.error('Attendance recording failed:', error)
      throw error
    }
  }

  /**
   * Get location with comprehensive fallback strategy
   */
  async getLocationWithFallbacks(locationType, options = {}) {
    const fallbackStrategies = [
      () =>
        this.location.getCurrentLocation({
          requireHighAccuracy: true,
          timeout: 15000,
          allowIPFallback: false,
        }),

      () =>
        this.location.getCurrentLocation({
          requireHighAccuracy: false,
          timeout: 10000,
          allowIPFallback: false,
        }),

      () => this.getIPBasedLocation(),

      () => this.getCachedLocationWithValidation(locationType),

      () => this.getOfficeLocationFallback(locationType, options),
    ]

    let lastError = null

    const strategiesToTry =
      locationType === 'site'
        ? fallbackStrategies.slice(0, 4)
        : fallbackStrategies

    for (let i = 0; i < strategiesToTry.length; i++) {
      try {
        console.log(`Trying location strategy ${i + 1}...`)
        const locationData = await strategiesToTry[i]()

        if (this.isValidLocationData(locationData, locationType)) {
          console.log(`✅ Location strategy ${i + 1} succeeded`)
          return this.formatLocationData(locationData, i + 1)
        }
      } catch (error) {
        console.warn(`❌ Location strategy ${i + 1} failed:`, error.message)
        lastError = error

        if (locationType === 'office' && i === 0) {
          console.log(
            '🧹 Clearing location cache for office attendance retry...'
          )
          this.clearLocationCache()
        }

        if (locationType === 'remote' && i >= 2) {
          console.log('🔄 Using fallback location for remote work')
          return this.getRemoteWorkFallback()
        }
      }
    }

    if (locationType === 'remote') {
      return this.getRemoteWorkFallback()
    }

    if (locationType === 'office') {
      throw new Error(
        'Unable to determine your current location for office attendance. Please ensure location services are enabled and try again. If the issue persists, try clearing your browser cache and refreshing the page.'
      )
    }

    if (locationType === 'site') {
      throw new Error(
        'Unable to determine current location for site attendance. Please ensure location services are enabled and you have a strong GPS signal.'
      )
    }

    throw lastError || new Error('All location strategies failed')
  }

  clearLocationCache() {
    try {
      localStorage.removeItem('lastKnownLocation')
      this.location.lastKnownPosition = null
      console.log('🧹 Location cache cleared')
    } catch (error) {
      console.warn('Failed to clear location cache:', error)
    }
  }

  getCachedLocationWithValidation(locationType) {
    const cached = this.location.getCachedLocation()
    if (!cached) {
      throw new Error('No cached location available')
    }

    const cacheAge = Date.now() - cached.timestamp

    const maxAge = locationType === 'office' ? 1800000 : 3600000

    if (cacheAge > maxAge) {
      console.log('🧹 Cached location too old, clearing...')
      this.clearLocationCache()
      throw new Error('Cached location too old')
    }

    if (locationType === 'office' && cached.accuracy > 200) {
      throw new Error('Cached location accuracy too low for office attendance')
    }

    return {
      ...cached,
      fromCache: true,
      cacheAge,
      note: `Using cached location (${Math.round(
        cacheAge / 60000
      )} minutes old)`,
    }
  }

  async resetLocationPermissions() {
    try {
      if ('permissions' in navigator) {
        const permission = await navigator.permissions.query({
          name: 'geolocation',
        })
        console.log('Current location permission:', permission.state)
      }
    } catch (error) {
      console.warn('Could not check/reset permissions:', error)
    }
  }

  async getOfficeLocationFallback(locationType, options) {
    if (locationType !== 'office') {
      throw new Error('Office fallback only for office attendance')
    }

    try {
      await this.resetLocationPermissions()

      const locationData = await this.location.getCurrentLocation({
        requireHighAccuracy: false,
        timeout: 20000,
        allowIPFallback: true,
      })

      return {
        ...locationData,
        note: 'Location obtained for office attendance (reduced accuracy)',
        isOfficeAttendance: true,
      }
    } catch (error) {
      throw new Error(
        `Could not obtain location for office attendance: ${error.message}. Please enable location services and try again.`
      )
    }
  }

  /**
   * Get IP-based location using BigDataCloud
   */
  async getIPBasedLocation() {
    try {
      const response = await fetch(
        'https://api.bigdatacloud.net/data/ip-geolocation',
        {
          timeout: 8000,
          headers: {
            Accept: 'application/json',
          },
        }
      )

      if (!response.ok) {
        throw new Error(`IP geolocation failed: ${response.status}`)
      }

      const data = await response.json()

      if (!data.location?.latitude || !data.location?.longitude) {
        throw new Error('Invalid IP geolocation response')
      }

      // Get address for the IP location
      let address = 'Unknown location'
      try {
        address = await this.location.reverseGeocode(
          data.location.latitude,
          data.location.longitude
        )
      } catch (geocodeError) {
        console.warn('IP reverse geocoding failed:', geocodeError)
        address = this.formatIPAddress(data)
      }

      return {
        latitude: data.location.latitude,
        longitude: data.location.longitude,
        accuracy: data.location.accuracyRadius || 10000,
        address,
        timestamp: Date.now(),
        fromIP: true,
        city: data.city,
        region: data.principalSubdivision,
        country: data.country?.name,
        note: 'Location estimated from IP address',
      }
    } catch (error) {
      throw new Error(`IP geolocation failed: ${error.message}`)
    }
  }

  /**
   * Format IP address data
   */
  formatIPAddress(data) {
    const parts = []
    if (data.city) parts.push(data.city)
    if (data.principalSubdivision) parts.push(data.principalSubdivision)
    if (data.country?.name) parts.push(data.country.name)
    return parts.join(', ') || 'Unknown location'
  }

  /**
   * Get cached location
   */
  getCachedLocation() {
    const cached = this.location.getCachedLocation()
    if (!cached) {
      throw new Error('No cached location available')
    }

    const cacheAge = Date.now() - cached.timestamp
    if (cacheAge > 3600000) {
      throw new Error('Cached location too old')
    }

    return {
      ...cached,
      fromCache: true,
      cacheAge,
      note: 'Using cached location',
    }
  }

  /**
   * Get default/fallback location for different types
   */
  getDefaultLocation(locationType, options) {
    switch (locationType) {
      case 'remote':
        return this.getRemoteWorkFallback()

      case 'office':
        if (options.officeLocation) {
          return {
            ...options.officeLocation,
            fromDefault: true,
            note: 'Using default office location',
          }
        }
        throw new Error('No office location configured')

      case 'site':
        throw new Error(
          'Site attendance requires current location - cannot use default location'
        )

      default:
        throw new Error('Unknown location type')
    }
  }

  /**
   * Fallback for remote work
   */
  getRemoteWorkFallback() {
    return {
      latitude: null,
      longitude: null,
      address: 'Remote work - location not required',
      accuracy: null,
      timestamp: Date.now(),
      fromFallback: true,
      note: 'Working remotely - location not available',
    }
  }

  /**
   * Validate location data quality
   */
  isValidLocationData(locationData, locationType) {
    if (!locationData) return false

    if (locationType === 'remote') return true

    if (!locationData.latitude || !locationData.longitude) return false

    if (locationType === 'office') {
      if (locationData.fromIP && locationData.accuracy <= 5000) return true
      if (!locationData.fromIP) return true
    }

    if (locationType === 'site') {
      return true
    }

    return true
  }

  /**
   * Format location data with strategy info
   */
  formatLocationData(locationData, strategyNumber) {
    const strategyNames = [
      'High-accuracy GPS',
      'Standard GPS',
      'IP-based location',
      'Cached location',
      'Default location',
    ]

    return {
      ...locationData,
      strategy: strategyNames[strategyNumber - 1] || 'Unknown',
      strategyNumber,
    }
  }

  /**
   * Record attendance with retry logic for WebAuthn
   */
  async recordAttendanceWithRetry(
    employeeId,
    type,
    locationType,
    locationData,
    maxRetries = 2
  ) {
    let lastError = null

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`📱 WebAuthn attempt ${attempt}/${maxRetries}`)

        const timeout = attempt === 1 ? 120000 : 180000

        const result = await this.webauthn.recordAttendance(
          employeeId,
          type,
          locationType,
          {
            ...locationData,
            attempt,
            timeout,
          }
        )

        console.log(`✅ WebAuthn succeeded on attempt ${attempt}`)
        return result
      } catch (error) {
        console.warn(`❌ WebAuthn attempt ${attempt} failed:`, error.message)
        lastError = error

        if (error.name === 'NotAllowedError') {
          if (attempt < maxRetries) {
            console.log(
              `🔄 Retrying WebAuthn authentication (attempt ${
                attempt + 1
              }/${maxRetries})`
            )
            await new Promise((resolve) => setTimeout(resolve, 2000))
            continue
          }
        }

        if (error.status && error.status >= 400) {
          console.log('API error detected, not retrying:', error.message)
          throw error
        }

        if (error.name !== 'NotAllowedError' && error.name !== 'TimeoutError') {
          break
        }
      }
    }

    if (lastError.status && lastError.status >= 400) {
      throw lastError
    }

    if (lastError.name === 'NotAllowedError') {
      throw new Error(
        'Biometric authentication was cancelled or timed out. Please try again and complete the authentication promptly.'
      )
    }

    throw lastError
  }

  /**
   * Get attendance location data with better error handling
   */
  async getAttendanceLocationData(locationType, requireHighAccuracy = true) {
    try {
      return await this.getLocationWithFallbacks(locationType, {
        requireHighAccuracy,
        officeLocation: this.getConfiguredOfficeLocation(),
        siteLocation: this.getConfiguredSiteLocation(),
      })
    } catch (error) {
      // For remote work, always provide a fallback
      if (locationType === 'remote') {
        return this.getRemoteWorkFallback()
      }
      throw error
    }
  }

  /**
   * Get configured office location (if available)
   */
  getConfiguredOfficeLocation() {
    return null // Replace with actual office coordinates if known
  }

  /**
   * Get configured site location (if available)
   */
  getConfiguredSiteLocation() {
    return null
  }

  /**
   * Quick sign-in with automatic location detection
   */
  async quickSignIn(employeeId, locationType = 'office', options = {}) {
    return this.recordAttendance(employeeId, 'sign-in', locationType, options)
  }

  /**
   * Quick sign-out with automatic location detection
   */
  async quickSignOut(employeeId, locationType = 'office', options = {}) {
    return this.recordAttendance(employeeId, 'sign-out', locationType, options)
  }

  /**
   * Get current attendance status
   */
  async getAttendanceStatus(employeeId, date = null) {
    try {
      const status = await this.webauthn.getAttendanceStatus(employeeId, date)
      return status
    } catch (error) {
      throw new Error(`Failed to get attendance status: ${error.message}`)
    }
  }

  /**
   * Get employee's registered credentials info
   */
  async getEmployeeCredentials(employeeId) {
    try {
      const credentials = await this.webauthn.getUserCredentials(employeeId)
      return credentials
    } catch (error) {
      throw new Error(`Failed to get credentials: ${error.message}`)
    }
  }

  /**
   * Remove a biometric credential
   */
  async removeCredential(credentialId, employeeId) {
    try {
      const result = await this.webauthn.removeCredential(
        credentialId,
        employeeId
      )
      return result
    } catch (error) {
      throw new Error(`Failed to remove credential: ${error.message}`)
    }
  }

  // ========== EXISTING ATTENDANCE SERVICE METHODS ==========

  /**
   * Get daily attendance (protected route)
   */
  async getDailyAttendance(date) {
    try {
      const response = await api.get('/attendance/daily', { params: { date } })
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getDailyAttendance error:', error)
      throw new Error(`Failed to get daily attendance: ${error.message}`)
    }
  }

  /**
   * Get daily attendance (general, unprotected route)
   */
  async getDailyGeneral(date) {
    try {
      const response = await api.get('/attendance/daily-all', {
        params: { date },
      })
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getDailyGeneral error:', error)
      throw new Error(
        `Failed to get daily general attendance: ${error.message}`
      )
    }
  }

  /**
   * Get attendance by date range - FIXED VERSION
   */
  async getAttendanceByDateRange(startDate, endDate, userId = null) {
    try {
      console.log('🔄 Fetching attendance by date range:', {
        startDate,
        endDate,
        userId,
      })

      let url = `/attendance/range?startDate=${encodeURIComponent(
        startDate
      )}&endDate=${encodeURIComponent(endDate)}`
      if (userId) {
        url += `&userId=${encodeURIComponent(userId)}`
      }

      console.log('🔗 Range URL:', url)
      const response = await api.get(url)
      console.log('📥 Raw API response:', response)

      const data = this.extractResponseData(response)
      console.log('✅ Extracted data:', data)

      return data
    } catch (error) {
      console.error('❌ getAttendanceByDateRange error:', error)
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Unknown error occurred'
      const statusCode = error.response?.status || 'Unknown status'
      throw new Error(
        `Failed to get attendance range (${statusCode}): ${errorMessage}`
      )
    }
  }

  /**
   * Get attendance statistics
   */
  async getAttendanceStats(startDate, endDate, userId = null) {
    try {
      console.log('🔄 getAttendanceStats called with:', {
        startDate,
        endDate,
        userId,
      })

      const formattedStartDate = this.formatDate(startDate)
      const formattedEndDate = this.formatDate(endDate)

      console.log('📋 Formatted dates:', {
        formattedStartDate,
        formattedEndDate,
      })

      let url = `/attendance/stats?startDate=${encodeURIComponent(
        formattedStartDate
      )}&endDate=${encodeURIComponent(formattedEndDate)}`
      if (userId) {
        url += `&userId=${encodeURIComponent(userId)}`
      }

      console.log('🔗 Final URL:', url)

      const response = await api.get(url)

      console.log('📥 getAttendanceStats response:', response)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getAttendanceStats error:', error)
      throw new Error(`Failed to get attendance stats: ${error.message}`)
    }
  }

  /**
   * Get current user's attendance status
   */
  async getUserCurrentStatus() {
    try {
      const response = await api.get('/attendance/current-status')
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getUserCurrentStatus error:', error)
      throw new Error(`Failed to get current status: ${error.message}`)
    }
  }

  /**
   * Get all attendance records (admin)
   */
  async getAllAttendance(startDate, endDate, userId = null) {
    try {
      const params = { startDate, endDate }
      if (userId) params.userId = userId

      const response = await api.get('/attendance/all', { params })
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getAllAttendance error:', error)
      throw new Error(`Failed to get all attendance: ${error.message}`)
    }
  }

  /**
   * Get group statistics
   */
  async getGroupStats(startDate, endDate, departmentId = null, userIds = null) {
    try {
      console.log('🔄 getGroupStats called with:', {
        startDate,
        endDate,
        departmentId,
        userIds,
      })

      let url = `/attendance/group-stats?startDate=${encodeURIComponent(
        startDate
      )}&endDate=${encodeURIComponent(endDate)}`

      if (departmentId) {
        const deptId =
          typeof departmentId === 'object' && departmentId.id
            ? departmentId.id
            : departmentId
        url += `&departmentId=${encodeURIComponent(deptId)}`
      }

      if (userIds) {
        const userIdString = Array.isArray(userIds)
          ? userIds.join(',')
          : userIds
        url += `&userIds=${encodeURIComponent(userIdString)}`
      }

      console.log('🔗 Group stats URL:', url)
      const response = await api.get(url)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getGroupStats error:', error)
      throw new Error(`Failed to get group stats: ${error.message}`)
    }
  }

  /**
   * Get department statistics
   */
  async getDepartmentStats(startDate, endDate) {
    try {
      const params = {
        startDate: this.formatDate(startDate),
        endDate: this.formatDate(endDate),
      }

      const response = await api.get('/attendance/department-stats', { params })
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getDepartmentStats error:', error)
      throw new Error(`Failed to get department stats: ${error.message}`)
    }
  }

  /**
   * Get attendance by department
   */
  async getAttendanceByDepartment(departmentId, startDate, endDate) {
    return this.getGroupStats(startDate, endDate, departmentId)
  }

  /**
   * Get comprehensive attendance report
   */
  async getAttendanceReport(
    startDate,
    endDate,
    departmentId = null,
    userId = null
  ) {
    try {
      if (departmentId) {
        return this.getGroupStats(startDate, endDate, departmentId)
      } else if (userId) {
        return this.getAttendanceStats(startDate, endDate, userId)
      } else {
        return this.getDepartmentStats(startDate, endDate)
      }
    } catch (error) {
      console.error('getAttendanceReport error:', error)
      throw new Error(`Failed to get attendance report: ${error.message}`)
    }
  }

  /**
   * Get current user's attendance data
   */
  async getCurrentUserAttendance(params = {}) {
    try {
      const userId = localStorage.getItem('userId')
      if (!userId) throw new Error('User ID not found')

      return this.getAttendanceByUser(userId, params)
    } catch (error) {
      console.error('getCurrentUserAttendance error:', error)
      throw new Error(`Failed to get current user attendance: ${error.message}`)
    }
  }

  /**
   * Get current user's attendance report
   */
  async getCurrentUserAttendanceReport(
    startDate,
    endDate,
    userIdFromContext = null
  ) {
    try {
      console.log('🔄 getCurrentUserAttendanceReport called with:', {
        startDate,
        endDate,
        userIdFromContext,
      })

      let userId = userIdFromContext

      if (!userId) {
        // Try different localStorage keys
        userId =
          localStorage.getItem('userId') ||
          localStorage.getItem('user_id') ||
          localStorage.getItem('id')
      }

      if (!userId) {
        // Try to get from user object in localStorage
        const userStr = localStorage.getItem('user')
        if (userStr) {
          try {
            const user = JSON.parse(userStr)
            userId = user.id || user._id || user.userId
          } catch (e) {
            console.warn('Failed to parse user from localStorage:', e)
          }
        }
      }

      if (!userId) {
        // Try to get from auth token payload
        const token =
          localStorage.getItem('token') || localStorage.getItem('authToken')
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]))
            userId = payload.userId || payload.id || payload.sub
          } catch (e) {
            console.warn('Failed to extract user ID from token:', e)
          }
        }
      }

      if (!userId) {
        console.error('Available localStorage keys:', Object.keys(localStorage))
        throw new Error(
          'User ID not found in any storage location. Please log in again.'
        )
      }

      console.log('📊 Found user ID:', userId, 'Getting attendance stats...')
      return this.getAttendanceStats(startDate, endDate, userId)
    } catch (error) {
      console.error('getCurrentUserAttendanceReport error:', error)
      throw new Error(`Failed to get current user report: ${error.message}`)
    }
  }

  /**
   * Identify issues with system readiness
   */
  identifyIssues(webauthnStatus, locationStatus) {
    const issues = []

    if (!webauthnStatus.available) {
      issues.push(`WebAuthn issue: ${webauthnStatus.reason}`)
    }

    if (webauthnStatus.needsRegistration) {
      issues.push('Biometric registration required')
    }

    if (!locationStatus.supported) {
      issues.push('Geolocation not supported')
    }

    if (locationStatus.permission === 'denied') {
      issues.push('Location permission denied')
    }

    return issues
  }

  /**
   * Get system health status
   */
  async getSystemHealth() {
    try {
      const response = await api.get('/attendance/health')
      return this.extractResponseData(response)
    } catch (error) {
      return {
        status: 'unknown',
        error: error.message,
        timestamp: new Date().toISOString(),
      }
    }
  }

  /**
   * Batch operations helper
   */
  async batchOperation(operations) {
    const results = []
    const errors = []

    for (const [index, operation] of operations.entries()) {
      try {
        const result = await operation()
        results.push({ index, success: true, data: result })
      } catch (error) {
        errors.push({ index, error: error.message })
        results.push({ index, success: false, error: error.message })
      }
    }

    return {
      results,
      errors,
      successCount: results.filter((r) => r.success).length,
      errorCount: errors.length,
    }
  }
}

export default new AttendanceService()

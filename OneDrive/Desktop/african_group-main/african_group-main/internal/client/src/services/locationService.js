class SimplifiedLocationService {
  constructor() {
    this.watchId = null
    this.lastKnownPosition = null
    this.accuracyThreshold = 50 
  }

  async getCurrentLocation(options = {}) {
    const defaultOptions = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 60000,
      requireHighAccuracy: true,
      allowIPFallback: true, 
    }

    const finalOptions = { ...defaultOptions, ...options }

    try {
      return await this.getGPSLocation(finalOptions)
    } catch (gpsError) {
      console.warn('GPS location failed:', gpsError.message)

      if (finalOptions.allowIPFallback) {
        try {
          const ipLocation = await this.getIPLocation()
          console.log('Using IP-based location as fallback')
          return {
            ...ipLocation,
            fromIP: true,
            gpsError: gpsError.message,
            note: 'Location estimated from IP address (GPS unavailable)',
          }
        } catch (ipError) {
          console.error('IP location also failed:', ipError)
        }
      }

      throw gpsError
    }
  }

  /**
   * Get location using GPS/device location
   */
  async getGPSLocation(options) {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'))
        return
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const locationData = await this.processLocationData(
              position,
              options
            )
            resolve(locationData)
          } catch (error) {
            reject(error)
          }
        },
        (error) => {
          reject(this.handleLocationError(error))
        },
        {
          enableHighAccuracy: options.enableHighAccuracy,
          timeout: options.timeout,
          maximumAge: options.maximumAge,
        }
      )
    })
  }

  /**
   * Get approximate location from IP address using BigDataCloud
   */
  async getIPLocation() {
    try {
      const response = await fetch(
        'https://api.bigdatacloud.net/data/ip-geolocation?key=bdc_8f355de15ffa4c75a3bafe81e1f56336',
        { timeout: 10000 }
      )

      if (!response.ok) {
        throw new Error(`IP geolocation failed: ${response.status}`)
      }

      const data = await response.json()

      // Validate response
      if (
        !data.location ||
        !data.location.latitude ||
        !data.location.longitude
      ) {
        throw new Error('Invalid IP geolocation response')
      }

      const locationData = {
        latitude: data.location.latitude,
        longitude: data.location.longitude,
        accuracy: data.location.accuracyRadius || 10000, 
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        timestamp: Date.now(),
        isHighAccuracy: false,
        fromIP: true,

        city: data.city || 'Unknown',
        region: data.principalSubdivision || 'Unknown',
        country: data.country.name || 'Unknown',
        countryCode: data.country.isoAlpha2 || 'Unknown',
        isp: data.network?.organisation || 'Unknown',

        address: this.formatIPAddress(data),
      }

      this.cacheLocation(locationData)
      return locationData
    } catch (error) {
      console.error('IP geolocation error:', error)
      throw new Error(`Could not determine location from IP: ${error.message}`)
    }
  }

  /**
   * Get precise location data using BigDataCloud's Precise API
   * (Requires API key and paid plan)
   */
  async getPreciseLocation(latitude, longitude, apiKey) {
    try {
      const response = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode?latitude=${latitude}&longitude=${longitude}&key=${apiKey}&localityLanguage=en&includeRegions=true&includeLocalityDetails=true`,
        { timeout: 10000 }
      )

      if (!response.ok) {
        throw new Error(`Precise geocoding failed: ${response.status}`)
      }

      const data = await response.json()

      return {
        latitude,
        longitude,

        streetNumber: data.streetNumber || '',
        streetName: data.streetName || '',
        locality: data.locality || '',
        localityType: data.localityType || '',
        postalCode: data.postalCode || '',
        principalSubdivision: data.principalSubdivision || '',
        principalSubdivisionCode: data.principalSubdivisionCode || '',
        countryName: data.countryName || '',
        countryCode: data.countryCode || '',

        adminLevels: data.localityInfo?.administrative || [],

        formattedAddress: data.formattedAddress || '',
        localityLanguageRequested: data.localityLanguageRequested || 'en',

        plusCode: data.plusCode || '',
        confidence: data.confidence || 0,

        timestamp: Date.now(),
        precise: true,
      }
    } catch (error) {
      console.error('Precise location error:', error)
      throw new Error(`Precise location failed: ${error.message}`)
    }
  }

  /**
   * Enhanced method for attendance location data with multiple fallbacks
   */
  async getAttendanceLocationData(locationType, requireHighAccuracy = true) {
    try {
      if (locationType === 'remote') {
        try {
          const locationData = await this.getCurrentLocation({
            requireHighAccuracy: false,
            timeout: 15000,
            allowIPFallback: true, 
          })

          return {
            ...locationData,
            isRequired: false,
            note: locationData.fromIP
              ? 'Approximate location from IP (working remotely)'
              : 'Location captured for remote work',
          }
        } catch (error) {
          console.warn('Could not get any location for remote work:', error)

          return {
            latitude: null,
            longitude: null,
            address: 'Remote work - location not available',
            accuracy: null,
            isRequired: false,
            error: error.message,
            note: 'Working remotely - location unavailable',
          }
        }
      }

      try {
        const locationData = await this.getCurrentLocation({
          requireHighAccuracy,
          timeout: 30000,
          allowIPFallback: false,
        })

        return {
          ...locationData,
          isRequired: true,
          note: `Precise location verified for ${locationType} attendance`,
        }
      } catch (gpsError) {
        console.warn('GPS failed for office/site, trying IP fallback...')

        try {
          const ipLocation = await this.getIPLocation()

          return {
            ...ipLocation,
            isRequired: true,
            note: `Emergency IP location for ${locationType} (GPS unavailable)`,
            warning:
              'Location accuracy may be low - GPS recommended for office/site attendance',
          }
        } catch (ipError) {
          const cached = this.getCachedLocation()
          if (cached && !requireHighAccuracy) {
            console.warn('Using cached location as last resort')
            return {
              ...cached,
              fromCache: true,
              cacheAge: Date.now() - cached.timestamp,
              note: 'Using last known location (no current location available)',
            }
          }

          throw gpsError
        }
      }
    } catch (error) {
      throw error
    }
  }

  /**
   * Format IP-based address data
   */
  formatIPAddress(data) {
    const parts = []

    if (data.city) parts.push(data.city)
    if (data.principalSubdivision) parts.push(data.principalSubdivision)
    if (data.country?.name) parts.push(data.country.name)

    return parts.length > 0 ? parts.join(', ') : 'Unknown location'
  }

  /**
   * Enhanced reverse geocoding with BigDataCloud
   */
  async reverseGeocode(latitude, longitude, precise = false, apiKey = null) {
    try {
      let url

      if (precise && apiKey) {
        url = `https://api.bigdatacloud.net/data/reverse-geocode?latitude=${latitude}&longitude=${longitude}&key=${apiKey}&localityLanguage=en&includeRegions=true`
      } else {
        url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
      }

      const response = await fetch(url, { timeout: 5000 })

      if (!response.ok) {
        throw new Error('Geocoding service unavailable')
      }

      const data = await response.json()

      if (precise) {
        return data.formattedAddress || this.buildAddressFromComponents(data)
      } else {
        // Format for free API
        const addressParts = []
        if (data.locality) addressParts.push(data.locality)
        if (data.city) addressParts.push(data.city)
        if (data.principalSubdivision)
          addressParts.push(data.principalSubdivision)
        if (data.countryName) addressParts.push(data.countryName)

        return addressParts.join(', ') || 'Unknown location'
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error)
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
    }
  }

  /**
   * Build address from detailed components
   */
  buildAddressFromComponents(data) {
    const parts = []

    if (data.streetNumber && data.streetName) {
      parts.push(`${data.streetNumber} ${data.streetName}`)
    } else if (data.streetName) {
      parts.push(data.streetName)
    }

    if (data.locality) parts.push(data.locality)
    if (data.principalSubdivision) parts.push(data.principalSubdivision)
    if (data.countryName) parts.push(data.countryName)

    return parts.join(', ') || 'Unknown location'
  }

  /**
   * Process location data (enhanced version)
   */
  async processLocationData(position, options) {
    const { coords, timestamp } = position

    // Check accuracy
    if (coords.accuracy > this.accuracyThreshold) {
      console.warn(`Low accuracy location: ${coords.accuracy}m`)

      if (options.requireHighAccuracy) {
        throw new Error(
          `Location accuracy too low (${Math.round(
            coords.accuracy
          )}m). Please ensure GPS is enabled and you're outdoors or near a window.`
        )
      }
    }

    const locationData = {
      latitude: coords.latitude,
      longitude: coords.longitude,
      accuracy: coords.accuracy,
      altitude: coords.altitude,
      altitudeAccuracy: coords.altitudeAccuracy,
      heading: coords.heading,
      speed: coords.speed,
      timestamp: timestamp,
      isHighAccuracy: coords.accuracy <= this.accuracyThreshold,
      fromGPS: true,
    }

    // Get address with enhanced geocoding
    try {
      const address = await this.reverseGeocode(
        coords.latitude,
        coords.longitude,
        options.preciseGeocoding || false,
        options.apiKey
      )
      locationData.address = address
    } catch (error) {
      console.warn('Reverse geocoding failed:', error)
      locationData.address = `${coords.latitude.toFixed(
        6
      )}, ${coords.longitude.toFixed(6)}`
    }

    this.lastKnownPosition = locationData
    this.cacheLocation(locationData)

    return locationData
  }

  /**
   * Handle geolocation errors with user-friendly messages
   */
  handleLocationError(error) {
    let userMessage = 'Unable to get your location. '

    switch (error.code) {
      case error.PERMISSION_DENIED:
        userMessage +=
          'Location access was denied. Please allow location permission and try again.'
        break
      case error.POSITION_UNAVAILABLE:
        userMessage +=
          "GPS signal unavailable. We'll try to use your IP address for approximate location."
        break
      case error.TIMEOUT:
        userMessage +=
          "Location request timed out. We'll try alternative methods."
        break
      default:
        userMessage += 'Please check your device settings and try again.'
        break
    }

    return new Error(userMessage)
  }

  /**
   * Cache location with enhanced metadata
   */
  cacheLocation(locationData) {
    try {
      const cacheData = {
        ...locationData,
        cachedAt: Date.now(),
        version: '2.0', // Version for cache compatibility
      }
      localStorage.setItem('lastKnownLocation', JSON.stringify(cacheData))
    } catch (error) {
      console.warn('Failed to cache location:', error)
    }
  }

  /**
   * Get comprehensive location status
   */
  async getLocationStatus() {
    const permission = await this.checkLocationPermission()
    const hasCache = !!this.getCachedLocation()
    const supportsGeolocation = !!navigator.geolocation

    // Test IP geolocation availability
    let ipLocationAvailable = false
    try {
      await fetch('https://api.bigdatacloud.net/data/ip-geolocation', {
        method: 'HEAD',
        timeout: 3000,
      })
      ipLocationAvailable = true
    } catch (error) {
      console.warn('IP geolocation not available:', error)
    }

    return {
      supported: supportsGeolocation,
      permission: permission.state,
      permissionMessage: permission.message,
      hasCachedLocation: hasCache,
      lastKnownPosition: this.lastKnownPosition,
      ipLocationAvailable,
      fallbackMethods: {
        ip: ipLocationAvailable,
        cache: hasCache,
        manual: true, 
      },
    }
  }

  

  /**
   * Watch position for continuous tracking (if needed)
   */
  watchPosition(callback, errorCallback, options = {}) {
    const watchOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 30000,
      ...options,
    }

    this.watchId = navigator.geolocation.watchPosition(
      async (position) => {
        try {
          const locationData = await this.processLocationData(
            position,
            watchOptions
          )
          callback(locationData)
        } catch (error) {
          errorCallback(error)
        }
      },
      (error) => {
        errorCallback(this.handleLocationError(error))
      },
      watchOptions
    )

    return this.watchId
  }

  /**
   * Stop watching position
   */
  clearWatch() {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId)
      this.watchId = null
    }
  }

  

  /**
   * Get cached location if available and recent
   */
  getCachedLocation() {
    try {
      const cached = localStorage.getItem('lastKnownLocation')
      if (cached) {
        const locationData = JSON.parse(cached)
        const cacheAge =
          Date.now() - (locationData.cachedAt || locationData.timestamp)

        // Return cached location if less than 1 hour old
        if (cacheAge < 3600000) {
          return locationData
        }
      }
    } catch (error) {
      console.warn('Failed to retrieve cached location:', error)
    }

    return null
  }

  /**
   * Check if location permissions are granted
   */
  async checkLocationPermission() {
    if (!navigator.permissions) {
      return { state: 'unknown', message: 'Permissions API not supported' }
    }

    try {
      const permission = await navigator.permissions.query({
        name: 'geolocation',
      })
      return {
        state: permission.state,
        message: this.getPermissionMessage(permission.state),
      }
    } catch (error) {
      return { state: 'unknown', message: 'Could not check permissions' }
    }
  }

  /**
   * Get user-friendly permission message
   */
  getPermissionMessage(state) {
    switch (state) {
      case 'granted':
        return 'Location access granted'
      case 'denied':
        return 'Location access denied. Please enable in browser settings.'
      case 'prompt':
        return 'Location access will be requested'
      default:
        return 'Location permission status unknown'
    }
  }

  /**
   * Validate location for specific sites (if you have predefined office locations)
   */
  validateLocationForSite(
    locationData,
    expectedLocation,
    toleranceMeters = 100
  ) {
    if (
      !expectedLocation ||
      !locationData.latitude ||
      !locationData.longitude
    ) {
      return { valid: false, reason: 'Missing location data' }
    }

    const distance = this.calculateDistance(
      locationData.latitude,
      locationData.longitude,
      expectedLocation.latitude,
      expectedLocation.longitude
    )

    const valid = distance <= toleranceMeters

    return {
      valid,
      distance: Math.round(distance),
      tolerance: toleranceMeters,
      reason: valid
        ? 'Location verified'
        : `Location too far (${Math.round(distance)}m from office)`,
    }
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371000
    const dLat = this.toRadians(lat2 - lat1)
    const dLon = this.toRadians(lon2 - lon1)

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  /**
   * Convert degrees to radians
   */
  toRadians(degrees) {
    return degrees * (Math.PI / 180)
  }
}

export default new SimplifiedLocationService()

class AttendanceService {
  constructor(baseUrl) {
    this.baseUrl = baseUrl
    this.deviceIdentifier = this.getDeviceIdentifier()
  }

  getDeviceIdentifier() {
    let deviceId = localStorage.getItem('attendance-device-id')

    if (!deviceId) {
      deviceId =
        'device-' +
        Math.random().toString(36).substring(2, 15) +
        Date.now().toString(36)
      localStorage.setItem('attendance-device-id', deviceId)
    }

    return deviceId
  }

  // Utility functions for WebAuthn encoding/decoding
  base64UrlToBase64(base64Url) {
    let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    while (base64.length % 4) {
      base64 += '='
    }
    return base64
  }

  base64ToArrayBuffer(base64) {
    const standardBase64 = this.base64UrlToBase64(base64)
    const binaryString = atob(standardBase64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    return bytes.buffer
  }

  arrayBufferToBase64url(buffer) {
    const bytes = new Uint8Array(buffer)
    const binary = String.fromCharCode(...bytes)
    const base64 = window.btoa(binary)
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  }

  async registerDevice(employeeId) {
    try {
      const registrationOptionsResponse = await fetch(
        `${this.baseUrl}/api/attendance/register/request`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employeeId }),
          credentials: 'include',
        }
      )

      if (!registrationOptionsResponse.ok) {
        const errorText = await registrationOptionsResponse.text()
        throw new Error(`Registration options request failed: ${errorText}`)
      }

      const options = await registrationOptionsResponse.json()

      if (!options || !options.challenge) {
        throw new Error('Invalid registration options received from server')
      }

      const publicKey = {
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

      const credential = await navigator.credentials.create({
        publicKey,
      })

      if (!credential) {
        throw new Error('Device registration failed - No credential returned')
      }

      const deviceInfo = {
        deviceIdentifier: this.deviceIdentifier,
        deviceName: navigator.platform,
        deviceType: this._detectDeviceType(),
        platform: credential.response.getTransports
          ? credential.response.getTransports().join(',')
          : 'unknown',
      }

      const credentialResponse = {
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
        deviceInfo,
        state: options.state,
      }

      // Step 4: Register the credential with server
      const registerResponse = await fetch(
        `${this.baseUrl}/api/attendance/register/response`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentialResponse),
          credentials: 'include',
        }
      )

      if (!registerResponse.ok) {
        const errorText = await registerResponse.text()
        throw new Error(`Registration failed: ${errorText}`)
      }

      return await registerResponse.json()
    } catch (error) {
      console.error('Error registering device:', error)
      throw error
    }
  }

  async recordAttendance(employeeId, type, locationData) {
    try {
      const authOptionsResponse = await fetch(
        `${this.baseUrl}/api/attendance/signin/request`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            employee_id: employeeId,
            type,
            locationType: locationData.locationType,
            latitude: locationData.latitude,
            longitude: locationData.longitude,
            address: locationData.address || '',
          }),
          credentials: 'include',
        }
      )

      if (!authOptionsResponse.ok) {
        const errorText = await authOptionsResponse.text()
        throw new Error(`Authentication options request failed: ${errorText}`)
      }

      const authOptions = await authOptionsResponse.json()

      if (!authOptions || !authOptions.challenge) {
        throw new Error('Invalid authentication options received from server')
      }

      const publicKey = {
        ...authOptions,
        challenge: this.base64ToArrayBuffer(authOptions.challenge),
        allowCredentials:
          authOptions.allowCredentials?.map((cred) => ({
            ...cred,
            id: this.base64ToArrayBuffer(cred.id),
          })) || [],
      }

      const credential = await navigator.credentials.get({
        publicKey,
        mediation: 'optional',
      })

      console.log('Authentication options received:', authOptions)
      console.log('Token received from server:', authOptions.token)

      if (!credential) {
        throw new Error(
          'WebAuthn authentication failed - No credential returned from browser'
        )
      }

      const deviceInfo = {
        deviceIdentifier: this.deviceIdentifier,
        deviceName: navigator.platform,
        deviceType: this._detectDeviceType(),
      }

      const credentialResponse = {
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
        deviceInfo,
        locationType: locationData.locationType,
        token: authOptions.token,
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        address: locationData.address || null,
        notes: locationData.notes || '',
        attendanceType: type,
      }

      if (credential.response.userHandle) {
        credentialResponse.response.userHandle = this.arrayBufferToBase64url(
          credential.response.userHandle
        )
      }

      console.log('Authentication credential obtained:', credential)
      console.log(
        'About to send to server:',
        JSON.stringify(credentialResponse, null, 2)
      )

      const verifyResponse = await fetch(
        `${this.baseUrl}/api/attendance/signin/response`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentialResponse),
          credentials: 'include',
        }
      )

      if (!verifyResponse.ok) {
        const errorText = await verifyResponse.text()
        throw new Error(`Attendance recording failed: ${errorText}`)
      }

      return await verifyResponse.json()
    } catch (error) {
      console.error('Error recording attendance:', error)
      throw error
    }
  }

  async getCurrentLocation() {
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0,
        })
      })

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }
    } catch (error) {
      console.error('Location error:', error)
      throw new Error('Location access denied')
    }
  }

  // Device Management
  async getUserDevices(userId) {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/attendance/devices/${userId}`,
        {
          credentials: 'include',
        }
      )

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to fetch user devices: ${errorText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching user devices:', error)
      throw error
    }
  }

  async removeDevice(deviceId, userId) {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/attendance/devices/${deviceId}`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId }),
          credentials: 'include',
        }
      )

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to remove device: ${errorText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error removing device:', error)
      throw error
    }
  }

  // Reporting Functions
  async getDailyAttendance(date) {
    try {
      const response = await fetch(
        `${this.baseUrl}/api/attendance/daily-all?date=${date}`,
        {
          credentials: 'include',
        }
      )

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to fetch daily attendance: ${errorText}`)
      }

      const data = await response.json()

      return data.map((record) => ({
        id: record.id,
        name: record.name,
        employee_id: record.employee_id,
        type: record.check_out_time ? 'sign-out' : 'sign-in',
        timestamp: record.check_out_time || record.check_in_time,
        location_type: record.location_type,
        latitude: record.latitude,
        longitude: record.longitude,
        address: record.address,
      }))
    } catch (error) {
      console.error('Error fetching daily attendance:', error)
      throw error
    }
  }

  async getAttendanceByDateRange(startDate, endDate, userId = null) {
    try {
      let url = `${this.baseUrl}/api/attendance/range?startDate=${startDate}&endDate=${endDate}`
      if (userId) {
        url += `&userId=${userId}`
      }

      const response = await fetch(url, {
        credentials: 'include',
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to fetch attendance range: ${errorText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching attendance range:', error)
      throw error
    }
  }

  async getAttendanceStats(startDate, endDate, userId = null) {
    try {
      let url = `${this.baseUrl}/api/attendance/stats?startDate=${startDate}&endDate=${endDate}`
      if (userId) {
        url += `&userId=${userId}`
      }

      const response = await fetch(url, {
        credentials: 'include',
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to fetch attendance stats: ${errorText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching attendance stats:', error)
      throw error
    }
  }

  async getCurrentStatus() {
    try {
      const response = await fetch(`${this.baseUrl}/api/attendance/status`, {
        credentials: 'include',
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Failed to fetch current status: ${errorText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching current status:', error)
      throw error
    }
  }

  // Helper methods
  _detectDeviceType() {
    const ua = navigator.userAgent

    if (/Mobi|Android|iPhone|iPad|iPod/.test(ua)) {
      return 'mobile'
    }

    if (/Tablet|iPad/.test(ua)) {
      return 'tablet'
    }

    return 'desktop'
  }

  // Determine sign-in or sign-out based on previous records
  async determineAttendanceType(employeeId, locationType) {
    const today = new Date().toISOString().split('T')[0]

    try {
      const records = await this.getDailyAttendance(today)

      const locationRecords = records.filter(
        (record) =>
          record.employee_id.toUpperCase() === employeeId.toUpperCase() &&
          record.location_type === locationType
      )

      if (locationRecords.length === 0) return 'sign-in'

      const sortedRecords = locationRecords.sort(
        (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
      )

      return sortedRecords[0].type === 'sign-in' ? 'sign-out' : 'sign-in'
    } catch (error) {
      console.error('Error determining attendance type:', error)
      return 'sign-in'
    }
  }
}

export default AttendanceService

// Synchronize tokens between different services
export const synchronizeTokens = () => {
  try {
    const token = localStorage.getItem('token')
    if (token) {
      // Store attendance auth data
      localStorage.setItem(
        'attendance-auth',
        JSON.stringify({
          token,
          expires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        })
      )
      console.log('Synchronized token from auth to check-in service')
    } else {
      // Try to restore from attendance auth
      const attendanceAuth = localStorage.getItem('attendance-auth')
      if (attendanceAuth) {
        try {
          const parsed = JSON.parse(attendanceAuth)
          if (parsed.token && new Date(parsed.expires) > new Date()) {
            localStorage.setItem('token', parsed.token)
            
            console.log('Restored token from attendance service')
          } else {
            localStorage.removeItem('attendance-auth')
          }
        } catch (e) {
          localStorage.removeItem('attendance-auth')
        }
      }
    }
  } catch (error) {
    console.error('Error synchronizing tokens:', error)
  }
}

// Clear all authentication tokens and data
export const clearAllTokens = () => {
  try {
    // Clear localStorage tokens
    localStorage.removeItem('attendance-auth')
    localStorage.removeItem('token')
    localStorage.removeItem('user-credentials')

    // Clear device registration data
    const deviceId = localStorage.getItem('attendance-device-id')
    if (deviceId) {
      localStorage.removeItem(`device-registered-${deviceId}`)
      localStorage.removeItem(`credential-id-${deviceId}`)
    }
    console.log('Cleared all authentication tokens and data')
  } catch (error) {
    console.error('Error clearing tokens:', error)
  }
}

// Set up event listeners for auth events
export const setupAuthListeners = () => {
  try {
    // Handle login event
    document.addEventListener('app:login', (e) => {
      try {
        if (e.detail && e.detail.token) {
          const authData = {
            token: e.detail.token,
            expires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          }
          localStorage.setItem('attendance-auth', JSON.stringify(authData))
          localStorage.setItem('token', e.detail.token)

          console.log('Auth token propagated to attendance system')
        }
      } catch (error) {
        console.error('Error handling login event:', error)
      }
    })

    // Handle logout event
    document.addEventListener('app:logout', () => {
      try {
        clearAllTokens()
        console.log('Logout event handled - all tokens cleared')
      } catch (error) {
        console.error('Error handling logout event:', error)
      }
    })

    // Handle token refresh event
    document.addEventListener('app:token-refresh', (e) => {
      try {
        if (e.detail && e.detail.token) {
          const authData = {
            token: e.detail.token,
            expires: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          }
          localStorage.setItem('token', e.detail.token)
          localStorage.setItem('attendance-auth', JSON.stringify(authData))

          console.log('Token refreshed across all services')
        }
      } catch (error) {
        console.error('Error handling token refresh event:', error)
      }
    })

    // Handle auth errors
    document.addEventListener('app:auth-required', () => {
      try {
        clearAllTokens()
        if (window.location.pathname !== '/login') {
          window.location.href = '/login'
        }
      } catch (error) {
        console.error('Error handling auth required event:', error)
      }
    })

    // Listen for storage changes to sync across tabs
    window.addEventListener('storage', (e) => {
      try {
        if (e.key === 'token' && !e.newValue) {
          // Token was removed in another tab
          clearAllTokens()
          window.location.reload()
        }
      } catch (error) {
        console.error('Error handling storage event:', error)
      }
    })

    console.log('Auth listeners set up successfully')
  } catch (error) {
    console.error('Error setting up auth listeners:', error)
  }
}

// Utility function to check if user is authenticated
export const isTokenValid = () => {
  try {
    const token = localStorage.getItem('token')
    if (!token) return false

    const attendanceAuth = localStorage.getItem('attendance-auth')
    if (attendanceAuth) {
      try {
        const parsed = JSON.parse(attendanceAuth)
        return parsed.token && new Date(parsed.expires) > new Date()
      } catch (e) {
        return false
      }
    }

    return true
  } catch (error) {
    console.error('Error checking token validity:', error)
    return false
  }
}

// Initialize auth integration
export const initializeAuthIntegration = () => {
  try {
    console.log('Initializing auth integration...')
    synchronizeTokens()
    setupAuthListeners()

    // Check if current token is valid
    if (!isTokenValid()) {
      console.log('No valid token found during initialization')
      clearAllTokens()
    }

    console.log('Auth integration initialized successfully')
  } catch (error) {
    console.error('Error initializing auth integration:', error)
  }
}

import api from './api'
import { decode } from 'jwt-js-decode'

class AuthService {
  saveAuthData(token, user) {
    localStorage.setItem('token', token)

    const decoded = decode(token)
    const expires = new Date(decoded.exp * 1000)

    const authData = {
      token,
      expires: expires.toISOString(),
      user: user || null,
    }

    localStorage.setItem('attendance-auth', JSON.stringify(authData))

    if (api.defaults && api.defaults.headers) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    }

    document.dispatchEvent(
      new CustomEvent('app:token-update', {
        detail: { token, user },
      })
    )
  }

  getAuthData() {
    try {
      const token = localStorage.getItem('token')
      const authDataStr = localStorage.getItem('attendance-auth')

      if (!token && !authDataStr) return null

      // If we have both, use token as source of truth
      if (token) {
        if (!authDataStr) {
          // Recreate auth data from token
          const decoded = decode(token)
          return {
            token,
            expires: new Date(decoded.exp * 1000).toISOString(),
            user: null,
          }
        }

        try {
          const authData = JSON.parse(authDataStr)
          if (authData.token !== token) {
            // Tokens out of sync, update storage
            authData.token = token
            localStorage.setItem('attendance-auth', JSON.stringify(authData))
          }
          return authData
        } catch (e) {
          const decoded = decode(token)
          const authData = {
            token,
            expires: new Date(decoded.exp * 1000).toISOString(),
            user: null,
          }
          localStorage.setItem('attendance-auth', JSON.stringify(authData))
          return authData
        }
      }

      try {
        const authData = JSON.parse(authDataStr)
        if (authData.token) {
          localStorage.setItem('token', authData.token)
          if (api.defaults && api.defaults.headers) {
            api.defaults.headers.common[
              'Authorization'
            ] = `Bearer ${authData.token}`
          }
          return authData
        }
      } catch (e) {
        localStorage.removeItem('attendance-auth')
        return null
      }

      return null
    } catch (error) {
      console.error('Error getting auth data', error)
      return null
    }
  }

  async register(userData) {
    const response = await api.post('/auth/register', userData)

    if (response.token) {
      this.saveAuthData(response.token, response.user || response)
    }

    return response
  }

  async login(email, password) {
    try {
      console.log('AuthService login attempt with:', email)

      if (!email || !password) {
        throw new Error('Email and password are required')
      }

      const response = await api.post('/auth/login', { email, password })

      const token =
        response.token || (response.data && response.data.token) || null
      const user =
        response.user || (response.data && response.data.user) || response

      if (!token) {
        throw new Error('No token received from server')
      }

      localStorage.setItem('token', token)

      const expires = new Date()
      expires.setDate(expires.getDate() + 30)

      const authData = {
        token,
        expires: expires.toISOString(),
        user,
      }

      localStorage.setItem('attendance-auth', JSON.stringify(authData))

      if (api.defaults && api.defaults.headers) {
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      }

      return { user, token }
    } catch (error) {
      console.error('Login failed in AuthService:', error)
      throw error
    }
  }

  async getCurrentUser() {
    try {
      const response = await api.get('/auth/me')
      const userData = response.data || response

      const authData = this.getAuthData()
      if (authData) {
        authData.user = userData
        localStorage.setItem('attendance-auth', JSON.stringify(authData))
      }

      return userData
    } catch (error) {
      console.error('Get current user failed:', error)
      throw error
    }
  }

  async refreshToken() {
    try {
      const currentToken = localStorage.getItem('token')
      if (!currentToken) {
        throw new Error('No token to refresh')
      }

      const response = await api.post('/auth/refresh', {
        token: currentToken,
      })

      if (response.token || (response.data && response.data.token)) {
        const newToken = response.token || response.data.token
        const user = response.user || (response.data && response.data.user)

        this.saveAuthData(newToken, user)

        return newToken
      } else {
        throw new Error('No token returned from refresh request')
      }
    } catch (error) {
      console.error('Token refresh failed:', error)
      this.logout()
      throw error
    }
  }

  isTokenExpired() {
    const token = localStorage.getItem('token')
    if (!token) return true

    try {
      const decoded = decode(token)
      return decoded.exp * 1000 < Date.now() - 10000
    } catch (e) {
      return true
    }
  }

  getUserIdFromToken() {
    const token = localStorage.getItem('token')
    if (!token) return null

    try {
      const decoded = decode(token)
      return decoded.id || null
    } catch (error) {
      console.error('Error extracting user ID from token:', error)
      return null
    }
  }

  isAuthenticated() {
    return !this.isTokenExpired()
  }

  logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('attendance-auth')
    localStorage.removeItem('userId')

    if (api.defaults && api.defaults.headers) {
      delete api.defaults.headers.common['Authorization']
    }

    document.dispatchEvent(new CustomEvent('app:logout'))
  }

  
  clearAuthToken() {
    localStorage.removeItem('token')
    localStorage.removeItem('attendance-auth')
    localStorage.removeItem('userId')
    localStorage.removeItem('user-credentials')

    if (api.defaults && api.defaults.headers) {
      delete api.defaults.headers.common['Authorization']
    }

    console.log('Auth tokens cleared from AuthService')
  }
}

export default new AuthService()

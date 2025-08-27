import authService from './authService'

const API_URL = 'https://african-group-qk4l.onrender.com/api'

class ApiService {
  constructor(baseUrl = API_URL) {
    this.baseUrl = baseUrl
    this.isRefreshing = false
    this.failedQueue = []

    this.processQueue = (error, token = null) => {
      this.failedQueue.forEach((prom) => {
        if (error) {
          prom.reject(error)
        } else {
          prom.resolve(token)
        }
      })

      this.failedQueue = []
    }
  }

  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    }

    const token = localStorage.getItem('token')
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    return headers
  }

  async handleResponse(response, endpoint, retryCount = 0) {
    const contentType = response.headers.get('content-type')

    if (!response.ok) {
      if (response.status === 401 && retryCount < 1) {
        try {
          if (this.isRefreshing) {
            return new Promise((resolve, reject) => {
              this.failedQueue.push({ resolve, reject })
            })
              .then((token) => {
                return this.retryRequest(endpoint, {
                  headers: this.getHeaders(),
                })
              })
              .catch((err) => {
                throw err
              })
          }

          this.isRefreshing = true

          let newToken = null
          try {
            const refreshResult = await authService.refreshToken()
            newToken = refreshResult?.token || refreshResult

            if (!newToken) {
              throw new Error('No token received from refresh')
            }

            localStorage.setItem('token', newToken)
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError)
            throw refreshError
          }

          this.isRefreshing = false
          this.processQueue(null, newToken)

          return this.retryRequest(endpoint, { headers: this.getHeaders() })
        } catch (refreshError) {
          this.isRefreshing = false
          this.processQueue(refreshError)

          console.log('Clearing auth data due to refresh failure')

          if (authService && typeof authService.logout === 'function') {
            authService.logout()
          } else {
            localStorage.removeItem('token')
            localStorage.removeItem('attendance-auth')
            localStorage.removeItem('user-credentials')

            window.dispatchEvent(
              new CustomEvent('auth:error', {
                detail: { error: refreshError.message },
              })
            )
          }

          let errorData = null
          try {
            if (contentType && contentType.includes('application/json')) {
              errorData = await response.json()
              console.error('API Error Response:', errorData)
            }
          } catch (e) {
            console.error('Failed to parse error response:', e)
          }

          const errorMessage =
            errorData?.error ||
            errorData?.message ||
            `HTTP error ${response.status}`

          const error = new Error(errorMessage)
          error.status = response.status
          error.data = errorData
          throw error
        }
      }

      let errorData = null
      try {
        if (contentType && contentType.includes('application/json')) {
          errorData = await response.json()
          console.error('API Error Response:', errorData)
        }
      } catch (e) {
        console.error('Failed to parse error response:', e)
      }

      const errorMessage = this.extractErrorMessage(errorData, response)

      const error = new Error(errorMessage)
      error.status = response.status
      error.data = errorData
      throw error
    }

    if (contentType && contentType.includes('application/json')) {
      return response.json()
    }

    return response.text()
  }

  async retryRequest(endpoint, init) {
    const url = endpoint.startsWith('http')
      ? endpoint
      : `${this.baseUrl}${endpoint}`

    const response = await fetch(url, init)
    return this.handleResponse(response, endpoint, 1)
  }

  async get(endpoint, params = {}) {
    const url = new URL(`${this.baseUrl}${endpoint}`)

    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null) {
        url.searchParams.append(key, params[key])
      }
    })

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: this.getHeaders(),
    })

    return this.handleResponse(response, url.toString())
  }

  async getn(endpoint, options = {}) {
    const headers = this.getHeaders()
    const url = `${this.baseUrl}${endpoint}`
    const queryString = options.params
      ? '?' + new URLSearchParams(options.params).toString()
      : ''

    const response = await fetch(url + queryString, {
      method: 'GET',
      headers,
    })

    return this.handleResponse(response, url)
  }

  async getTask(endpoint, params = {}) {
    const url = new URL(`${this.baseUrl}${endpoint}`)

    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null) {
        if (typeof params[key] === 'object' && !Array.isArray(params[key])) {
          Object.keys(params[key]).forEach((nestedKey) => {
            const value = params[key][nestedKey]
            if (value !== undefined && value !== null) {
              url.searchParams.append(`${key}.${nestedKey}`, value)
            }
          })
        } else {
          url.searchParams.append(key, params[key])
        }
      }
    })

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: this.getHeaders(),
    })

    return this.handleResponse(response, url.toString())
  }

  async getT(endpoint, params = {}, retryCount = 1) {
    const url = new URL(`${this.baseUrl}${endpoint}`)

    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null) {
        url.searchParams.append(key, params[key])
      }
    })

    try {
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: this.getHeaders(),
      })

      return this.handleResponse(response, url.toString())
    } catch (error) {
      if (retryCount > 0) {
        console.warn(
          `Request to ${endpoint} failed, retrying... (${retryCount} attempts left)`
        )
        await new Promise((resolve) => setTimeout(resolve, 1000))
        return this.getT(endpoint, params, retryCount - 1)
      }

      console.error(`Request to ${endpoint} failed after retries:`, error)
      throw error
    }
  }

  async post(endpoint, data = {}) {
    const url = `${this.baseUrl}${endpoint}`
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    })

    return this.handleResponse(response, url)
  }

  async put(endpoint, data = {}) {
    const url = `${this.baseUrl}${endpoint}`
    const response = await fetch(url, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    })

    return this.handleResponse(response, url)
  }

  async putTask(endpoint, data = {}) {
    const url = `${this.baseUrl}${endpoint}`

    console.log(`Making PUT request to ${endpoint} with data:`, data)
    console.log(
      `Using token: ${localStorage.getItem('token')?.substring(0, 10)}...`
    )

    const response = await fetch(url, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    })

    console.log(`Response status:`, response.status)
    return this.handleResponse(response, url)
  }

  async delete(endpoint) {
    const url = `${this.baseUrl}${endpoint}`
    const response = await fetch(url, {
      method: 'DELETE',
      headers: this.getHeaders(),
    })

    return this.handleResponse(response, url)
  }

  async upload(endpoint, formData) {
    const headers = {}

    const url = `${this.baseUrl}${endpoint}`

    const token = localStorage.getItem('token')
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    })

    return this.handleResponse(response, url)
  }

  extractErrorMessage(errorData, response) {
    if (errorData) {
      if (errorData.error && typeof errorData.error === 'string') {
        return errorData.error
      }

      if (errorData.message && typeof errorData.message === 'string') {
        return errorData.message
      }

      if (errorData.msg && typeof errorData.msg === 'string') {
        return errorData.msg
      }

      if (errorData.error && typeof errorData.error === 'object') {
        if (errorData.error.message) {
          return errorData.error.message
        }
        if (errorData.error.error) {
          return errorData.error.error
        }
      }

      if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
        const firstError = errorData.errors[0]
        if (typeof firstError === 'string') {
          return firstError
        }
        if (firstError.message) {
          return firstError.message
        }
      }

      if (errorData.details) {
        if (typeof errorData.details === 'string') {
          return errorData.details
        }
        if (Array.isArray(errorData.details) && errorData.details.length > 0) {
          return errorData.details[0].message || errorData.details[0]
        }
      }
    }

    return `HTTP error ${response.status}: ${
      response.statusText || 'Unknown error'
    }`
  }

  async postFormData(endpoint, formData) {
    try {
      const headers = {}
      const url = `${this.baseUrl}${endpoint}`
      const token = localStorage.getItem('token')
      if (token) {
        headers.Authorization = `Bearer ${token}`
        console.log('Sending token:', token.substring(0, 10) + '...')
      } else {
        console.warn('No token found for postFormData')
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
      })

      console.log('Response status:', response.status)
      return await this.handleResponse(response, url)
    } catch (error) {
      console.error('Error in postFormData:', error)
      throw error
    }
  }

  isConfigured() {
    return !!this.baseUrl && typeof authService !== 'undefined'
  }

  clearTokens() {
    localStorage.removeItem('token')
    localStorage.removeItem('attendance-auth')
    console.log('API Service: Tokens cleared')
  }
}

export default new ApiService()

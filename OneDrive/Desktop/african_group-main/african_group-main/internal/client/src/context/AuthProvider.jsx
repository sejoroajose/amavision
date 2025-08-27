import React, { createContext, useState, useContext, useEffect } from 'react'
import authService from '../services/authService'
import { decode } from 'jwt-js-decode'

export const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const isTokenExpired = (token) => {
    try {
      const decoded = decode(token)
      return decoded.exp * 1000 < Date.now()
    } catch (e) {
      return true
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      setLoading(true)
      try {
        const token = localStorage.getItem('token')
        if (token) {
          if (isTokenExpired(token)) {
            try {
              const newToken = await authService.refreshToken()
              const userData = await authService.getCurrentUser()
              setUser(userData)
            } catch (refreshError) {
              console.error('Token refresh failed:', refreshError)
              localStorage.removeItem('token')
              localStorage.removeItem('attendance-auth')
              setError('Session expired. Please login again.')
              setUser(null)
            }
          } else {
            const userData = await authService.getCurrentUser()
            setUser(userData)
          }
        }
      } catch (err) {
        console.error('Authentication error:', err)
        localStorage.removeItem('token')
        localStorage.removeItem('attendance-auth')
        setError('Session expired. Please login again.')
      } finally {
        setLoading(false)
      }
    }
    initAuth()

    const tokenCheckInterval = setInterval(() => {
      const token = localStorage.getItem('token')
      if (token && isTokenExpired(token)) {
        authService.refreshToken().catch((err) => {
          console.error('Token refresh failed in interval:', err)
          localStorage.removeItem('token')
          localStorage.removeItem('attendance-auth')
          setUser(null)
          window.location.href = '/login' 
        })
      }
    }, 5 * 60 * 1000) 

    return () => clearInterval(tokenCheckInterval)
  }, [])

  const login = async (email, password) => {
    try {
      setLoading(true)
      setError(null)
      console.log('AuthContext login with:', email)
      const { user, token } = await authService.login(email, password)
      localStorage.setItem('token', token)
      setUser(user)
      return user
    } catch (err) {
      setError(err.message || 'Failed to login')
      throw err
    } finally {
      setLoading(false)
    }
  }

  const logout = async () => {
    localStorage.removeItem('token')
    localStorage.removeItem('attendance-auth')
    localStorage.removeItem('userId')
    setUser(null)
  }

  const updateUser = (updatedData) => {
    setUser((prev) => ({ ...prev, ...updatedData }))
  }

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        throw new Error('No token found')
      }

      if (isTokenExpired(token)) {
        await authService.refreshToken()
      }

      const userData = await authService.getCurrentUser()
      setUser(userData)
      if (userData.id) {
        localStorage.setItem('userId', userData.id)
      }
      return userData
    } catch (err) {
      console.error('Failed to refresh user:', err)
      setError(err.message || 'Failed to refresh user data')
      throw err
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        logout,
        updateUser,
        refreshUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext

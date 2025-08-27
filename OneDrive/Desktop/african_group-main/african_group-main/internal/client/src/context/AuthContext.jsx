import React, { createContext, useState, useContext, useEffect } from 'react'
import authService from '../services/authService'

export const AuthContext = createContext()

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const initAuth = async () => {
      setLoading(true)
      try {
        const token = localStorage.getItem('token')
        if (token) {
          const userData = await authService.getCurrentUser()
          setUser(userData)
        }
      } catch (err) {
        console.error('Authentication error:', err)
        localStorage.removeItem('token')
        setError('Session expired. Please login again.')
      } finally {
        setLoading(false)
      }
    }
    initAuth()
  }, [])

  const login = async (credentials) => {
    try {
      setLoading(true)
      setError(null)
      const { user, token } = await authService.login(credentials)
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

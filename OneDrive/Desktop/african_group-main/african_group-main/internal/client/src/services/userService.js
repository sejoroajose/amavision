import api from './api'

class UserService {
  /**
   * Helper method to safely extract data from API responses
   */
  extractResponseData(response) {
    console.log('🔍 UserService extracting response data:', response)

    if (Array.isArray(response)) {
      return response
    }

    if (response && response.data && Array.isArray(response.data)) {
      return response.data
    }

    if (response && response.users && Array.isArray(response.users)) {
      return response.users
    }

    if (response && response.success && response.data) {
      if (Array.isArray(response.data)) {
        return response.data
      }
      if (response.data.users && Array.isArray(response.data.users)) {
        return response.data.users
      }
    }

    if (
      response &&
      typeof response === 'object' &&
      !Array.isArray(response) &&
      response.id
    ) {
      return [response]
    }

    if (response && typeof response === 'object' && !Array.isArray(response)) {
      return response
    }

    console.warn('⚠️ Could not extract data from response, returning as-is')
    return response || []
  }

  async getAllUsers(params = {}) {
    try {
      const response = await api.get('/users', params)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getAllUsers error:', error)
      throw error
    }
  }

  async getUsers(params = {}) {
    try {
      console.log('🔄 Fetching users with params:', params)
      const response = await api.get('/users', params)
      console.log('📥 Raw users response:', response)

      const data = this.extractResponseData(response)
      console.log('✅ Extracted users data:', data)

      return Array.isArray(data) ? data : []
    } catch (error) {
      console.error('❌ getUsers error:', error)
      return []
    }
  }

  async getUserById(userId) {
    try {
      const response = await api.get(`/users/${userId}`)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getUserById error:', error)
      throw error
    }
  }

  async createUser(userData) {
    try {
      const response = await api.post('/users', userData)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('createUser error:', error)
      throw error
    }
  }

  async updateUser(userId, userData) {
    try {
      const response = await api.put(`/users/${userId}`, userData)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('updateUser error:', error)
      throw error
    }
  }

  async deleteUser(userId) {
    try {
      const response = await api.delete(`/users/${userId}`)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('deleteUser error:', error)
      throw error
    }
  }

  async changePassword(userId, passwordData) {
    try {
      const response = await api.put(`/users/password/${userId}`, passwordData)
      return response.data || response
    } catch (error) {
      console.error('changePassword error:', error)
      throw error
    }
  }

  async toggleUserStatus(userId) {
    try {
      const response = await api.put(`/users/${userId}/toggle-status`)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('toggleUserStatus error:', error)
      throw error
    }
  }

  async getUsersByDepartment(departmentId) {
    try {
      const response = await api.get(`/departments/${departmentId}/users`)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getUsersByDepartment error:', error)
      throw error
    }
  }

  async getUsersByRole(role) {
    try {
      const response = await api.get('/users', { role })
      return this.extractResponseData(response)
    } catch (error) {
      console.error('getUsersByRole error:', error)
      throw error
    }
  }

  async searchUsers(searchQuery) {
    try {
      const response = await api.get('/users', { search: searchQuery })
      return this.extractResponseData(response)
    } catch (error) {
      console.error('searchUsers error:', error)
      throw error
    }
  }

  async toggleLeaveStatus(userId) {
    try {
      const response = await api.put(`/users/${userId}/toggle-leave`)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('toggleLeaveStatus error:', error)
      throw error
    }
  }

  async uploadAvatar(userId, file) {
    try {
      const formData = new FormData()
      formData.append('avatar', file)
      const response = await api.upload(`/users/${userId}/avatar`, formData)
      return this.extractResponseData(response)
    } catch (error) {
      console.error('uploadAvatar error:', error)
      throw error
    }
  }

  async forgotPassword(email) {
    try {
      const response = await api.post('/users/forgot-password', { email })
      return response.data || response
    } catch (error) {
      console.error('forgotPassword error:', error)
      throw error
    }
  }

  async resetPassword(token, password) {
    try {
      console.log('Sending reset password request with:', { token, password })
      const response = await api.post(`/users/reset-password/${token}`, {
        password,
      })
      return response.data || response
    } catch (error) {
      console.error('resetPassword error:', error)
      throw error
    }
  }

  async findUserByEmployeeId(employeeId) {
    try {
      const response = await api.post('/users/find-by-id', { employeeId })
      return response.data || response
    } catch (error) {
      console.error('findUserByEmployeeId error:', error)
      throw error
    }
  }

  async checkResetToken(token) {
    try {
      const response = await api.get(`/users/check-reset-token/${token}`)
      return response.data || response
    } catch (error) {
      console.error('checkResetToken error:', error)
      throw error
    }
  }
}

export default new UserService()

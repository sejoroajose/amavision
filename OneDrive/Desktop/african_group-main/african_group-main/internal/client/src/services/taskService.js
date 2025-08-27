import api from './api'

class TaskService {
  getCurrentUserId() {
    const authData = JSON.parse(localStorage.getItem('attendance-auth') || '{}')
    if (authData.user?.id) return authData.user.id

    const userCreds = JSON.parse(
      localStorage.getItem('user-credentials') || '{}'
    )
    if (userCreds.user?.id) return userCreds.user.id

    const userId = localStorage.getItem('userId')
    if (userId) return userId

    const token = localStorage.getItem('token')
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        return payload.sub || payload.userId || payload.id
      } catch (e) {
        console.error('Failed to decode token:', e)
      }
    }

    return null
  }

  async createTask(taskData) {
    return api.post('/tasks', taskData)
  }

  async getAllTasks(params = {}) {
    try {
      const queryParams = { ...params }

      if (Array.isArray(params.status)) {
        delete queryParams.status
        params.status.forEach((statusValue, index) => {
          queryParams[`status[${index}]`] = statusValue
        })
      }

      return await api.getTask('/tasks', params)
    } catch (error) {
      console.error('API error in getAllTasks:', error)
      throw error
    }
  }

  async getTaskById(taskId) {
    return api.getTask(`/tasks/${taskId}`)
  }

  async updateTask(taskId, taskData) {
    return api.put(`/tasks/${taskId}`, taskData)
  }

  async deleteTask(taskId) {
    return api.delete(`/tasks/${taskId}`)
  }

  async assignTask(taskId, assigneeData) {
    return api.post(`/tasks/${taskId}/assign`, assigneeData)
  }

  async completeTask(taskId, completionData = {}) {
    return api.put(`/tasks/${taskId}/complete`, completionData)
  }

  async getUserTasks(userId, params = {}) {
    return api.getTask(`/tasks/user/${userId}`, params)
  }

  async getDepartmentTasks(departmentId, params = {}) {
    return api.getTask(`/tasks/department/${departmentId}`, params)
  }

  // FIXED: Use new backend route that gets user from token
  async getCurrentUserTasks(params = {}) {
    try {
      console.log('Getting tasks for current user via token')
      return await api.get('/tasks/current-user', params)
    } catch (error) {
      console.error('Error getting current user tasks:', error)
      throw error
    }
  }

  async updateTaskStatus(taskId, status, notes = '') {
    return api.putTask(`/tasks/${taskId}`, { status, notes })
  }
}

export default new TaskService()

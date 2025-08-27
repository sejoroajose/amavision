import api from './api'

class TrainingService {
  async createTraining(trainingData) {
    return api.post('/training', trainingData)
  }

  async getTrainings(params = {}) {
    return api.get('/training', params)
  }

  async getTrainingById(trainingId) {
    return api.get(`/training/${trainingId}`)
  }

  async updateTraining(trainingId, trainingData) {
    return api.put(`/training/${trainingId}`, trainingData)
  }

  async deleteTraining(trainingId) {
    return api.delete(`/training/${trainingId}`)
  }

  async assignTraining(trainingId, assignData) {
    return api.post(`/training/${trainingId}/assign`, assignData)
  }

  async completeTraining(trainingId, completionData = {}) {
    return api.put(`/training/${trainingId}/complete`, completionData)
  }

  async getStaffTrainings(params = {}) {
    return api.get('/training/staff', params)
  }

  async getStudentTrainings(params = {}) {
    return api.get('/training/student', params)
  }

  async getUserTrainings(userId, params = {}) {
    return api.get(`/training/user/${userId}`, params)
  }

  async updateUserProgress(trainingId, progressData) {
    return api.put(`/training/progress/${trainingId}`, progressData)
  }

  async getCurrentUserTrainings(params = {}) {
    const userId = localStorage.getItem('userId')
    if (!userId) throw new Error('User ID not found')

    return this.getUserTrainings(userId, params)
  }

  async getTrainingCompletion(departmentId = null) {
    const params = {}
    if (departmentId) params.departmentId = departmentId

    return api.get('/training/stats/completion', params)
  }

  async getAvailableTrainings() {
    const userId = localStorage.getItem('userId')
    if (!userId) throw new Error('User ID not found')

    return api.get('/training/available', { userId })
  }
}

export default new TrainingService()

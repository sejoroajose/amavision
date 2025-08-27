import api from './api'

class DepartmentService {
  async getAllDepartments() {
    const response = await api.get('/departments', { include: 'members' })
    return response.data
  }

  async getDepartmentById(departmentId) {
    return api.get(`/departments/${departmentId}`, { include: 'members' })
  }

  async createDepartment(departmentData) {
    return api.post('/departments', departmentData)
  }

  async updateDepartment(departmentId, departmentData) {
    return api.put(`/departments/${departmentId}`, departmentData)
  }

  async deleteDepartment(departmentId) {
    return api.delete(`/departments/${departmentId}`)
  }

  async getDepartmentUsers(departmentId) {
    return api.get(`/departments/${departmentId}/users`)
  }
}

export default new DepartmentService()

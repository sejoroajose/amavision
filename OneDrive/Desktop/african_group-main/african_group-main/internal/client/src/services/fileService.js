import api from './api'

class FileService {
  // Upload a single file
  async uploadFile(file, folderId = null, onProgress = null) {
    const formData = new FormData()
    formData.append('file', file)

    if (folderId) {
      formData.append('folderId', folderId)
    }

    return api.upload('/files', formData, onProgress)
  }

  // Get all files for the logged-in user
  async getFiles() {
    const response = await api.get('/files')
    return response.data
  }

  // Get a specific file by ID
  async getFileById(fileId) {
    const response = await api.get(`/files/${fileId}`)
    return response.data
  }

  // Delete a file by ID
  async deleteFile(fileId) {
    const response = await api.delete(`/files/${fileId}`)
    return response.data
  }

  // Create a new folder
  async createFolder(folderPath, folderName) {
    // Extract parent folder ID if needed
    let parentId = null

    if (folderPath !== '/' && folderPath !== '') {
      try {
        // Get the parent folder first to find its ID
        const foldersResponse = await api.get('/files/folders', {
          params: { folderPath },
        })

        if (foldersResponse.data.data.length > 0) {
          parentId = foldersResponse.data.data[0].id
        }
      } catch (error) {
        console.error('Error finding parent folder:', error)
      }
    }

    const response = await api.post('/files/folders', {
      name: folderName,
      parentId,
    })

    return response.data
  }

  // Get all folders for the logged-in user
  async getFolders() {
    const response = await api.get('/files/folders')
    return response.data
  }

  // Update a folder by ID
  async updateFolder(folderId, folderData) {
    const response = await api.put(`/files/folders/${folderId}`, folderData)
    return response.data
  }

  // Delete a folder by ID
  async deleteFolder(folderId) {
    const response = await api.delete(`/files/folders/${folderId}`)
    return response.data
  }

  // Helper method to get file download URL
  getFileDownloadUrl(fileId) {
    const token = localStorage.getItem('token')
    return `${api.baseUrl}/files/${fileId}/download?token=${token}`
  }

  async shareItem(fileId, email, permission) {
    const response = await api.post(`/files/${fileId}/share`, {
      email,
      permission,
    })
    return response.data
  }

  async getFilesAndFolders(folderPath) {
    try {
      const filesResponse = await api.get('/files', {
        params: { folderPath },
      })

      const foldersResponse = await api.get('/files/folders', {
        params: { folderPath },
      })

      return {
        files: filesResponse.data.data || [],
        folders: foldersResponse.data.data || [],
      }
    } catch (error) {
      console.error('API error:', error)
      throw new Error('Failed to fetch files and folders')
    }
  }
}

export default new FileService()

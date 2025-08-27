import React, { useState, useEffect } from 'react'
import FileExplorer from '../components/drive/FileExplorer'
import FileUploader from '../components/drive/FileUploader'
import FolderView from '../components/drive/FolderView'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Modal from '../components/common/Modal'
import Loading from '../components/common/Loading'
import Notification from '../components/common/Notification'
import useAuth from '../hooks/useAuth'
import fileService from '../services/fileService'
import ErrorBoundary from '../components/ErrorBoundary'

const CompanyDrive = () => {
  const { currentUser } = useAuth() || { currentUser: null }
  const [files, setFiles] = useState([])
  const [folders, setFolders] = useState([])
  const [currentFolder, setCurrentFolder] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [newFolderModalOpen, setNewFolderModalOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        setIsLoading(true)
        const folderPath = currentFolder ? currentFolder.path : '/'
        const { files, folders } = await fileService.getFilesAndFolders(
          folderPath
        )
        setFiles(files)
        setFolders(folders)
        setError(null)
      } catch (err) {
        console.error('Error fetching files:', err)
        setError('Failed to load files. Please try again later.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchFiles()
  }, [currentFolder])

  const handleFolderClick = (folder) => {
    setCurrentFolder(folder)
  }

  const handleBackClick = () => {
    if (!currentFolder || !currentFolder.parentPath) {
      setCurrentFolder(null)
      return
    }

    // Navigate to parent folder
    const parentFolderPath = currentFolder.parentPath
    const parentFolder = {
      path: parentFolderPath,
      parentPath: parentFolderPath.split('/').slice(0, -2).join('/') + '/',
    }

    setCurrentFolder(parentFolder)
  }

  const handleFileUpload = async (fileList) => {
    try {
      setIsLoading(true)
      const folderPath = currentFolder ? currentFolder.path : '/'
      await fileService.uploadFiles(fileList, folderPath)

      // Refresh file list
      const { files: newFiles, folders: newFolders } =
        await fileService.getFilesAndFolders(folderPath)
      setFiles(newFiles)
      setFolders(newFolders)

      setUploadModalOpen(false)
      // Use an object with type and message for Notification
      showNotification('success', 'Files uploaded successfully!')
    } catch (err) {
      console.error('Error uploading files:', err)
      showNotification('error', 'Failed to upload files. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Helper function to show notifications with the right format
  const showNotification = (type, message) => {
    if (typeof Notification === 'function') {
      Notification({ type, message })
    } else {
      console.log(`${type.toUpperCase()}: ${message}`)
    }
  }

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) {
      showNotification('error', 'Folder name cannot be empty')
      return
    }

    try {
      setIsLoading(true)
      const folderPath = currentFolder ? currentFolder.path : '/'
      await fileService.createFolder(folderPath, newFolderName)

      // Refresh folder list
      const { files: newFiles, folders: newFolders } =
        await fileService.getFilesAndFolders(folderPath)
      setFiles(newFiles)
      setFolders(newFolders)

      setNewFolderModalOpen(false)
      setNewFolderName('')
      showNotification('success', 'Folder created successfully!')
    } catch (err) {
      console.error('Error creating folder:', err)
      showNotification('error', 'Failed to create folder. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteFile = async (fileId) => {
    if (window.confirm('Are you sure you want to delete this file?')) {
      try {
        setIsLoading(true)
        await fileService.deleteFile(fileId)

        // Remove file from state
        setFiles(files.filter((file) => file.id !== fileId))
        showNotification('success', 'File deleted successfully!')
      } catch (err) {
        console.error('Error deleting file:', err)
        showNotification('error', 'Failed to delete file. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
  }

  const handleDeleteFolder = async (folderId) => {
    if (
      window.confirm(
        'Are you sure you want to delete this folder and all its contents?'
      )
    ) {
      try {
        setIsLoading(true)
        await fileService.deleteFolder(folderId)

        // Remove folder from state
        setFolders(folders.filter((folder) => folder.id !== folderId))
        showNotification('success', 'Folder deleted successfully!')
      } catch (err) {
        console.error('Error deleting folder:', err)
        showNotification('error', 'Failed to delete folder. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
  }

  // Get user permissions safely
  const getUserPermissions = () => {
    return currentUser?.permissions || { canDelete: false, canShare: false }
  }

  return (
    <ErrorBoundary>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Company Drive</h1>
            <p className="text-gray-500">
              {currentFolder ? currentFolder.path : 'Root Directory'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setUploadModalOpen(true)}
              variant="primary"
              className="!bg-[#98B640]"
            >
              Upload Files
            </Button>
            <Button
              onClick={() => setNewFolderModalOpen(true)}
              variant="secondary"
              icon="folder-plus"
            >
              New Folder
            </Button>
            {currentFolder && (
              <Button
                onClick={handleBackClick}
                variant="outline"
                icon="arrow-left"
              >
                Back
              </Button>
            )}
          </div>
        </div>

        {error && (
          <Card className="mb-6 bg-red-50 border-red-200">
            <p className="text-red-600">{error}</p>
          </Card>
        )}

        {isLoading ? (
          <Loading />
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {folders.length > 0 && (
              <Card>
                <h2 className="font-semibold mb-4">Folders</h2>
                <FolderView
                  folders={folders}
                  onFolderClick={handleFolderClick}
                  onDeleteFolder={handleDeleteFolder}
                  userPermissions={getUserPermissions()}
                />
              </Card>
            )}

            <Card>
              <h2 className="font-semibold mb-4">Files</h2>
              <FileExplorer
                files={files}
                onDeleteFile={handleDeleteFile}
                userPermissions={getUserPermissions()}
              />
            </Card>
          </div>
        )}
      </div>

      {/* Upload Modal */}
      <Modal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Upload Files"
      >
        <FileUploader
          onUpload={handleFileUpload}
          currentPath={currentFolder ? currentFolder.path : '/'}
        />
      </Modal>

      {/* New Folder Modal */}
      <Modal
        isOpen={newFolderModalOpen}
        onClose={() => setNewFolderModalOpen(false)}
        title="Create New Folder"
      >
        <div className="mb-4">
          <label htmlFor="folderName" className="block mb-2">
            Folder Name
          </label>
          <input
            type="text"
            id="folderName"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            className="w-full p-2 border rounded"
            placeholder="Enter folder name"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            onClick={() => setNewFolderModalOpen(false)}
          >
            Cancel
          </Button>
          <Button variant="primary" onClick={handleCreateFolder}>
            Create Folder
          </Button>
        </div>
      </Modal>
    </ErrorBoundary>
  )
}

export default CompanyDrive

import { useState, useRef } from 'react'
import { FaUpload, FaFolder, FaFile, FaTimes } from 'react-icons/fa'
import { motion, AnimatePresence } from 'framer-motion'
import Button from '../common/Button'
import Modal from '../common/Modal'
import Notification from '../common/Notification'
import fileService from '../../services/fileService'

const FileUploader = ({ currentPath, onUploadSuccess }) => {
  const [dragActive, setDragActive] = useState(false)
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [notification, setNotification] = useState(null)

  const fileInputRef = useRef(null)

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files)
    }
  }

  const handleChange = (e) => {
    e.preventDefault()
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files)
    }
  }

  const handleFiles = (fileList) => {
    const newFiles = Array.from(fileList).map((file) => ({
      file,
      id: Math.random().toString(36).substring(2, 15),
      name: file.name,
      size: file.size,
      type: file.type,
      progress: 0,
      error: null,
    }))

    setFiles((prev) => [...prev, ...newFiles])
  }

  const removeFile = (id) => {
    setFiles(files.filter((file) => file.id !== id))
  }

  const uploadFiles = async () => {
    if (files.length === 0) return

    setUploading(true)
    let successCount = 0

    for (let i = 0; i < files.length; i++) {
      const file = files[i]

      try {
        const folderId = currentPath === '/' ? null : currentPath
        await fileService.uploadFile(file.file, folderId, (progressEvent) => {
          const percentage = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          )
          setFiles((prev) =>
            prev.map((f) =>
              f.id === file.id ? { ...f, progress: percentage } : f
            )
          )
        })

        successCount++
        setFiles((prev) =>
          prev.map((f) => (f.id === file.id ? { ...f, progress: 100 } : f))
        )
      } catch (error) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === file.id
              ? { ...f, error: error.message || 'Upload failed' }
              : f
          )
        )
      }

      setProgress(Math.round(((i + 1) * 100) / files.length))
    }

    setUploading(false)

    if (successCount > 0) {
      setNotification({
        type: 'success',
        message: `Successfully uploaded ${successCount} file(s)`,
      })

      setTimeout(() => {
        setFiles([])
        setProgress(0)
        onUploadSuccess()
      }, 2000)
    }
  }

  const createFolder = async () => {
    if (!folderName.trim()) return

    try {
      const parentId = currentPath === '/' ? null : currentPath
      await fileService.createFolder(folderName, parentId)
      setShowModal(false)
      setFolderName('')
      onUploadSuccess()
      setNotification({
        type: 'success',
        message: `Folder "${folderName}" created successfully`,
      })
    } catch (error) {
      setNotification({
        type: 'error',
        message: error.message || 'Failed to create folder',
      })
    }
  }

  return (
    <div className="mb-6">
      <AnimatePresence>
        {notification && (
          <Notification
            type={notification.type}
            message={notification.message}
            onClose={() => setNotification(null)}
          />
        )}
      </AnimatePresence>

      <div className="flex flex-wrap gap-3 mb-4">
        <Button
          onClick={() => fileInputRef.current.click()}
          className="flex items-center !bg-[#98B640]"
        >
          <FaUpload className="mr-2" /> Upload Files
        </Button>

        <Button
          onClick={() => setShowModal(true)}
          variant="outline"
          className="flex items-center"
        >
          <FaFolder className="mr-2" /> New Folder
        </Button>

        {files.length > 0 && (
          <Button onClick={uploadFiles} disabled={uploading} variant="success">
            {uploading ? `Uploading (${progress}%)` : 'Start Upload'}
          </Button>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleChange}
        multiple
        className="hidden"
      />

      <div
        onDragEnter={handleDrag}
        className={`border-2 border-dashed rounded-lg p-6 transition-colors ${
          dragActive
            ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
            : 'border-gray-300 dark:border-gray-700'
        } ${files.length > 0 ? '' : 'mb-6'}`}
      >
        {files.length === 0 ? (
          <div className="text-center">
            <p className="text-gray-500 dark:text-gray-400">
              Drag & drop files here, or click "Upload Files" to select files
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {files.map((file) => (
              <motion.li
                key={file.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center justify-between py-3"
              >
                <div className="flex items-center">
                  <div className="mr-3">
                    {file.type.includes('image') ? (
                      <img
                        src={URL.createObjectURL(file.file)}
                        alt={file.name}
                        className="w-10 h-10 object-cover rounded"
                      />
                    ) : (
                      <FaFile className="w-10 h-10 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium truncate max-w-xs">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    {file.error && (
                      <p className="text-sm text-red-500">{file.error}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center">
                  {file.progress > 0 && file.progress < 100 && (
                    <div className="w-20 bg-gray-200 rounded-full h-2.5 mr-3 dark:bg-gray-700">
                      <div
                        className="bg-green-600 h-2.5 rounded-full"
                        style={{ width: `${file.progress}%` }}
                      ></div>
                    </div>
                  )}

                  {file.progress === 100 && (
                    <span className="text-green-500 mr-3">✓</span>
                  )}

                  <button
                    onClick={() => removeFile(file.id)}
                    className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                  >
                    <FaTimes />
                  </button>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      {dragActive && (
        <div
          className="absolute inset-0 z-50"
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        ></div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create New Folder"
      >
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Folder Name</label>
          <input
            type="text"
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-700"
            placeholder="Enter folder name"
          />
        </div>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => setShowModal(false)}>
            Cancel
          </Button>
          <Button onClick={createFolder} disabled={!folderName.trim()}>
            Create
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default FileUploader

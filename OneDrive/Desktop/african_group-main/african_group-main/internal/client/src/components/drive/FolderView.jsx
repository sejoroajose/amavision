import {
  FaFolder,
  FaFile,
  FaDownload,
  FaTrash,
  FaShareAlt,
  FaEllipsisV,
} from 'react-icons/fa'
import { useState } from 'react'
import { motion } from 'framer-motion'
import Modal from '../common/Modal'
import Button from '../common/Button'
import fileService from '../../services/fileService'

const FolderView = ({
  files,
  view,
  currentPath,
  navigateToFolder,
  selectedItems,
  onSelect,
}) => {
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)
  const [itemToShare, setItemToShare] = useState(null)
  const [shareEmail, setShareEmail] = useState('')
  const [sharePermission, setSharePermission] = useState('view')

  const handleFileAction = (e, file, action) => {
    e.stopPropagation()
    setActiveDropdown(null)

    switch (action) {
      case 'download':
        downloadFile(file)
        break
      case 'delete':
        setItemToDelete(file)
        setShowDeleteModal(true)
        break
      case 'share':
        setItemToShare(file)
        setShowShareModal(true)
        break
      default:
        break
    }
  }

  const downloadFile = async (file) => {
    try {
      const url = fileService.getFileDownloadUrl(file.id)
      const a = document.createElement('a')
      a.href = url
      a.download = file.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const deleteItem = async () => {
    try {
      if (itemToDelete.isFolder) {
        await fileService.deleteFolder(itemToDelete.id)
      } else {
        await fileService.deleteFile(itemToDelete.id)
      }
      window.location.reload()
    } catch (error) {
      console.error('Delete failed:', error)
    } finally {
      setShowDeleteModal(false)
      setItemToDelete(null)
    }
  }

  const shareItem = async () => {
    try {
      await fileService.shareItem(itemToShare.id, shareEmail, sharePermission)
      setShowShareModal(false)
      setItemToShare(null)
      setShareEmail('')
    } catch (error) {
      console.error('Share failed:', error)
    }
  }

  // Helper to format bytes into readable size
  const formatSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // Render grid view
  if (view === 'grid') {
    return (
      <div>
        {files.length === 0 ? (
          <div className="text-center py-10 text-gray-500 dark:text-gray-400">
            This folder is empty
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {files.map((file) => (
              <motion.div
                key={file.id}
                whileHover={{ scale: 1.03 }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`relative p-3 rounded-lg border cursor-pointer hover:shadow-md ${
                  selectedItems.some((item) => item.id === file.id)
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                    : 'border-gray-200 dark:border-gray-700'
                }`}
                onClick={() => {
                  if (file.isFolder) {
                    navigateToFolder(
                      `${currentPath}${currentPath.endsWith('/') ? '' : '/'}${
                        file.name
                      }`
                    )
                  } else {
                    onSelect(file)
                  }
                }}
              >
                <div className="absolute top-2 right-2 z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveDropdown(
                        activeDropdown === file.id ? null : file.id
                      )
                    }}
                    className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <FaEllipsisV />
                  </button>

                  {activeDropdown === file.id && (
                    <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-gray-800 rounded-md shadow-lg z-10 border border-gray-200 dark:border-gray-700">
                      <ul className="py-1">
                        {!file.isFolder && (
                          <li>
                            <button
                              onClick={(e) =>
                                handleFileAction(e, file, 'download')
                              }
                              className="flex items-center px-4 py-2 text-sm w-full text-left hover:bg-gray-100 dark:hover:bg-gray-700"
                            >
                              <FaDownload className="mr-2" /> Download
                            </button>
                          </li>
                        )}
                        <li>
                          <button
                            onClick={(e) => handleFileAction(e, file, 'share')}
                            className="flex items-center px-4 py-2 text-sm w-full text-left hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            <FaShareAlt className="mr-2" /> Share
                          </button>
                        </li>
                        <li>
                          <button
                            onClick={(e) => handleFileAction(e, file, 'delete')}
                            className="flex items-center px-4 py-2 text-sm w-full text-left text-red-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            <FaTrash className="mr-2" /> Delete
                          </button>
                        </li>
                      </ul>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center">
                  {file.isFolder ? (
                    <FaFolder className="text-4xl text-green-500 mb-2" />
                  ) : file.type?.includes('image') ? (
                    <div className="h-16 w-16 mb-2 bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden rounded">
                      <img
                        src={file.thumbnail || '/placeholder.png'}
                        alt={file.name}
                        className="object-cover h-full w-full"
                      />
                    </div>
                  ) : (
                    <FaFile className="text-4xl text-gray-400 mb-2" />
                  )}

                  <p
                    className="text-sm font-medium text-center truncate w-full"
                    title={file.name}
                  >
                    {file.name}
                  </p>

                  {!file.isFolder && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {formatSize(file.size)}
                    </p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={showDeleteModal}
          onClose={() => setShowDeleteModal(false)}
          title="Confirm Delete"
        >
          <p className="mb-4">
            Are you sure you want to delete "{itemToDelete?.name}"? This action
            cannot be undone.
          </p>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={deleteItem}>
              Delete
            </Button>
          </div>
        </Modal>

        {/* Share Modal */}
        <Modal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          title="Share"
        >
          <div className="mb-4">
            <p className="mb-2">Share "{itemToShare?.name}" with:</p>
            <input
              type="email"
              placeholder="Enter email address"
              value={shareEmail}
              onChange={(e) => setShareEmail(e.target.value)}
              className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-700"
            />
          </div>

          <div className="mb-4">
            <label className="block mb-2">Permission:</label>
            <select
              value={sharePermission}
              onChange={(e) => setSharePermission(e.target.value)}
              className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-700"
            >
              <option value="view">View only</option>
              <option value="edit">Edit</option>
              <option value="full">Full control</option>
            </select>
          </div>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setShowShareModal(false)}>
              Cancel
            </Button>
            <Button onClick={shareItem} disabled={!shareEmail.trim()}>
              Share
            </Button>
          </div>
        </Modal>
      </div>
    )
  }

  // Render list view
  return (
    <div>
      {files.length === 0 ? (
        <div className="text-center py-10 text-gray-500 dark:text-gray-400">
          This folder is empty
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead>
              <tr>
                <th className="py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Modified
                </th>
                <th className="py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Size
                </th>
                <th className="py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {files.map((file) => (
                <tr
                  key={file.id}
                  className={`hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer ${
                    selectedItems.some((item) => item.id === file.id)
                      ? 'bg-green-50 dark:bg-green-900/20'
                      : ''
                  }`}
                  onClick={() => {
                    if (file.isFolder) {
                      navigateToFolder(
                        `${currentPath}${currentPath.endsWith('/') ? '' : '/'}${
                          file.name
                        }`
                      )
                    } else {
                      onSelect(file)
                    }
                  }}
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center">
                      {file.isFolder ? (
                        <FaFolder className="text-green-500 mr-3" />
                      ) : file.type?.includes('image') ? (
                        <div className="h-8 w-8 mr-3 bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden rounded">
                          <img
                            src={file.thumbnail || '/placeholder.png'}
                            alt={file.name}
                            className="object-cover h-full w-full"
                          />
                        </div>
                      ) : (
                        <FaFile className="text-gray-400 mr-3" />
                      )}
                      <span className="font-medium">{file.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-500 dark:text-gray-400">
                    {new Date(file.modifiedAt).toLocaleDateString()}
                  </td>
                  <td className="py-4 px-6 text-sm text-gray-500 dark:text-gray-400">
                    {file.isFolder ? '--' : formatSize(file.size)}
                  </td>
                  <td className="py-4 px-6 text-sm">
                    <div className="flex space-x-2">
                      {!file.isFolder && (
                        <button
                          onClick={(e) => handleFileAction(e, file, 'download')}
                          className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                        >
                          <FaDownload />
                        </button>
                      )}
                      <button
                        onClick={(e) => handleFileAction(e, file, 'share')}
                        className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                      >
                        <FaShareAlt />
                      </button>
                      <button
                        onClick={(e) => handleFileAction(e, file, 'delete')}
                        className="text-red-500 hover:text-red-700 dark:hover:text-red-400"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Confirm Delete"
      >
        <p className="mb-4">
          Are you sure you want to delete "{itemToDelete?.name}"? This action
          cannot be undone.
        </p>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={deleteItem}>
            Delete
          </Button>
        </div>
      </Modal>

      {/* Share Modal */}
      <Modal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Share"
      >
        <div className="mb-4">
          <p className="mb-2">Share "{itemToShare?.name}" with:</p>
          <input
            type="email"
            placeholder="Enter email address"
            value={shareEmail}
            onChange={(e) => setShareEmail(e.target.value)}
            className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-700"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-2">Permission:</label>
          <select
            value={sharePermission}
            onChange={(e) => setSharePermission(e.target.value)}
            className="w-full p-2 border rounded-md dark:bg-gray-800 dark:border-gray-700"
          >
            <option value="view">View only</option>
            <option value="edit">Edit</option>
            <option value="full">Full control</option>
          </select>
        </div>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => setShowShareModal(false)}>
            Cancel
          </Button>
          <Button onClick={shareItem} disabled={!shareEmail.trim()}>
            Share
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export default FolderView

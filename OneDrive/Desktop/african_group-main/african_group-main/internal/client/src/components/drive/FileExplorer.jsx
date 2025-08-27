import { useState, useEffect, useCallback } from 'react'
import { FaFolder, FaFile, FaArrowLeft, FaSearch, FaSort } from 'react-icons/fa'
import { motion } from 'framer-motion'
import FolderView from './FolderView'
import FileUploader from './FileUploader'
import Card from '../common/Card'
import Loading from '../common/Loading'
import fileService from '../../services/fileService'

const FileExplorer = () => {
  const [currentPath, setCurrentPath] = useState('/')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('name') 
  const [sortDirection, setSortDirection] = useState('asc')
  const [view, setView] = useState('grid') 
  const [selectedItems, setSelectedItems] = useState([])

  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)


  const fetchFiles = useCallback(async () => {
    try {
      setLoading(true)
      const { files, folders } = await fileService.getFilesAndFolders(
        currentPath
      )
      setFiles(files) 
      setError(null)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [currentPath, sortBy, sortDirection])

  const refetch = fetchFiles

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles])

  const navigateToFolder = (folderPath) => {
    setCurrentPath(folderPath)
    setSelectedItems([])
  }

  const navigateUp = () => {
    if (currentPath === '/') return
    const pathParts = currentPath.split('/').filter(Boolean)
    pathParts.pop()
    setCurrentPath('/' + pathParts.join('/'))
    setSelectedItems([])
  }

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setSortDirection('asc')
    }
  }

  const handleSelect = (item) => {
    if (selectedItems.some((selected) => selected.id === item.id)) {
      setSelectedItems(
        selectedItems.filter((selected) => selected.id !== item.id)
      )
    } else {
      setSelectedItems([...selectedItems, item])
    }
  }

  const handleFileUploadSuccess = () => {
    refetch()
  }

  const filteredFiles = files?.filter((file) =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) return <Loading />
  if (error)
    return (
      <div className="text-red-500">Error loading files: {error.message}</div>
    )

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="h-full"
    >
      <Card className="h-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <button
              onClick={navigateUp}
              disabled={currentPath === '/'}
              className={`p-2 rounded-full ${
                currentPath === '/'
                  ? 'text-gray-400'
                  : 'hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              <FaArrowLeft />
            </button>
            <h2 className="text-xl font-semibold ml-2">
              {currentPath === '/' ? 'Company Drive' : `/${currentPath}`}
            </h2>
          </div>

          <div className="flex items-center space-x-2">
            <div className="relative">
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search files..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="!pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
              />
            </div>

            <select
              value={view}
              onChange={(e) => setView(e.target.value)}
              className="p-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            >
              <option value="grid">Grid</option>
              <option value="list">List</option>
            </select>

            <button
              onClick={() => toggleSort('name')}
              className="p-2 flex items-center rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            >
              <FaSort className="mr-1" />
              {sortBy === 'name'
                ? sortDirection === 'asc'
                  ? 'A-Z'
                  : 'Z-A'
                : 'Name'}
            </button>

            <button
              onClick={() => toggleSort('date')}
              className="p-2 flex items-center rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            >
              <FaSort className="mr-1" />
              {sortBy === 'date'
                ? sortDirection === 'asc'
                  ? 'Oldest'
                  : 'Newest'
                : 'Date'}
            </button>

            <button
              onClick={() => toggleSort('size')}
              className="p-2 flex items-center rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
            >
              <FaSort className="mr-1" />
              {sortBy === 'size'
                ? sortDirection === 'asc'
                  ? 'Smallest'
                  : 'Largest'
                : 'Size'}
            </button>
          </div>
        </div>

        <FileUploader
          currentPath={currentPath}
          onUploadSuccess={handleFileUploadSuccess}
        />

        <FolderView
          files={filteredFiles || []}
          view={view}
          currentPath={currentPath}
          navigateToFolder={navigateToFolder}
          selectedItems={selectedItems}
          onSelect={handleSelect}
        />
      </Card>
    </motion.div>
  )
}

export default FileExplorer

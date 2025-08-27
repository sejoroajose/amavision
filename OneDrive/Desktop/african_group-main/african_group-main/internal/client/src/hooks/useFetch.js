import { useState, useEffect, useCallback } from 'react'

const useFetch = (initialUrl = null, initialOptions = {}) => {
  const [url, setUrl] = useState(initialUrl)
  const [options, setOptions] = useState(initialOptions)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [status, setStatus] = useState(null)

  const fetchData = useCallback(
    async (fetchUrl = url, fetchOptions = options) => {
      if (!fetchUrl) return

      setLoading(true)
      setError(null)

      try {
        // Get token from localStorage for authentication
        const token = localStorage.getItem('token')

        // Prepare headers with authentication if token exists
        const headers = {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
          ...(fetchOptions.headers || {}),
        }

        // Merge with provided options
        const mergedOptions = {
          ...fetchOptions,
          headers,
        }

        const response = await fetch(fetchUrl, mergedOptions)
        setStatus(response.status)

        if (!response.ok) {
          // Try to parse error message from response
          let errorData
          try {
            errorData = await response.json()
          } catch (e) {
            throw new Error(`HTTP Error: ${response.status}`)
          }

          // Handle specific error cases
          if (response.status === 401) {
            // Token might be expired, clear it
            localStorage.removeItem('token')
          }

          throw new Error(errorData.message || `HTTP Error: ${response.status}`)
        }

        // Check if response is empty
        const contentType = response.headers.get('content-type')
        if (contentType && contentType.includes('application/json')) {
          const jsonData = await response.json()
          setData(jsonData)
          return jsonData
        } else {
          const textData = await response.text()
          setData(textData)
          return textData
        }
      } catch (err) {
        setError(err.message || 'An unknown error occurred')
        throw err
      } finally {
        setLoading(false)
      }
    },
    [url, options]
  )

  // Fetch data when URL or options change
  useEffect(() => {
    if (url) {
      fetchData()
    }
  }, [url, fetchData])

  // Function to manually trigger fetch with new URL and/or options
  const refetch = useCallback(
    (newUrl = url, newOptions = options) => {
      return fetchData(newUrl, newOptions)
    },
    [url, options, fetchData]
  )

  // Function to update URL and options
  const updateRequest = useCallback(
    (newUrl = url, newOptions = options) => {
      setUrl(newUrl)
      setOptions(newOptions)
    },
    [url, options]
  )

  return {
    data,
    loading,
    error,
    status,
    refetch,
    updateRequest,
    setData,
  }
}

export default useFetch

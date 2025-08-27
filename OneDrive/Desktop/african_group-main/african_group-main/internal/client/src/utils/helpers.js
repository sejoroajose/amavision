// utils/helpers.js

/**
 * Formats a date string into a more readable format
 * @param {string|Date} dateString - Date to format
 * @param {object} options - Formatting options
 * @returns {string} Formatted date string
 */
export const formatDate = (dateString, options = {}) => {
  if (!dateString) return 'N/A'

  const date = new Date(dateString)
  if (isNaN(date.getTime())) return 'Invalid Date'

  const defaultOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...options,
  }

  return date.toLocaleDateString(undefined, defaultOptions)
}

/**
 * Exports data to a CSV file and triggers download
 * @param {Array} data - Array of objects to export
 * @param {string} filename - Name for the downloaded file (without extension)
 */
export const exportToCSV = (data, filename) => {
  if (!data || !data.length) {
    console.error('No data to export')
    return
  }

  // Get headers from first data object
  const headers = Object.keys(data[0])

  // Create CSV rows
  const csvRows = [
    // Header row
    headers.join(','),

    // Data rows
    ...data.map((row) =>
      headers
        .map((header) => {
          // Escape values that contain commas, quotes, etc.
          const cellValue = row[header] !== undefined ? String(row[header]) : ''
          const escapedValue = cellValue.replace(/"/g, '""')

          // Enclose in quotes if value contains comma, newline or quotes
          return /[",\n\r]/.test(escapedValue)
            ? `"${escapedValue}"`
            : escapedValue
        })
        .join(',')
    ),
  ].join('\n')

  // Create download link
  const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  // Set link properties
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}.csv`)
  link.style.visibility = 'hidden'

  // Add to DOM, trigger download and clean up
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

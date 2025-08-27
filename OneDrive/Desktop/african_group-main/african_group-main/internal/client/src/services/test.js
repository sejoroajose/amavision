// Try this in your browser console to test
const api = window.yourApiInstance || {
  put: async (url, data) => {
    const token = localStorage.getItem('token')
    const response = await fetch(`http://localhost:3000/api${url}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    })
    console.log('Status:', response.status)
    return response.json().catch((e) => response.text())
  },
}

// Test with minimal data - just update the status
api
  .put('/tasks/36', { status: 'in_progress' })
  .then((data) => console.log('Success:', data))
  .catch((err) => console.error('Error:', err))

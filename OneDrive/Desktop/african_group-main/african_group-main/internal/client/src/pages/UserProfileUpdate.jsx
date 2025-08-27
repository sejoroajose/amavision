import React, { useState, useEffect } from 'react'
import useAuth from '../hooks/useAuth'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'
import Notification from '../components/common/Notification'
import Avatar from '../components/common/Avatar'
import userService from '../services/userService'
import departmentService from '../services/departmentService'

const UserProfileUpdate = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [departments, setDepartments] = useState([])
  const [notification, setNotification] = useState({
    show: false,
    message: '',
    type: '',
  })
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullName: '',
    departmentId: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        const [userResponse, departmentsResponse] = await Promise.all([
          userService.getCurrentUser(),
          departmentService.getAllDepartments(),
        ])

        const userData = userResponse.data || {}
        const departmentsData = departmentsResponse.data || []

        setFormData({
          username: userData.username || '',
          email: userData.email || '',
          fullName: userData.fullName || '',
          departmentId: userData.departmentId || '',
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        })

        setDepartments(Array.isArray(departmentsData) ? departmentsData : [])
      } catch (error) {
        console.error('Error fetching user data:', error)
        showNotification('Failed to load your profile data', 'error')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData({
      ...formData,
      [name]: value,
    })
  }

  const showNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type })
    setTimeout(() => {
      setNotification({ show: false, message: '', type: '' })
    }, 3000)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (formData.newPassword) {
      if (!formData.currentPassword) {
        showNotification(
          'Current password is required to set a new password',
          'error'
        )
        return
      }

      if (formData.newPassword !== formData.confirmPassword) {
        showNotification('New password and confirmation do not match', 'error')
        return
      }

      if (formData.newPassword.length < 8) {
        showNotification(
          'New password must be at least 8 characters long',
          'error'
        )
        return
      }
    }

    try {
      setLoading(true)

      const updateData = {
        fullName: formData.fullName,
        email: formData.email,
        username: formData.username,
        departmentId: formData.departmentId,
      }

      if (formData.newPassword) {
        updateData.currentPassword = formData.currentPassword
        updateData.newPassword = formData.newPassword
      }

      await userService.updateCurrentUser(updateData)

      showNotification('Profile updated successfully')

      setFormData({
        ...formData,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })
    } catch (error) {
      console.error('Error updating profile:', error)
      const errorMessage =
        error.response?.data?.message || 'Failed to update profile'
      showNotification(errorMessage, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6">
      {notification.show && (
        <Notification type={notification.type} message={notification.message} />
      )}

      <div className="mb-6">
        <h1 className="text-2xl font-bold">Update Your Profile</h1>
        <p className="text-gray-600">
          Update your personal information and password
        </p>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4">
                Profile Information
              </h2>
              <form onSubmit={handleSubmit}>
                <div className="flex items-center mb-6">
                  <Avatar
                    src={user?.avatar}
                    name={formData.fullName || user?.fullName}
                    size="large"
                  />
                  <div className="ml-4">
                    <p className="text-sm text-gray-500">
                      Your profile picture is automatically generated based on
                      your name.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      className="w-full p-2 border rounded"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Username
                      </label>
                      <input
                        type="text"
                        name="username"
                        value={formData.username}
                        onChange={handleInputChange}
                        className="w-full p-2 border rounded"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full p-2 border rounded"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Department
                    </label>
                    <select
                      name="departmentId"
                      value={formData.departmentId}
                      onChange={handleInputChange}
                      className="w-full p-2 border rounded"
                    >
                      <option value="">Select Department</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-4">
                    <Button type="submit">Save Profile Information</Button>
                  </div>
                </div>
              </form>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h2 className="text-xl font-semibold mb-4">Update Password</h2>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Current Password
                    </label>
                    <input
                      type="password"
                      name="currentPassword"
                      value={formData.currentPassword}
                      onChange={handleInputChange}
                      className="w-full p-2 border rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      New Password
                    </label>
                    <input
                      type="password"
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      className="w-full p-2 border rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      className="w-full p-2 border rounded"
                    />
                  </div>

                  <div className="pt-4">
                    <Button type="submit">Update Password</Button>
                  </div>
                </div>
              </form>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

export default UserProfileUpdate

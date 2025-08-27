import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Camera, Save, RefreshCw } from 'lucide-react'
import userService from '../../src/services/userService'
import { useToast } from '../components/common/Toast'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'
import useAuth from '../hooks/useAuth'

const UserProfile = () => {
  const { id } = useParams()
  const { user: currentUser, refreshUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const userId = id || currentUser?.id
  const isOwnProfile = currentUser?.id === parseInt(userId)
  const isAdmin =
    currentUser?.role === 'admin' || currentUser?.role === 'superadmin'

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    employeeId: '',
    departmentId: null,
  })
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [passwordError, setPasswordError] = useState('')
  const [departments, setDepartments] = useState([])
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [avatarFile, setAvatarFile] = useState(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        const userResponse = await userService.getUserById(userId)
        setUser(userResponse.data)
        setFormData({
          username: userResponse.data.username,
          fullName: userResponse.data.fullName,
          email: userResponse.data.email,
          employeeId: userResponse.data.employeeId || '',
          departmentId: userResponse.data.departmentId,
        })
        setAvatarPreview(userResponse.data.avatar)

        if (isAdmin) {
          const departmentService = (
            await import('../services/departmentService')
          ).default
          const deptResponse = await departmentService.getAllDepartments()
          setDepartments(
            Array.isArray(deptResponse.data) ? deptResponse.data : []
          )
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error)
        if (typeof toast === 'function') {
          toast.error('Error fetching profile data')
        }
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [userId, isAdmin, toast])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const handlePasswordChange = (e) => {
    setPassword({
      ...password,
      [e.target.name]: e.target.value,
    })
  }

  const handleAvatarClick = () => {
    fileInputRef.current.click()
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (file.size > 5000000) {
      toast.error('Avatar image must be less than 5MB')
      return
    }

    if (!file.type.match('image.*')) {
      toast.error('Please select an image file', 'error')
      return
    }

    setAvatarFile(file)

    const reader = new FileReader()
    reader.onload = (e) => {
      setAvatarPreview(e.target.result)
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      let avatarUrl = user.avatar

      if (avatarFile) {
        try {
          const uploadResponse = await userService.uploadAvatar(
            userId,
            avatarFile
          )
          avatarUrl = uploadResponse.data.avatar
        } catch (uploadError) {
          console.error('Avatar upload failed:', uploadError)
        }
      }

      const userData = {
        ...formData,
        avatar: avatarUrl,
      }

      await userService.updateUser(userId, userData)

      if (isOwnProfile && typeof refreshUser === 'function') {
        await refreshUser()
      }

      toast.success('Profile updated successfully')
    } catch (error) {
      console.error('Failed to update profile:', error)
      toast.error(error.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    setPasswordError('')

    if (password.newPassword !== password.confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    if (password.newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters')
      return
    }

    setSaving(true)

    try {
      await userService.changePassword(userId, {
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      })

      setPassword({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })

      toast.error('Password changed successfully', 'success')
    } catch (error) {
      console.error('Failed to change password:', error)
      setPasswordError(
        error.response?.data?.message || 'Failed to change password'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loading size="lg" />
      </div>
    )
  }

  if (!user && !loading) {
    return (
      <div className="text-center p-8">
        <h2 className="text-2xl font-bold mb-4">User not found</h2>
        <Button onClick={() => navigate(-1)}>Go Back</Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">
        {isOwnProfile ? 'My Profile' : `User Profile: ${user.fullName}`}
      </h1>

      <Card className="mb-8">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 p-6">
          <div className="flex flex-col items-center">
            <div
              className="relative w-32 h-32 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-4xl overflow-hidden cursor-pointer"
              onClick={handleAvatarClick}
            >
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                user.fullName.charAt(0)
              )}
              <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                <Camera className="text-white" size={24} />
              </div>
            </div>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden"
              accept="image/*"
            />
            <p className="text-sm text-[var(--text-muted)] mt-2">
              Click to change avatar
            </p>
          </div>

          {/* Basic Info */}
          <div className="flex-1 text-left">
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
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
                    onChange={handleChange}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Employee ID
                  </label>
                  <input
                    type="text"
                    name="employeeId"
                    value={formData.employeeId}
                    onChange={handleChange}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    placeholder="AFG-X000"
                    disabled
                  />
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Department
                    </label>
                    <select
                      name="departmentId"
                      value={formData.departmentId || ''}
                      onChange={handleChange}
                      className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    >
                      <option value="">-- Select Department --</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {!isAdmin && (
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={user.Department?.name || 'Not Assigned'}
                      className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                      disabled
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-1">Role</label>
                  <input
                    type="text"
                    value={
                      user.role.charAt(0).toUpperCase() + user.role.slice(1)
                    }
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    disabled
                  />
                </div>

                <div className="md:col-span-2">
                  <div className="flex justify-end gap-2 mt-4">
                    <Button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2"
                    >
                      {saving ? <Loading size="sm" /> : <Save size={18} />}
                      Save Changes
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </Card>

      {/* Change Password Card */}
      {isOwnProfile && (
        <Card className="mb-8">
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-4">Change Password</h2>
            <form onSubmit={handlePasswordSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    name="currentPassword"
                    value={password.currentPassword}
                    onChange={handlePasswordChange}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    name="newPassword"
                    value={password.newPassword}
                    onChange={handlePasswordChange}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={password.confirmPassword}
                    onChange={handlePasswordChange}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    required
                  />
                </div>

                {passwordError && (
                  <div className="md:col-span-2 text-[var(--status-danger-text)]">
                    {passwordError}
                  </div>
                )}

                <div className="md:col-span-2">
                  <div className="flex justify-end gap-2 mt-4">
                    <Button
                      type="submit"
                      variant="secondary"
                      disabled={saving}
                      className="flex items-center gap-2"
                    >
                      {saving ? <Loading size="sm" /> : <RefreshCw size={18} />}
                      Change Password
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </Card>
      )}

      {/* Account Status Information */}
      <Card>
        <div className="p-6 text-left">
          <h2 className="text-xl font-semibold mb-4">Account Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Account Status
              </label>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-3 h-3 rounded-full ${
                    user.isActive
                      ? 'bg-[var(--status-success-bg)]'
                      : 'bg-[var(--status-danger-bg)]'
                  }`}
                ></span>
                <span>{user.isActive ? 'Active' : 'Inactive'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Leave Status
              </label>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block w-3 h-3 rounded-full ${
                    user.leaveStatus
                      ? 'bg-[var(--status-warning-bg)]'
                      : 'bg-[var(--status-success-bg)]'
                  }`}
                ></span>
                <span>{user.leaveStatus ? 'On Leave' : 'Available'}</span>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

export default UserProfile

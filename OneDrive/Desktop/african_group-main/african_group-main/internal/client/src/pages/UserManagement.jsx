import React, { useState, useEffect } from 'react'
import useAuth from '../hooks/useAuth'
import userService from '../services/userService'
import departmentService from '../services/departmentService'
import holidayService from '../services/holidayService'
import { useToast } from '../components/common/Toast' 

const UserManagement = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [filteredUsers, setFilteredUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    fullName: '',
    role: 'employee',
    departmentId: '',
    isActive: true,
    employeeId: '',
    leaveStatus: false,
  })
  const [isEditing, setIsEditing] = useState(false)
  const [sendWelcomeEmail, setSendWelcomeEmail] = useState(true)
  const [viewMode, setViewMode] = useState('table') 

  const [holidays, setHolidays] = useState([])
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false)
  const [selectedHoliday, setSelectedHoliday] = useState(null)
  const [holidayFormData, setHolidayFormData] = useState({
    name: '',
    date: '',
    description: '',
  })
  const [isEditingHoliday, setIsEditingHoliday] = useState(false)

  const toast = useToast()

  const isAdmin = user?.role === 'admin' || user?.role === 'hr'

  useEffect(() => {
    const fetchData = async () => {
      if (!isAdmin) return
  
      try {
        setLoading(true)
        const usersResponse = await userService.getAllUsers()
        const departmentsResponse = await departmentService.getAllDepartments()
        const holidaysResponse = await holidayService.getAllHolidays()
  
        const usersData = usersResponse || []
        const departmentsData = departmentsResponse || []
        const holidaysData = holidaysResponse || []
  
        setUsers(Array.isArray(usersData) ? usersData : [])
        setFilteredUsers(Array.isArray(usersData) ? usersData : [])
        setDepartments(Array.isArray(departmentsData) ? departmentsData : [])
        setHolidays(Array.isArray(holidaysData) ? holidaysData : [])
      } catch (error) {
        console.error('Error fetching user management data:', error)
        toast.error('Failed to load data')
        setUsers([])
        setFilteredUsers([])
        setDepartments([])
        setHolidays([])
      } finally {
        setLoading(false)
      }
    }
  
    fetchData()
  }, [isAdmin])

  
  useEffect(() => {
    if (!Array.isArray(users)) {
      setFilteredUsers([])
      return
    }

    let result = [...users]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (user) =>
          user.fullName?.toLowerCase().includes(query) ||
          user.email?.toLowerCase().includes(query) ||
          user.username?.toLowerCase().includes(query)
      )
    }

    if (departmentFilter !== 'all') {
      result = result.filter((user) => user.departmentId === departmentFilter)
    }

    setFilteredUsers(result)
  }, [searchQuery, departmentFilter, users])

  useEffect(() => {
    const checkScreenSize = () => {
      if (window.innerWidth < 768) {
        setViewMode('card')
      } else {
        setViewMode('table')
      }
    }

    // Check initially
    checkScreenSize()

    // Add event listener
    window.addEventListener('resize', checkScreenSize)

    // Cleanup
    return () => window.removeEventListener('resize', checkScreenSize)
  }, [])

  const handleSearchChange = (e) => setSearchQuery(e.target.value)

  const handleDepartmentFilterChange = (e) =>
    setDepartmentFilter(e.target.value)

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    })
  }

  const resetForm = () => {
    setFormData({
      username: '',
      email: '',
      fullName: '',
      role: 'employee',
      departmentId: '',
      isActive: true,
      employeeId: '',
      leaveStatus: false,
    })
    setSendWelcomeEmail(true)
    setIsEditing(false)
  }

  const openAddUserModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const openEditUserModal = (user) => {
    setSelectedUser(user)
    setFormData({
      username: user.username || '',
      email: user.email || '',
      fullName: user.fullName || '',
      role: user.role || 'employee',
      departmentId: user.departmentId || '',
      isActive: user.isActive !== undefined ? user.isActive : true,
      employeeId: user.employeeId || '',
      leaveStatus: user.leaveStatus !== undefined ? user.leaveStatus : false,
    })
    setSendWelcomeEmail(false)
    setIsEditing(true)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    resetForm()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      if (isEditing && selectedUser) {
        const response = await userService.updateUser(selectedUser.id, formData)
        setUsers(
          users.map((u) =>
            u.id === selectedUser.id ? { ...u, ...response.data } : u
          )
        )
        toast.success(`User ${formData.fullName} updated successfully`)
      } else {
        const userData = {
          ...formData,
          password: Math.random().toString(36).substring(2, 10),
          sendWelcomeEmail,
        }
        const response = await userService.createUser(userData)
        setUsers([...users, response.data])
        toast.success(
          `User ${formData.fullName} created successfully${
            sendWelcomeEmail ? ' and welcome email sent' : ''
          }`
        )
      }
      closeModal()
    } catch (error) {
      console.error('Error saving user:', error)
      toast.error('Failed to save user data')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleUserStatus = async (userId, currentStatus) => {
    try {
      setLoading(true)
      const response = await userService.toggleUserStatus(userId)
      setUsers(users.map((u) => (u.id === userId ? response.data : u)))
      toast.success(`User status updated successfully`)
    } catch (error) {
      console.error('Error updating user status:', error)
      toast.error('Failed to update user status')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleLeaveStatus = async (userId) => {
    try {
      setLoading(true)
      const response = await userService.toggleLeaveStatus(userId)
      setUsers(users.map((u) => (u.id === userId ? response.data : u)))
      toast.success(`User leave status updated successfully`)
    } catch (error) {
      console.error('Error updating user leave status:', error)
      toast.error('Failed to update leave status')
    } finally {
      setLoading(false)
    }
  }

  const resetHolidayForm = () => {
    setHolidayFormData({
      name: '',
      date: '',
      description: '',
    })
    setIsEditingHoliday(false)
  }

  const openAddHolidayModal = () => {
    resetHolidayForm()
    setIsHolidayModalOpen(true)
  }

  const openEditHolidayModal = (holiday) => {
    setSelectedHoliday(holiday)
    setHolidayFormData({
      name: holiday.name || '',
      date: holiday.date
        ? new Date(holiday.date).toISOString().split('T')[0]
        : '',
      description: holiday.description || '',
    })
    setIsEditingHoliday(true)
    setIsHolidayModalOpen(true)
  }

  const closeHolidayModal = () => {
    setIsHolidayModalOpen(false)
    resetHolidayForm()
  }

  const handleHolidayInputChange = (e) => {
    const { name, value } = e.target
    setHolidayFormData({
      ...holidayFormData,
      [name]: value,
    })
  }

  const handleHolidaySubmit = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      if (isEditingHoliday && selectedHoliday) {
        const response = await holidayService.updateHoliday(
          selectedHoliday.id,
          holidayFormData
        )
        setHolidays(
          holidays.map((h) =>
            h.id === selectedHoliday.id ? { ...h, ...response } : h
          )
        )
        toast.success(`Holiday ${holidayFormData.name} updated successfully`)
      } else {
        const response = await holidayService.addHoliday(holidayFormData)
        setHolidays([...holidays, response])
        toast.success(`Holiday ${holidayFormData.name} added successfully`)
      }
      closeHolidayModal()
    } catch (error) {
      console.error('Error saving holiday:', error)
      toast.error('Failed to save holiday data')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteHoliday = async (id) => {
    if (!window.confirm('Are you sure you want to delete this holiday?')) return

    try {
      setLoading(true)
      await holidayService.deleteHoliday(id)
      setHolidays(holidays.filter((h) => h.id !== id))
      toast.success('Holiday deleted successfully')
    } catch (error) {
      console.error('Error deleting holiday:', error)
      toast.error('Failed to delete holiday')
    } finally {
      setLoading(false)
    }
  }

  const toggleViewMode = () => {
    setViewMode(viewMode === 'table' ? 'card' : 'table')
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] p-4 md:p-6">
        <div className="p-4 md:p-6 rounded-lg shadow-md bg-[var(--bg-secondary)]">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p>You don't have permission to view this page.</p>
          </div>
        </div>
      </div>
    )
  }

  // Card view for mobile display
  const renderUserCards = () => {
    if (filteredUsers.length === 0) {
      return (
        <div className="px-4 py-12 text-center">
          <div className="flex flex-col items-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-12 w-12 text-[var(--text-muted)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <p className="mt-4 text-lg font-medium">No users found</p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              {searchQuery || departmentFilter !== 'all'
                ? 'Try adjusting your search or filter criteria'
                : 'Add your first user to get started'}
            </p>
          </div>
        </div>
      )
    }

    return (
      <div className="grid grid-cols-1 gap-4">
        {filteredUsers.map((user) => {
          const department = departments.find((d) => d.id === user.departmentId)
          return (
            <div
              key={user.id}
              className="bg-[var(--bg-tertiary)] rounded-lg p-4 shadow-sm"
            >
              <div className="flex items-start text-left gap-3">
                <div
                  className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center ${
                    user.isActive
                      ? 'bg-[var(--status-success-bg)]'
                      : 'bg-[var(--status-error-bg)]'
                  }`}
                >
                  {user.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.fullName}
                      className="h-10 w-10 rounded-full"
                    />
                  ) : (
                    <span className="text-base font-medium text-[var(--text-on-dark)]">
                      {user.fullName?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm truncate">
                    {user.fullName}
                  </h4>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {user.email}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    @{user.username}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1">
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${
                        department
                          ? 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                          : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)]'
                      }`}
                    >
                      {department?.name || 'Unassigned'}
                    </span>

                    <span
                      className={`px-1.5 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        user.isActive
                          ? 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                          : 'bg-[var(--status-error-bg)] text-[var(--status-error-text)]'
                      }`}
                    >
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>

                    <span
                      className={`px-1.5 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        user.leaveStatus
                          ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]'
                          : 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                      }`}
                    >
                      {user.leaveStatus ? 'On Leave' : 'Available'}
                    </span>

                    <span className="capitalize px-1.5 inline-flex text-xs leading-5 font-semibold rounded-full bg-[var(--bg-primary)]">
                      {user.role}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-[var(--border-light)] grid grid-cols-3 gap-1">
                <button
                  onClick={() => openEditUserModal(user)}
                  className="flex items-center justify-center py-1 text-[var(--text-primary)] hover:text-[var(--text-secondary)] text-xs"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-3 w-3 mr-1"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                  </svg>
                  Edit
                </button>

                <button
                  onClick={() => handleToggleUserStatus(user.id, user.isActive)}
                  className={`flex items-center justify-center py-1 text-xs ${
                    user.isActive
                      ? 'text-[var(--status-error-text)] hover:text-[var(--status-error-text-hover)]'
                      : 'text-[var(--status-success-text)] hover:text-[var(--status-success-text-hover)]'
                  }`}
                >
                  {user.isActive ? (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-3 w-3 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="sr-only md:not-sr-only md:inline">
                        Deactivate
                      </span>
                    </>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-3 w-3 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="sr-only md:not-sr-only md:inline">
                        Activate
                      </span>
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleToggleLeaveStatus(user.id)}
                  className={`flex items-center justify-center py-1 text-xs ${
                    user.leaveStatus
                      ? 'text-[var(--status-success-text)] hover:text-[var(--status-success-text-hover)]'
                      : 'text-[var(--status-warning-text)] hover:text-[var(--status-warning-text-hover)]'
                  }`}
                >
                  {user.leaveStatus ? (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-3 w-3 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="sr-only md:not-sr-only md:inline">
                        Available
                      </span>
                    </>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-3 w-3 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span className="sr-only md:not-sr-only md:inline">
                        On Leave
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  // Table view for desktop display
  const renderUserTable = () => {
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--border-light)]">
          <thead className="bg-[var(--table-header-bg)]">
            <tr>
              {[
                'User',
                'Department',
                'Role',
                'Status',
                'Actions',
                'Leave Status',
              ].map((header) => (
                <th
                  key={header}
                  scope="col"
                  className="px-4 md:px-6 py-3 text-left text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light)]">
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => {
                const department = departments.find(
                  (d) => d.id === user.departmentId
                )
                return (
                  <tr
                    key={user.id}
                    className="hover:bg-[var(--table-row-hover)] text-left"
                  >
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div
                          className={`flex-shrink-0 h-8 w-8 md:h-10 md:w-10 rounded-full flex items-center justify-center ${
                            user.isActive
                              ? 'bg-[var(--status-success-bg)]'
                              : 'bg-[var(--status-error-bg)]'
                          }`}
                        >
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt={user.fullName}
                              className="h-8 w-8 md:h-10 md:w-10 rounded-full"
                            />
                          ) : (
                            <span className="text-lg font-medium text-[var(--text-on-dark)]">
                              {user.fullName?.charAt(0).toUpperCase() || 'U'}
                            </span>
                          )}
                        </div>
                        <div className="ml-3 md:ml-4">
                          <div className="font-medium !text-sm">{user.fullName}</div>
                          <div className="text-xs md:text-sm text-[var(--text-muted)]">
                            {user.email}
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">
                            @{user.username}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          department
                            ? 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                            : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)]'
                        }`}
                      >
                        {department?.name || 'Unassigned'}
                      </span>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap capitalize">
                      <span
                        className={
                          user.role === 'admin'
                            ? 'text-[var(--status-error-text)]'
                            : user.role === 'manager'
                            ? 'text-[var(--status-warning-text)]'
                            : ''
                        }
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          user.isActive
                            ? 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                            : 'bg-[var(--status-error-bg)] text-[var(--status-error-text)]'
                        }`}
                      >
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex flex-col md:flex-row md:space-x-3 space-y-2 md:space-y-0">
                        <button
                          onClick={() => openEditUserModal(user)}
                          className="flex items-center text-[var(--text-primary)] hover:text-[var(--text-secondary)]"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 mr-1"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                          </svg>
                          Edit
                        </button>
                        <button
                          onClick={() =>
                            handleToggleUserStatus(user.id, user.isActive)
                          }
                          className={`flex items-center ${
                            user.isActive
                              ? 'text-[var(--status-error-text)] hover:text-[var(--status-error-text-hover)]'
                              : 'text-[var(--status-success-text)] hover:text-[var(--status-success-text-hover)]'
                          }`}
                        >
                          {user.isActive ? (
                            <>
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4 mr-1"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              Deactivate
                            </>
                          ) : (
                            <>
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4 mr-1"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 0 00-1.414 1.414l2 2a1 0 001.414 0l4-4z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              Activate
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-3 md:px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            user.leaveStatus
                              ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]'
                              : 'bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                          }`}
                        >
                          {user.leaveStatus ? 'On Leave' : 'Available'}
                        </span>
                        <button
                          onClick={() => handleToggleLeaveStatus(user.id)}
                          className={`flex items-center ${
                            user.leaveStatus
                              ? 'text-[var(--status-success-text)] hover:text-[var(--status-success-text-hover)]'
                              : 'text-[var(--status-warning-text)] hover:text-[var(--status-warning-text-hover)]'
                          }`}
                        >
                          {user.leaveStatus ? (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 0 00-1.414 1.414l2 2a1 0 001.414 0l4-4z"
                                clipRule="evenodd"
                              />
                            </svg>
                          ) : (
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                            >
                              <path
                                fillRule="evenodd"
                                d="M13.477 14.89A6 6 0 015.11 6.524l8.367 8.368zm1.414-1.414L6.524 5.11a6 6 0 018.367 8.367zM18 10a8 8 0 11-16 0 8 8 0 0116 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-12 w-12 text-[var(--text-muted)]"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1}
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                      />
                    </svg>
                    <p className="mt-4 text-lg font-medium">No users found</p>
                    <p className="mt-1 text-sm text-[var(--text-muted)]">
                      {searchQuery || departmentFilter !== 'all'
                        ? 'Try adjusting your search or filter criteria'
                        : 'Add your first user to get started'}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] p-4 md:p-6">
      <div className="p-4 md:p-6 rounded-lg shadow-md bg-[var(--bg-secondary)]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
          <h1 className="text-2xl font-semibold mb-4 md:mb-0">
            User Management
          </h1>
          <div className="flex items-center space-x-2">
            <button
              onClick={toggleViewMode}
              className="inline-flex items-center px-3 py-1.5 border border-[var(--border-light)] rounded-md text-sm font-medium"
            >
              {viewMode === 'table' ? (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 6h16M4 10h16M4 14h16M4 18h16"
                    />
                  </svg>
                  Card View
                </>
              ) : (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 mr-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                  Table View
                </>
              )}
            </button>
            <button
              onClick={openAddUserModal}
              className="inline-flex items-center px-3 py-1.5 bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] rounded-md shadow-sm hover:bg-[var(--btn-primary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--btn-primary-ring)]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 mr-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add User
            </button>
            <button
              onClick={openAddHolidayModal}
              className="inline-flex items-center px-3 py-1.5 bg-[var(--btn-secondary-bg)] text-[var(--btn-secondary-text)] rounded-md shadow-sm hover:bg-[var(--btn-secondary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--btn-secondary-ring)]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4 mr-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              Add Holiday
            </button>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="search"
              className="block text-sm font-medium text-[var(--text-muted)]"
            >
              Search Users
            </label>
            <div className="mt-1 relative rounded-md shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-[var(--text-muted)]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <input
                type="text"
                name="search"
                id="search"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="Search by name, email, or username"
                className="focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full !pl-10 sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
              />
            </div>
          </div>

          {departments.length > 0 && (
            <div>
              <label
                htmlFor="department"
                className="block text-sm font-medium text-[var(--text-muted)]"
              >
                Filter by Department
              </label>
              <select
                id="department"
                name="department"
                value={departmentFilter}
                onChange={handleDepartmentFilterChange}
                className="mt-1 block w-full py-2 px-3 border border-[var(--input-border)] bg-[var(--input-bg)] rounded-md shadow-sm focus:outline-none focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] sm:text-sm text-[var(--input-text)]"
              >
                <option value="all">All Departments</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mt-6">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <svg
                className="animate-spin h-8 w-8 text-[var(--text-secondary)]"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            </div>
          ) : viewMode === 'table' ? (
            renderUserTable()
          ) : (
            renderUserCards()
          )}
        </div>

        {holidays.length > 0 && (
          <div className="mt-8 border-t border-[var(--border-light)] pt-6">
            <h2 className="text-xl font-semibold mb-4">Company Holidays</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {holidays.map((holiday) => (
                <div
                  key={holiday.id}
                  className="bg-[var(--bg-tertiary)] rounded-lg p-4 shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">{holiday.name}</h3>
                      <p className="text-sm text-[var(--text-muted)]">
                        {new Date(holiday.date).toLocaleDateString()}
                      </p>
                      {holiday.description && (
                        <p className="text-sm mt-2">{holiday.description}</p>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => openEditHolidayModal(holiday)}
                        className="text-[var(--text-primary)] hover:text-[var(--text-secondary)]"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteHoliday(holiday.id)}
                        className="text-[var(--status-error-text)] hover:text-[var(--status-error-text-hover)]"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit User Modal */}
      {isModalOpen && (
        <div className="fixed z-10 inset-0 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div
              className="fixed inset-0 transition-opacity"
              aria-hidden="true"
            >
              <div className="absolute inset-0 bg-[var(--modal-overlay)] opacity-75"></div>
            </div>
            <span
              className="hidden sm:inline-block sm:align-middle sm:h-screen"
              aria-hidden="true"
            >
              &#8203;
            </span>
            <div className="inline-block align-bottom bg-[var(--bg-secondary)] rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-[var(--bg-secondary)] px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-[var(--text-primary)]">
                      {isEditing ? 'Edit User' : 'Add New User'}
                    </h3>
                    <div className="mt-4">
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="username"
                              className="block text-sm font-medium text-[var(--text-muted)]"
                            >
                              Username
                            </label>
                            <input
                              type="text"
                              name="username"
                              id="username"
                              value={formData.username}
                              onChange={handleInputChange}
                              required
                              className="mt-1 focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="email"
                              className="block text-sm font-medium text-[var(--text-muted)]"
                            >
                              Email
                            </label>
                            <input
                              type="email"
                              name="email"
                              id="email"
                              value={formData.email}
                              onChange={handleInputChange}
                              required
                              className="mt-1 focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
                            />
                          </div>
                        </div>
                        <div>
                          <label
                            htmlFor="fullName"
                            className="block text-sm font-medium text-[var(--text-muted)]"
                          >
                            Full Name
                          </label>
                          <input
                            type="text"
                            name="fullName"
                            id="fullName"
                            value={formData.fullName}
                            onChange={handleInputChange}
                            required
                            className="mt-1 focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="role"
                              className="block text-sm font-medium text-[var(--text-muted)]"
                            >
                              Role
                            </label>
                            <select
                              id="role"
                              name="role"
                              value={formData.role}
                              onChange={handleInputChange}
                              className="mt-1 block w-full py-2 px-3 border border-[var(--input-border)] bg-[var(--input-bg)] rounded-md shadow-sm focus:outline-none focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] sm:text-sm text-[var(--input-text)]"
                            >
                              <option value="employee">Employee</option>
                              <option value="manager">Manager</option>
                              <option value="hr">HR</option>
                              <option value="admin">Admin</option>
                            </select>
                          </div>
                          <div>
                            <label
                              htmlFor="departmentId"
                              className="block text-sm font-medium text-[var(--text-muted)]"
                            >
                              Department
                            </label>
                            <select
                              id="departmentId"
                              name="departmentId"
                              value={formData.departmentId}
                              onChange={handleInputChange}
                              className="mt-1 block w-full py-2 px-3 border border-[var(--input-border)] bg-[var(--input-bg)] rounded-md shadow-sm focus:outline-none focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] sm:text-sm text-[var(--input-text)]"
                            >
                              <option value="">Select Department</option>
                              {departments.map((department) => (
                                <option
                                  key={department.id}
                                  value={department.id}
                                >
                                  {department.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="employeeId"
                              className="block text-sm font-medium text-[var(--text-muted)]"
                            >
                              Employee ID
                            </label>
                            <input
                              type="text"
                              name="employeeId"
                              id="employeeId"
                              value={formData.employeeId}
                              onChange={handleInputChange}
                              className="mt-1 focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
                            />
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center">
                            <input
                              id="isActive"
                              name="isActive"
                              type="checkbox"
                              checked={formData.isActive}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-[var(--checkbox-checked)] focus:ring-[var(--checkbox-focus-ring)] border-[var(--checkbox-border)] rounded"
                            />
                            <label
                              htmlFor="isActive"
                              className="ml-2 block text-sm text-[var(--text-primary)]"
                            >
                              Active
                            </label>
                          </div>
                          <div className="flex items-center">
                            <input
                              id="leaveStatus"
                              name="leaveStatus"
                              type="checkbox"
                              checked={formData.leaveStatus}
                              onChange={handleInputChange}
                              className="h-4 w-4 text-[var(--checkbox-checked)] focus:ring-[var(--checkbox-focus-ring)] border-[var(--checkbox-border)] rounded"
                            />
                            <label
                              htmlFor="leaveStatus"
                              className="ml-2 block text-sm text-[var(--text-primary)]"
                            >
                              On Leave
                            </label>
                          </div>
                        </div>
                        {!isEditing && (
                          <div className="flex items-center">
                            <input
                              id="sendWelcomeEmail"
                              name="sendWelcomeEmail"
                              type="checkbox"
                              checked={sendWelcomeEmail}
                              onChange={(e) =>
                                setSendWelcomeEmail(e.target.checked)
                              }
                              className="h-4 w-4 text-[var(--checkbox-checked)] focus:ring-[var(--checkbox-focus-ring)] border-[var(--checkbox-border)] rounded"
                            />
                            <label
                              htmlFor="sendWelcomeEmail"
                              className="ml-2 block text-sm text-[var(--text-primary)]"
                            >
                              Send welcome email
                            </label>
                          </div>
                        )}
                      </form>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-[var(--bg-tertiary)] px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-[var(--btn-primary-bg)] text-base font-medium text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--btn-primary-ring)] sm:ml-3 sm:w-auto sm:text-sm"
                >
                  {isEditing ? 'Update User' : 'Add User'}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-[var(--border-light)] shadow-sm px-4 py-2 bg-[var(--btn-secondary-bg)] text-base font-medium text-[var(--btn-secondary-text)] hover:bg-[var(--btn-secondary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--btn-secondary-ring)] sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isHolidayModalOpen && (
        <div className="fixed z-10 inset-0 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div
              className="fixed inset-0 transition-opacity"
              aria-hidden="true"
            >
              <div className="absolute inset-0 bg-[var(--modal-overlay)] opacity-75"></div>
            </div>
            <span
              className="hidden sm:inline-block sm:align-middle sm:h-screen"
              aria-hidden="true"
            >
              &#8203;
            </span>
            <div className="inline-block align-bottom bg-[var(--bg-secondary)] rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-[var(--bg-secondary)] px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-[var(--text-primary)]">
                      {isEditingHoliday ? 'Edit Holiday' : 'Add New Holiday'}
                    </h3>
                    <div className="mt-4">
                      <form
                        onSubmit={handleHolidaySubmit}
                        className="space-y-4"
                      >
                        <div>
                          <label
                            htmlFor="name"
                            className="block text-sm font-medium text-[var(--text-muted)]"
                          >
                            Holiday Name
                          </label>
                          <input
                            type="text"
                            name="name"
                            id="name"
                            value={holidayFormData.name}
                            onChange={handleHolidayInputChange}
                            required
                            className="mt-1 focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="date"
                            className="block text-sm font-medium text-[var(--text-muted)]"
                          >
                            Date
                          </label>
                          <input
                            type="date"
                            name="date"
                            id="date"
                            value={holidayFormData.date}
                            onChange={handleHolidayInputChange}
                            required
                            className="mt-1 focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="description"
                            className="block text-sm font-medium text-[var(--text-muted)]"
                          >
                            Description (Optional)
                          </label>
                          <textarea
                            name="description"
                            id="description"
                            value={holidayFormData.description}
                            onChange={handleHolidayInputChange}
                            rows="3"
                            className="mt-1 focus:ring-[var(--input-focus-ring)] focus:border-[var(--input-focus-border)] block w-full sm:text-sm border-[var(--input-border)] rounded-md p-2 bg-[var(--input-bg)] text-[var(--input-text)]"
                          ></textarea>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-[var(--bg-tertiary)] px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  type="button"
                  onClick={handleHolidaySubmit}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-[var(--btn-primary-bg)] text-base font-medium text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--btn-primary-ring)] sm:ml-3 sm:w-auto sm:text-sm"
                >
                  {isEditingHoliday ? 'Update Holiday' : 'Add Holiday'}
                </button>
                <button
                  type="button"
                  onClick={closeHolidayModal}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-[var(--border-light)] shadow-sm px-4 py-2 bg-[var(--btn-secondary-bg)] text-base font-medium text-[var(--btn-secondary-text)] hover:bg-[var(--btn-secondary-hover)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--btn-secondary-ring)] sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default UserManagement
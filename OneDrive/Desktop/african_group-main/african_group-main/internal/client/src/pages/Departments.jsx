import React, { useState, useEffect } from 'react'
import useAuth from '../hooks/useAuth'
import DepartmentService from '../services/departmentService'
import userService from '../services/userService'
import { useToast } from '../components/common/Toast'

const Departments = () => {
  const { user } = useAuth()
  const [departments, setDepartments] = useState([])
  const [users, setUsers] = useState([])
  const [selectedDepartment, setSelectedDepartment] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [departmentModalOpen, setDepartmentModalOpen] = useState(false)
  const [assignUserModalOpen, setAssignUserModalOpen] = useState(false)
  const [moveUserModalOpen, setMoveUserModalOpen] = useState(false)
  const [newDepartment, setNewDepartment] = useState({
    name: '',
    description: '',
  })
  const [selectedUser, setSelectedUser] = useState('')
  const [targetDepartment, setTargetDepartment] = useState('')
  const [userToMove, setUserToMove] = useState(null)
  const [isEditMode, setIsEditMode] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showDepartmentList, setShowDepartmentList] = useState(true)

  const toast = useToast()

  const canManageDepartments = user?.role === 'admin' || user?.role === 'hr'

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true)
        const departmentsData = await DepartmentService.getAllDepartments()
        const usersData = await userService.getUsers()

        const departmentsWithMembers = Array.isArray(departmentsData)
          ? departmentsData
          : departmentsData?.data || []

        const processedDepartments = departmentsWithMembers.map((dept) => {
          const members = usersData.filter(
            (user) => user.departmentId === dept.id
          )
          return { ...dept, members }
        })

        setDepartments(processedDepartments)
        setUsers(usersData)
        setError(null)
      } catch (err) {
        console.error('Error fetching data:', err)
        setError('Failed to load departments. Please try again later.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  const handleDepartmentSelect = (department) => {
    setSelectedDepartment(department)
    // On mobile, hide department list when a department is selected
    if (window.innerWidth < 768) {
      setShowDepartmentList(false)
    }
  }

  const handleBackToDepartments = () => {
    setShowDepartmentList(true)
  }

  const handleOpenDepartmentModal = (department = null) => {
    if (department) {
      setNewDepartment({ ...department })
      setIsEditMode(true)
    } else {
      setNewDepartment({ name: '', description: '' })
      setIsEditMode(false)
    }
    setDepartmentModalOpen(true)
  }

  const handleOpenAssignUserModal = () => {
    if (!selectedDepartment) {
      toast.info('Please select a department first')
      return
    }
    setAssignUserModalOpen(true)
  }

  const handleOpenMoveUserModal = (user) => {
    setUserToMove(user)
    setTargetDepartment('')
    setMoveUserModalOpen(true)
  }

  const handleCreateOrUpdateDepartment = async () => {
    if (!newDepartment.name.trim()) {
      toast.info('Department name is required')
      return
    }

    try {
      setIsLoading(true)
      if (isEditMode) {
        const response = await DepartmentService.updateDepartment(
          newDepartment.id,
          newDepartment
        )
        const updatedDept = response.data.data || response.data

        setDepartments(
          departments.map((dept) =>
            dept.id === updatedDept.id
              ? { ...updatedDept, members: dept.members }
              : dept
          )
        )

        if (selectedDepartment?.id === updatedDept.id) {
          setSelectedDepartment({
            ...updatedDept,
            members: selectedDepartment.members,
          })
        }

        toast.success('Department updated successfully!')
      } else {
        const response = await DepartmentService.createDepartment(newDepartment)
        const newDept = response.data.data || response.data
        setDepartments([...departments, { ...newDept, members: [] }])
        toast.success('Department created successfully!')
      }

      setDepartmentModalOpen(false)
      setNewDepartment({ name: '', description: '' })
    } catch (err) {
      console.error('Error saving department:', err)
      toast.error('Failed to save department. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAssignUser = async () => {
    if (!selectedUser || !selectedDepartment) {
      toast.info('Please select both user and department')
      return
    }

    try {
      setIsLoading(true)
      await userService.updateUser(selectedUser, {
        departmentId: selectedDepartment.id,
      })

      const userData = await userService.getUserById(selectedUser)
      const user = userData.data || userData

      const updatedUsers = users.map((u) =>
        u.id === user.id ? { ...u, departmentId: selectedDepartment.id } : u
      )
      setUsers(updatedUsers)

      const updatedDepartments = departments.map((dept) => {
        if (dept.id === selectedDepartment.id) {
          return { ...dept, members: [...dept.members, user] }
        }
        return {
          ...dept,
          members: dept.members.filter((m) => m.id !== user.id),
        }
      })

      setDepartments(updatedDepartments)

      if (selectedDepartment) {
        setSelectedDepartment({
          ...selectedDepartment,
          members: [...selectedDepartment.members, user],
        })
      }

      setAssignUserModalOpen(false)
      setSelectedUser('')
      toast.success('User assigned successfully!')
    } catch (err) {
      console.error('Error assigning user:', err)
      toast.error('Failed to assign user. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleMoveUser = async () => {
    if (!userToMove || !targetDepartment) {
      toast.info('Please select a target department')
      return
    }

    try {
      setIsLoading(true)
      await userService.updateUser(userToMove.id, {
        departmentId: targetDepartment,
      })

      const updatedUsers = users.map((u) =>
        u.id === userToMove.id ? { ...u, departmentId: targetDepartment } : u
      )
      setUsers(updatedUsers)

      const updatedDepartments = departments.map((dept) => {
        if (dept.id === targetDepartment) {
          return {
            ...dept,
            members: [
              ...dept.members,
              { ...userToMove, departmentId: targetDepartment },
            ],
          }
        }
        if (dept.id === selectedDepartment.id) {
          return {
            ...dept,
            members: dept.members.filter((m) => m.id !== userToMove.id),
          }
        }
        return dept
      })

      setDepartments(updatedDepartments)

      if (selectedDepartment) {
        setSelectedDepartment({
          ...selectedDepartment,
          members: selectedDepartment.members.filter(
            (m) => m.id !== userToMove.id
          ),
        })
      }

      setMoveUserModalOpen(false)
      setUserToMove(null)
      setTargetDepartment('')
      toast.success('User moved to new department successfully!')
    } catch (err) {
      console.error('Error moving user:', err)
      toast.error('Failed to move user. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleRemoveUserFromDepartment = async (userId) => {
    if (
      window.confirm(
        'Are you sure you want to remove this user from the department?'
      )
    ) {
      try {
        setIsLoading(true)
        await userService.updateUser(userId, { departmentId: null })

        const updatedUsers = users.map((user) =>
          user.id === userId ? { ...user, departmentId: null } : user
        )
        setUsers(updatedUsers)

        const updatedDepartments = departments.map((dept) => {
          if (dept.id === selectedDepartment.id) {
            return {
              ...dept,
              members: dept.members.filter((member) => member.id !== userId),
            }
          }
          return dept
        })
        setDepartments(updatedDepartments)

        if (selectedDepartment) {
          setSelectedDepartment({
            ...selectedDepartment,
            members: selectedDepartment.members.filter((m) => m.id !== userId),
          })
        }

        toast.success('User removed from department successfully!')
      } catch (err) {
        console.error('Error removing user from department:', err)
        toast.error('Failed to remove user. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
  }

  const handleDeleteDepartment = async (departmentId) => {
    if (
      window.confirm(
        'Are you sure you want to delete this department? This action cannot be undone.'
      )
    ) {
      try {
        setIsLoading(true)
        await DepartmentService.deleteDepartment(departmentId)

        setDepartments(departments.filter((dept) => dept.id !== departmentId))

        if (selectedDepartment?.id === departmentId) {
          setSelectedDepartment(null)
          setShowDepartmentList(true)
        }

        toast.success('Department deleted successfully!')
      } catch (err) {
        console.error('Error deleting department:', err)
        toast.error('Failed to delete department. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
  }

  const handleSearchChange = (e) => setSearchQuery(e.target.value)

  const filteredDepartments = departments.filter((dept) =>
    dept.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const availableUsers = selectedDepartment
    ? users.filter((user) => user.departmentId !== selectedDepartment.id)
    : []

  const availableDepartments = departments.filter(
    (dept) => !selectedDepartment || dept.id !== selectedDepartment.id
  )

  if (!canManageDepartments && !selectedDepartment) {
    return (
      <div className="p-4 md:p-6 min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="flex justify-between items-center mb-4 md:mb-6">
          <h1 className="text-xl md:text-2xl font-bold">Departments</h1>
        </div>

        {error && (
          <div className="mb-4 md:mb-6 p-3 md:p-4 rounded-lg bg-[var(--status-error-bg)] text-[var(--status-error-text)] border border-[var(--status-error-border)]">
            <p>{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-8 md:py-12">
            <div className="animate-spin rounded-full h-8 w-8 md:h-12 md:w-12 border-t-2 border-b-2 border-[var(--bg-accent)]"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:gap-6">
            <div className="p-4 md:p-6 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border-light)] shadow-[var(--shadow-md)]">
              <h2 className="font-semibold mb-3 md:mb-4">
                Select a Department
              </h2>
              <input
                type="text"
                placeholder="Search departments..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="w-full p-2 mb-3 md:mb-4 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
              />
              <div className="space-y-2">
                {filteredDepartments.length === 0 ? (
                  <p className="text-[var(--text-muted)]">
                    No departments found
                  </p>
                ) : (
                  filteredDepartments.map((department) => (
                    <div
                      key={department.id}
                      className="p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] cursor-pointer hover:bg-[var(--table-row-hover)]"
                      onClick={() => handleDepartmentSelect(department)}
                    >
                      <h3 className="font-medium">{department.name}</h3>
                      <p className="text-sm text-[var(--text-muted)]">
                        {department.members?.length || 0} members
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <div className="flex justify-between items-center mb-4 md:mb-6">
        <h1 className="text-xl md:text-2xl font-bold">Departments</h1>
        {canManageDepartments && (
          <button
            onClick={() => handleOpenDepartmentModal()}
            className="px-3 py-1 md:px-4 md:py-2 text-sm md:text-base rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] flex items-center gap-1 md:gap-2"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4 md:h-5 md:w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" />
            </svg>
            <span className="hidden sm:inline">New Department</span>
            <span className="sm:hidden">New</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 md:mb-6 p-3 md:p-4 rounded-lg bg-[var(--status-error-bg)] text-[var(--status-error-text)] border border-[var(--status-error-border)]">
          <p>{error}</p>
        </div>
      )}

      {isLoading && !departments.length ? (
        <div className="flex justify-center py-8 md:py-12">
          <div className="animate-spin rounded-full h-8 w-8 md:h-12 md:w-12 border-t-2 border-b-2 border-[var(--bg-accent)]"></div>
        </div>
      ) : (
        <div className="grid md:grid-cols-3 gap-4 md:gap-6">
          {/* Department List - Only show on desktop or when showDepartmentList is true */}
          {(showDepartmentList || window.innerWidth >= 768) && (
            <div className="md:col-span-1">
              <div className="p-4 md:p-6 rounded-[var(--radius-lg)] md:rounded-[var(--radius-xl)] bg-[var(--bg-secondary)] border border-[var(--border-light)] shadow-[var(--shadow-md)]">
                <div className="flex justify-between items-center mb-3 md:mb-4">
                  <h2 className="font-semibold">All Departments</h2>
                </div>
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full p-2 text-sm border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                />
                <div className="space-y-2 max-h-80 md:max-h-96 overflow-y-auto border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2 mt-3 md:mt-4">
                  {filteredDepartments.length === 0 ? (
                    <p className="text-[var(--text-muted)] p-3">
                      No departments found
                    </p>
                  ) : (
                    filteredDepartments.map((department) => (
                      <div
                        key={department.id}
                        className={`p-2 md:p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] cursor-pointer ${
                          selectedDepartment?.id === department.id
                            ? 'bg-[var(--status-success-bg)] border-[var(--status-success-border)]'
                            : 'hover:bg-[var(--table-row-hover)]'
                        }`}
                        onClick={() => handleDepartmentSelect(department)}
                      >
                        <div className="flex justify-between items-center">
                          <div className="overflow-hidden">
                            <h3 className="font-medium text-sm md:text-base truncate">
                              {department.name}
                            </h3>
                            <p className="text-xs md:text-sm text-[var(--text-muted)]">
                              {department.members?.length || 0} members
                            </p>
                          </div>
                          {canManageDepartments && (
                            <div className="flex gap-1 md:gap-2 ml-2 flex-shrink-0">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleOpenDepartmentModal(department)
                                }}
                                className="text-[var(--status-info-text)] hover:text-[var(--status-info-text-hover)] text-xs md:text-sm"
                              >
                                Edit
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteDepartment(department.id)
                                }}
                                className="text-[var(--status-error-text)] hover:text-[var(--status-error-text-hover)] text-xs md:text-sm"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Department Details */}
          <div
            className={`${
              showDepartmentList && window.innerWidth < 768 ? 'hidden' : ''
            } md:col-span-2`}
          >
            {selectedDepartment ? (
              <div className="p-4 md:p-6 rounded-[var(--radius-lg)] md:rounded-[var(--radius-xl)] bg-[var(--bg-secondary)] border border-[var(--border-light)] shadow-[var(--shadow-md)]">
                {/* Back button for mobile */}
                {window.innerWidth < 768 && (
                  <button
                    onClick={handleBackToDepartments}
                    className="mb-4 flex items-center text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 mr-1"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Back to Departments
                  </button>
                )}

                <div className="flex flex-col sm:flex-row justify-between items-start gap-2 sm:items-center mb-4">
                  <div>
                    <h2 className="text-lg md:text-xl font-bold">
                      {selectedDepartment.name}
                    </h2>
                    <p className="text-sm text-[var(--text-muted)]">
                      {selectedDepartment.description}
                    </p>
                  </div>
                  {canManageDepartments && (
                    <button
                      onClick={handleOpenAssignUserModal}
                      className="w-full sm:w-auto px-3 py-1 md:px-4 md:py-2 text-sm rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-[var(--bg-accent)] hover:text-[var(--text-on-accent)] flex items-center justify-center sm:justify-start gap-1 md:gap-2"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4 md:h-5 md:w-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z" />
                      </svg>
                      Assign User
                    </button>
                  )}
                </div>

                <div className="mt-4 md:mt-6">
                  <h3 className="font-semibold mb-2 md:mb-3">
                    Department Members
                  </h3>
                  {selectedDepartment.members?.length ? (
                    <div className="space-y-2 max-h-80 md:max-h-96 overflow-y-auto border border-[var(--border-light)] rounded-[var(--radius-lg)] p-2">
                      {selectedDepartment.members?.map((user) => (
                        <div
                          key={user.id}
                          className="p-2 md:p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 hover:bg-[var(--table-row-hover)]"
                        >
                          <div className="flex items-center gap-2 md:gap-3 w-full sm:w-auto">
                            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center text-center flex-shrink-0">
                              {user.avatar ? (
                                <img
                                  src={user.avatar}
                                  alt={user.fullName}
                                  className="w-8 h-8 md:w-10 md:h-10 rounded-full"
                                />
                              ) : (
                                <span className="text-base md:text-lg">
                                  {user.fullName.charAt(0)}
                                </span>
                              )}
                            </div>
                            <div className="text-left overflow-hidden">
                              <p className="font-medium text-sm md:text-base truncate">
                                {user.fullName}
                              </p>
                              <p className="text-xs md:text-sm text-[var(--text-muted)] truncate">
                                {user.email}
                              </p>
                            </div>
                          </div>
                          {canManageDepartments && (
                            <div className="flex gap-2 w-full sm:w-auto justify-end">
                              <button
                                onClick={() => handleOpenMoveUserModal(user)}
                                className="text-[var(--status-info-text)] hover:text-[var(--status-info-text-hover)] text-xs md:text-sm"
                              >
                                Move
                              </button>
                              <button
                                onClick={() =>
                                  handleRemoveUserFromDepartment(user.id)
                                }
                                className="text-[var(--status-error-text)] hover:text-[var(--status-error-text-hover)] text-xs md:text-sm"
                              >
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 md:p-6 text-center border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]">
                      <p className="text-[var(--text-muted)]">
                        No members in this department
                      </p>
                      {canManageDepartments && (
                        <button
                          onClick={handleOpenAssignUserModal}
                          className="mt-2 md:mt-3 px-3 py-1 md:px-4 md:py-2 text-sm rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:bg-[var(--bg-accent)] hover:text-[var(--text-on-accent)]"
                        >
                          Add Members
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 md:p-6 rounded-[var(--radius-lg)] md:rounded-[var(--radius-xl)] bg-[var(--bg-secondary)] border border-[var(--border-light)] shadow-[var(--shadow-md)]">
                <div className="flex flex-col items-center justify-center py-8 md:py-16 text-[var(--text-muted)]">
                  <svg
                    className="w-12 h-12 md:w-16 md:h-16 mb-3 md:mb-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                    />
                  </svg>
                  <p className="text-base md:text-lg">
                    Select a department to view details
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create/Edit Department Modal */}
      {departmentModalOpen && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] max-w-lg w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">
                  {isEditMode ? 'Edit Department' : 'Create Department'}
                </h3>
                <button
                  onClick={() => setDepartmentModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="space-y-4 text-left">
                <div>
                  <label htmlFor="deptName" className="block mb-1">
                    Department Name
                  </label>
                  <input
                    type="text"
                    id="deptName"
                    value={newDepartment.name}
                    onChange={(e) =>
                      setNewDepartment({
                        ...newDepartment,
                        name: e.target.value,
                      })
                    }
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                    placeholder="Enter department name"
                  />
                </div>
                <div>
                  <label htmlFor="deptDesc" className="block mb-1">
                    Description
                  </label>
                  <textarea
                    id="deptDesc"
                    value={newDepartment.description}
                    onChange={(e) =>
                      setNewDepartment({
                        ...newDepartment,
                        description: e.target.value,
                      })
                    }
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                    rows="3"
                    placeholder="Enter department description"
                  ></textarea>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    onClick={() => setDepartmentModalOpen(false)}
                    className="px-4 py-2 rounded-[var(--radius-lg)] border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateOrUpdateDepartment}
                    className="px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)]"
                  >
                    {isEditMode ? 'Update' : 'Create'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assign User Modal */}
      {assignUserModalOpen && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] max-w-lg w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">
                  Assign User to Department
                </h3>
                <button
                  onClick={() => setAssignUserModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label htmlFor="userSelect" className="block mb-1">
                    Select User
                  </label>
                  <select
                    id="userSelect"
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                  >
                    <option value="">-- Select User --</option>
                    {availableUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.fullName} ({user.email})
                      </option>
                    ))}
                  </select>
                  {availableUsers.length === 0 && (
                    <p className="text-sm text-[var(--text-muted)] mt-1">
                      All users are already assigned to this department
                    </p>
                  )}
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    onClick={() => setAssignUserModalOpen(false)}
                    className="px-4 py-2 rounded-[var(--radius-lg)] border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAssignUser}
                    disabled={!selectedUser || availableUsers.length === 0}
                    className="px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] disabled:bg-[var(--border-light)] disabled:text-[var(--text-muted)]"
                  >
                    Assign User
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Move User Modal */}
      {moveUserModalOpen && (
        <div className="fixed inset-0 overflow-y-auto z-50 bg-black bg-opacity-50">
          <div className="flex items-center justify-center min-h-screen px-4">
            <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] max-w-lg w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-medium">
                  Move User to Another Department
                </h3>
                <button
                  onClick={() => setMoveUserModalOpen(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
              <div className="space-y-4">
                <div className="mb-4">
                  <p className="mb-1">User:</p>
                  <div className="p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]">
                    <p className="font-medium">{userToMove?.fullName}</p>
                    <p className="text-sm text-[var(--text-muted)]">
                      {userToMove?.email}
                    </p>
                  </div>
                </div>
                <div>
                  <label htmlFor="deptSelect" className="block mb-1">
                    Select Target Department
                  </label>
                  <select
                    id="deptSelect"
                    value={targetDepartment}
                    onChange={(e) => setTargetDepartment(e.target.value)}
                    className="w-full p-2 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)]"
                  >
                    <option value="">-- Select Department --</option>
                    {availableDepartments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    onClick={() => setMoveUserModalOpen(false)}
                    className="px-4 py-2 rounded-[var(--radius-lg)] border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleMoveUser}
                    disabled={!targetDepartment}
                    className="px-4 py-2 rounded-[var(--radius-lg)] bg-[var(--bg-accent)] text-[var(--text-on-accent)] hover:bg-[var(--button-primary-hover)] disabled:bg-[var(--border-light)] disabled:text-[var(--text-muted)]"
                  >
                    Move User
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Departments

import { useState, useEffect } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import Card from '../common/Card'
import {
  Calendar,
  Check,
  Clock,
  UserX,
  TrendingUp,
  Users,
  Building,
} from 'lucide-react'
import UserService from '../../services/userService'
import useAuth from '../../hooks/useAuth'
import AttendanceService from '../../services/attendanceService'
import DepartmentService from '../../services/departmentService'

const AttendanceStats = ({ dateRange: propDateRange }) => {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [departments, setDepartments] = useState([])
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(null)
  const [selectedUserIds, setSelectedUserIds] = useState([])
  const [viewMode, setViewMode] = useState('current')
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  })

  const [localDateRange, setLocalDateRange] = useState(
    propDateRange || {
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    }
  )


  const isAdmin = user?.role === 'admin' || user?.role === 'hr'

  useEffect(() => {
    if (propDateRange) {
      setLocalDateRange(propDateRange)
    }
  }, [propDateRange])

  useEffect(() => {
    if (isAdmin) {
      fetchUsers()
      fetchDepartments()
    }
  }, [isAdmin])

  useEffect(() => {
    fetchStats()
  }, [
    dateRange,
    selectedUserId,
    selectedDepartmentId,
    selectedUserIds,
    viewMode,
  ])

  const handleDateRangeChange = (field, value) => {
    setDateRange((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const fetchUsers = async () => {
    try {
      const response = await UserService.getUsers()
      const usersData = Array.isArray(response) ? response : response.data || []
      setUsers(usersData)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    }
  }

  const fetchDepartments = async () => {
    try {
      const response = await DepartmentService.getAllDepartments()
      setDepartments(Array.isArray(response) ? response : response.data || [])
    } catch (error) {
      console.error('Failed to fetch departments:', error)
    }
  }

  const fetchStats = async () => {
    setLoading(true)
    try {
      let response

      if (viewMode === 'current') {
        const currentUserId = user?.id || user?._id || user?.userId

        if (!currentUserId) {
          console.error('No user ID available from auth context')
          setStats(null)
          setLoading(false)
          return
        }

        console.log('📊 Fetching current user stats for:', currentUserId)
        response = await AttendanceService.getCurrentUserAttendanceReport(
          dateRange.startDate,
          dateRange.endDate,
          currentUserId
        )
      } else if (viewMode === 'individual' && selectedUserId) {
        response = await AttendanceService.getAttendanceStats(
          dateRange.startDate,
          dateRange.endDate,
          selectedUserId
        )
      } else if (viewMode === 'department' && selectedDepartmentId) {
        response = await AttendanceService.getAttendanceByDepartment(
          selectedDepartmentId,
          dateRange.startDate,
          dateRange.endDate
        )
      } else if (viewMode === 'group' && selectedUserIds.length > 0) {
        response = await AttendanceService.getGroupStats(
          dateRange.startDate,
          dateRange.endDate,
          null,
          selectedUserIds
        )
      } else if (viewMode === 'all') {
        response = await AttendanceService.getAttendanceStats(
          dateRange.startDate,
          dateRange.endDate
        )
      } else {
        setStats(null)
        setLoading(false)
        return
      }

      // Handle response based on updated extractResponseData
      const data = Array.isArray(response)
        ? response
        : response?.users // For group stats response structure
        ? response.users
        : response?.data
        ? Array.isArray(response.data)
          ? response.data
          : [response.data]
        : []

      if (data.length > 0) {
        setStats(
          viewMode === 'all' ||
            viewMode === 'department' ||
            viewMode === 'group'
            ? summarizeStats(data)
            : data[0]
        )
      } else {
        setStats(null)
      }
    } catch (error) {
      console.error('Failed to fetch attendance stats:', error)
      setStats(null)

      if (error.message.includes('User ID not found')) {
        console.error('Authentication issue - user may need to log in again')
      }
    } finally {
      setLoading(false)
    }
  }

  const summarizeStats = (usersStats) => {
    if (!usersStats || usersStats.length === 0) return null

    return usersStats.reduce(
      (acc, stat) => {
        return {
          totalDays: stat.totalDays || 0,
          presentDays: (acc.presentDays || 0) + (stat.presentDays || 0),
          onTimeDays: (acc.onTimeDays || 0) + (stat.onTimeDays || 0),
          lateDays: (acc.lateDays || 0) + (stat.lateDays || 0),
          absentDays: (acc.absentDays || 0) + (stat.absentDays || 0),
          totalWorkingHours:
            (acc.totalWorkingHours || 0) + (stat.totalWorkingHours || 0),
          avgDailyHours: 0,
          usersCount: acc.usersCount + 1,
        }
      },
      {
        presentDays: 0,
        onTimeDays: 0,
        lateDays: 0,
        absentDays: 0,
        totalWorkingHours: 0,
        totalDays: usersStats[0]?.totalDays || 0,
        avgDailyHours: 0,
        usersCount: 0,
      }
    )
  }

  const handleViewModeChange = (mode) => {
    if (!isAdmin && mode !== 'current') {
      return
    }

    setViewMode(mode)

    // Reset selections when changing view mode
    if (mode !== 'individual') setSelectedUserId(null)
    if (mode !== 'department') setSelectedDepartmentId(null)
    if (mode !== 'group') setSelectedUserIds([])
  }

  const handleUserSelectionChange = (e) => {
    const options = e.target.options
    const selectedValues = []
    for (let i = 0; i < options.length; i++) {
      if (options[i].selected) {
        selectedValues.push(options[i].value)
      }
    }
    setSelectedUserIds(selectedValues)
  }

  // For Group view - user selection with checkboxes
  const handleUserCheckboxChange = (userId) => {
    if (selectedUserIds.includes(userId)) {
      setSelectedUserIds(selectedUserIds.filter((id) => id !== userId))
    } else {
      setSelectedUserIds([...selectedUserIds, userId])
    }
  }

  // Empty state when no valid selection
  const renderEmptyState = () => (
    <div className="flex flex-col items-center justify-center p-8 bg-bg-secondary rounded-lg">
      <Users className="h-12 w-12 text-bg-tertiary mb-4" />
      <h3 className="text-lg font-medium mb-2">No Data Selected</h3>
      <p className="text-text-secondary text-center">
        {viewMode === 'individual'
          ? 'Please select a user to view their attendance stats.'
          : viewMode === 'department'
          ? 'Please select a department to view attendance stats.'
          : viewMode === 'group'
          ? 'Please select at least one user from the checkbox list.'
          : 'Please make a selection to view attendance data.'}
      </p>
    </div>
  )

  if (loading) {
    return (
      <Card className="shadow-md p-4 transition-all duration-300 bg-bg-primary dark:bg-dark-600">
        <div className="animate-pulse flex space-x-4">
          <div className="flex-1 space-y-4 py-1">
            <div className="h-4 bg-bg-tertiary dark:bg-dark-400 rounded w-3/4"></div>
            <div className="space-y-2">
              <div className="h-4 bg-bg-tertiary dark:bg-dark-400 rounded"></div>
              <div className="h-4 bg-bg-tertiary dark:bg-dark-400 rounded w-5/6"></div>
            </div>
          </div>
        </div>
      </Card>
    )
  }

  const showEmptyState =
    (viewMode === 'individual' && !selectedUserId) ||
    (viewMode === 'department' && !selectedDepartmentId) ||
    (viewMode === 'group' && selectedUserIds.length === 0)

  // Prepare chart data only if we have stats
  const pieData = stats
    ? [
        {
          name: 'On Time',
          value: stats.onTimeDays || 0,
          color: 'var(--color-success-500)',
        },
        {
          name: 'Late',
          value: stats.lateDays || 0,
          color: 'var(--color-warning-500)',
        },
        {
          name: 'Absent',
          value: stats.absentDays || 0,
          color: 'var(--color-error-500)',
        },
      ]
    : []

  const calculatePercentage = (value, total) => {
    return total > 0 ? ((value || 0) / total) * 100 : 0
  }

  const onTimePercent = stats
    ? calculatePercentage(stats.onTimeDays, stats.totalDays)
    : 0
  const latePercent = stats
    ? calculatePercentage(stats.lateDays, stats.totalDays)
    : 0
  const absentPercent = stats
    ? calculatePercentage(stats.absentDays, stats.totalDays)
    : 0

  return (
    <Card className="shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 bg-bg-primary dark:bg-dark-600 border border-border-light dark:border-dark-300">
      <div className="p-0">
        <div className="border-b border-border-light dark:border-dark-400 bg-gradient-primary text-text-on-dark p-5 rounded-t-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-6 w-6 text-bg-accent" />
            <h2 className="text-xl font-bold">Attendance Statistics</h2>
          </div>

          <div className="flex flex-col md:flex-row md:items-center space-y-2 md:space-y-0 md:space-x-4 w-full md:w-auto">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleViewModeChange('current')}
                className={`px-3 py-1 rounded-md text-sm ${
                  viewMode === 'current'
                    ? 'bg-bg-accent text-text-on-accent'
                    : 'bg-bg-secondary text-text-secondary hover:bg-bg-tertiary'
                }`}
              >
                My Stats
              </button>
              {isAdmin && (
                <>
                  <button
                    onClick={() => handleViewModeChange('individual')}
                    className={`px-3 py-1 rounded-md text-sm ${
                      viewMode === 'individual'
                        ? 'bg-bg-accent text-text-on-accent'
                        : 'bg-bg-secondary text-text-secondary hover:bg-bg-tertiary'
                    }`}
                  >
                    Individual
                  </button>
                  <button
                    onClick={() => handleViewModeChange('all')}
                    className={`px-3 py-1 rounded-md text-sm ${
                      viewMode === 'all'
                        ? 'bg-bg-accent text-text-on-accent'
                        : 'bg-bg-secondary text-text-secondary hover:bg-bg-tertiary'
                    }`}
                  >
                    All Users
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 pt-4 pb-2 bg-bg-secondary border-b border-border-light">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-text-secondary" />
              <span className="text-sm font-medium text-text-secondary">
                Date Range:
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex flex-col">
                <label className="text-xs text-text-tertiary mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) =>
                    handleDateRangeChange('startDate', e.target.value)
                  }
                  className="border border-border-light rounded-md px-3 py-2 text-sm bg-bg-primary focus:border-bg-accent focus:ring-1 focus:ring-bg-accent"
                />
              </div>
              <div className="flex flex-col">
                <label className="text-xs text-text-tertiary mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) =>
                    handleDateRangeChange('endDate', e.target.value)
                  }
                  className="border border-border-light rounded-md px-3 py-2 text-sm bg-bg-primary focus:border-bg-accent focus:ring-1 focus:ring-bg-accent"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setDateRange({
                        startDate: new Date(
                          Date.now() - 7 * 24 * 60 * 60 * 1000
                        )
                          .toISOString()
                          .split('T')[0],
                        endDate: new Date().toISOString().split('T')[0],
                      })
                    }
                    className="px-3 py-2 text-xs bg-bg-tertiary text-text-secondary rounded-md hover:bg-bg-accent hover:text-text-on-accent transition-colors"
                  >
                    Last 7 Days
                  </button>
                  <button
                    onClick={() =>
                      setDateRange({
                        startDate: new Date(
                          Date.now() - 30 * 24 * 60 * 60 * 1000
                        )
                          .toISOString()
                          .split('T')[0],
                        endDate: new Date().toISOString().split('T')[0],
                      })
                    }
                    className="px-3 py-2 text-xs bg-bg-tertiary text-text-secondary rounded-md hover:bg-bg-accent hover:text-text-on-accent transition-colors"
                  >
                    Last 30 Days
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        
        {isAdmin && viewMode === 'individual' && (
          <div className="px-6 pt-4">
            <label className="block text-sm font-medium text-text-secondary mb-1">
              Select User
            </label>
            <select
              className="bg-bg-secondary text-text-primary border border-border-light rounded-md px-3 py-2 w-full"
              value={selectedUserId || ''}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              <option value="">-- Select User --</option>
              {users.map((user) => (
                <option key={user._id || user.id} value={user._id || user.id}>
                  {user.fullName}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Rest of your existing component JSX... */}
        {/* Show empty state when needed */}
        {showEmptyState ? (
          <div className="p-6">{renderEmptyState()}</div>
        ) : (
          <>
            {/* Content when we have data */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
              <div className="bg-[var(--bg-secondary)] p-6 rounded-[var(--radius-lg)] shadow-inner border border-[var(--border-light)]">
                <h3 className="text-lg font-medium mb-4 text-text-primary dark:text-text-on-dark flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-bg-accent" />
                  Attendance Overview
                  {viewMode === 'all' && (
                    <span className="ml-2 text-sm bg-primary-100 text-primary-800 py-1 px-2 rounded-full flex items-center">
                      <Users className="h-3 w-3 mr-1" />
                      All Users
                    </span>
                  )}
                  {viewMode === 'individual' && selectedUserId && (
                    <span className="ml-2 text-sm bg-primary-100 text-primary-800 py-1 px-2 rounded-full">
                      {users.find((u) => (u._id || u.id) == selectedUserId)
                        ?.fullName || 'User'}
                    </span>
                  )}
                </h3>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) =>
                          `${name}: ${(percent * 100).toFixed(0)}%`
                        }
                        outerRadius={80}
                        strokeWidth={2}
                        stroke="var(--bg-primary)"
                        dataKey="value"
                        animationDuration={1000}
                        animationBegin={200}
                      >
                        {pieData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.color}
                            className="transition-all duration-300"
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [`${value} days`, '']}
                        contentStyle={{
                          backgroundColor: 'var(--bg-primary)',
                          borderColor: 'var(--border-medium)',
                          borderRadius: 'var(--radius-md)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        iconType="circle"
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Stats Cards Section */}
              <div className="flex flex-col space-y-4">
                {/* On Time Card */}
                <div className="status-success rounded-xl p-5">
                  <div className="flex items-center mb-2">
                    <div className="bg-success-700 p-3 rounded-full">
                      <Check className="h-6 w-6 text-text-on-accent" />
                    </div>
                    <div className="ml-4">
                      <h4 className="text-sm font-medium">On Time</h4>
                      <p className="text-2xl font-bold">
                        {stats?.onTimeDays || 0}{' '}
                        <span className="text-base font-normal">
                          / {stats?.totalDays || 0} days
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 bg-success-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-success-700 h-2.5 rounded-full transition-all duration-700 ease-smooth"
                      style={{ width: `${onTimePercent}%` }}
                    ></div>
                  </div>
                  <p className="text-right text-sm mt-1">
                    {onTimePercent.toFixed(1)}%
                  </p>
                </div>

                {/* Late Card */}
                <div className="status-warning rounded-xl p-5">
                  <div className="flex items-center mb-2">
                    <div className="bg-warning-700 p-3 rounded-full">
                      <Clock className="h-6 w-6 text-text-on-accent" />
                    </div>
                    <div className="ml-4">
                      <h4 className="text-sm font-medium">Late</h4>
                      <p className="text-2xl font-bold">
                        {stats?.lateDays || 0}{' '}
                        <span className="text-base font-normal">
                          / {stats?.totalDays || 0} days
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 bg-warning-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-warning-700 h-2.5 rounded-full transition-all duration-700 ease-smooth"
                      style={{ width: `${latePercent}%` }}
                    ></div>
                  </div>
                  <p className="text-right text-sm mt-1">
                    {latePercent.toFixed(1)}%
                  </p>
                </div>

                {/* Absent Card */}
                <div className="status-error rounded-xl p-5">
                  <div className="flex items-center mb-2">
                    <div className="bg-error-700 p-3 rounded-full">
                      <UserX className="h-6 w-6 text-text-on-accent" />
                    </div>
                    <div className="ml-4">
                      <h4 className="text-sm font-medium">Absent</h4>
                      <p className="text-2xl font-bold">
                        {stats?.absentDays || 0}{' '}
                        <span className="text-base font-normal">
                          / {stats?.totalDays || 0} days
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 bg-error-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-error-700 h-2.5 rounded-full transition-all duration-700 ease-smooth"
                      style={{ width: `${absentPercent}%` }}
                    ></div>
                  </div>
                  <p className="text-right text-sm mt-1">
                    {absentPercent.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>

            {/* Working Hours Section */}
            <div className="px-6 pb-6">
              <div className="p-6 bg-[var(--bg-secondary)] p-6 rounded-[var(--radius-lg)] shadow-inner border border-[var(--border-light)]">
                <h3 className="text-lg font-medium mb-4 text-text-primary dark:text-text-on-dark flex items-center">
                  <Clock className="h-5 w-5 mr-2 text-bg-accent" />
                  Working Hours Summary
                  {viewMode === 'all' && stats?.usersCount > 0 && (
                    <span className="ml-2 text-sm bg-primary-100 text-primary-800 py-1 px-2 rounded-full">
                      {stats?.usersCount} users
                    </span>
                  )}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="status-info rounded-xl p-6 flex flex-col items-center justify-center">
                    <h4 className="text-sm font-medium mb-2">
                      Total Working Hours
                    </h4>
                    <p className="text-4xl font-bold">
                      {(stats?.totalWorkingHours || 0).toFixed(1)}
                    </p>
                    <p className="text-sm mt-1">hours logged</p>
                  </div>
                  <div className="bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-200 rounded-xl p-6 flex flex-col items-center justify-center border border-primary-200 dark:border-primary-800">
                    <h4 className="text-sm font-medium mb-2">
                      Average Daily Hours
                    </h4>
                    <p className="text-4xl font-bold">
                      {(stats?.presentDays || 0) > 0
                        ? (
                            (stats?.totalWorkingHours || 0) /
                            (stats?.presentDays || 1)
                          ).toFixed(1)
                        : '0.0'}
                    </p>
                    <p className="text-sm mt-1">hours per day</p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Card>
  )
}

export default AttendanceStats

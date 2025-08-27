import { useState, useEffect, useRef } from 'react'
import useAuth from '../../hooks/useAuth'
import Card from '../common/Card'
import Loading from '../common/Loading'
import UserService from '../../services/userService'
import AttendanceService from '../../services/attendanceService'
import {
  MapPin,
  X,
  Users,
  UserCheck,
  AlertTriangle,
  UserX,
  Calendar,
  FileDown,
  Filter,
  Clock,
  ChevronDown,
  LogIn,
  LogOut,
  Pointer,
  RefreshCw,
} from 'lucide-react'

const AttendanceTracker = () => {
  const { user } = useAuth()
  const [attendanceData, setAttendanceData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [allUsers, setAllUsers] = useState([])
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().setDate(new Date().getDate() - 30))
      .toISOString()
      .split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  })

  useEffect(() => {
    console.log('=== ATTENDANCE TRACKER DEBUG ===')
    console.log('User:', user)
    console.log('Selected User ID:', selectedUserId)
    console.log('Date Range:', dateRange)
    console.log('All Users:', allUsers.length)
  }, [user, selectedUserId, dateRange, allUsers])

  useEffect(() => {
    if (user && user.id) {
      setSelectedUserId(user.id)
    }

    if (user && (user.role === 'admin' || user.role === 'superadmin')) {
      fetchUsers()
    }
  }, [user])

  useEffect(() => {
    if (selectedUserId && user?.id) {
      fetchAttendanceData()
    }
  }, [dateRange, selectedUserId, user?.id])

  const fetchUsers = async () => {
    try {
      console.log('🔄 Fetching users...')
      setError(null)

      const users = await UserService.getUsers()
      console.log('✅ Users fetched successfully:', users)

      const userArray = Array.isArray(users) ? users : []
      setAllUsers(userArray)

      if (userArray.length === 0) {
        console.warn('⚠️ No users found')
      }
    } catch (error) {
      console.error('❌ Failed to fetch users:', error)
      setError(`Failed to load users: ${error.message}`)
    }
  }

  const fetchAttendanceData = async () => {
    if (!selectedUserId) {
      console.log('⏸️ No selected user ID, skipping fetch')
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      console.log('🔄 Fetching attendance data for:', {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        userId: selectedUserId,
        retryCount,
      })

      const response = await AttendanceService.getAttendanceByDateRange(
        dateRange.startDate,
        dateRange.endDate,
        selectedUserId
      )

      console.log('✅ Attendance data fetched successfully:', response)

      const data = Array.isArray(response) ? response : []

      setAttendanceData(data)
      setRetryCount(0) 

      if (data.length === 0) {
        console.log('ℹ️ No attendance records found for the selected criteria')
      }
    } catch (error) {
      console.error('❌ Failed to fetch attendance data:', error)
      const errorMessage = error.message || 'Unknown error occurred'
      setError(`Failed to load attendance data: ${errorMessage}`)
      setAttendanceData([])
      setRetryCount((prev) => prev + 1)
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = () => {
    console.log('🔄 Manual retry triggered')
    setError(null)
    fetchAttendanceData()
  }

  const handleDateChange = (e) => {
    const { name, value } = e.target
    console.log('📅 Date changed:', { name, value })
    setDateRange((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleUserChange = (userId) => {
    console.log('👤 User changed to:', userId)
    setSelectedUserId(userId)
    setDropdownOpen(false)
    setError(null) 
  }

  const calculateStatistics = () => {
    if (!Array.isArray(attendanceData) || attendanceData.length === 0) {
      return { total: 0, onTime: 0, late: 0, absent: 0 }
    }

    const total = attendanceData.length
    const onTime = attendanceData.filter(
      (record) => record.status === 'on-time'
    ).length
    const late = attendanceData.filter(
      (record) => record.status === 'late'
    ).length
    const absent = attendanceData.filter(
      (record) => record.status === 'absent'
    ).length

    return { total, onTime, late, absent }
  }

  const handleLocationClick = (locationData, type, record) => {
    if (locationData && locationData.latitude && locationData.longitude) {
      setSelectedLocation({
        ...locationData,
        type: type, 
        employeeName: record.fullName || record.name || 'Unknown',
        date: record.date,
        time:
          type === 'check-in' ? record.check_in_time : record.check_out_time,
      })
    }
  }

  const exportToCSV = () => {
    console.log('📊 Export to CSV requested')
    alert('Export functionality would be implemented here')
  }

  const getSelectedUserName = () => {
    if (!selectedUserId) return 'Select Employee'

    if (selectedUserId === user?.id) return 'My Attendance'

    const selectedUser = allUsers.find((u) => u.id === selectedUserId)
    return selectedUser
      ? selectedUser.fullName || selectedUser.name
      : 'Selected Employee'
  }

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A'

    try {
      let date = new Date(timeString)

      return date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      })
    } catch (error) {
      console.error('Error formatting time:', error)
      return 'Invalid time'
    }
  }
  
  const TimeCell = ({ time, locationData, type, record, label }) => {
    const hasLocation =
      locationData && locationData.latitude && locationData.longitude
      const timeDisplay = formatTime(time)
    if (!time) {
      return (
        <div className="flex items-center text-[var(--text-muted)]">
          <Clock size={14} className="mr-2 opacity-50" />
          <span>N/A</span>
        </div>
      )
    }

    return (
      <div className="flex items-center group">
        <div
          className={`flex items-center mr-2 ${
            type === 'check-in' ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {type === 'check-in' ? <LogIn size={14} /> : <LogOut size={14} />}
        </div>
        <div className="flex flex-col">
          <button
            onClick={() => handleLocationClick(locationData, type, record)}
            disabled={!hasLocation}
            className={`text-left text-sm font-medium transition-all duration-200 ${
              hasLocation
                ? 'text-[var(--bg-accent)] hover:text-[var(--bg-accent)]/80 cursor-pointer hover:underline'
                : 'text-[var(--text-primary)] cursor-default'
            }`}
          >
            {timeDisplay}
          </button>
          {hasLocation && (
            <div className="flex items-center mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <Pointer size={10} className="mr-1 text-[var(--bg-accent)]" />
              <span className="text-xs text-[var(--text-muted)]">
                {locationData.location_type || 'Unknown location'}
              </span>
            </div>
          )}
        </div>
      </div>
    )
  }

  const stats = calculateStatistics()
  const isAdmin = user && (user.role === 'admin' || user.role === 'superadmin')

  if (loading && attendanceData.length === 0 && !error) {
    return (
      <Card className="shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 border border-color-medium theme-transition">
        <div className="p-4">
          <div className="py-20">
            <Loading />
            <p className="text-center text-[var(--text-muted)] mt-4">
              Loading attendance data...
            </p>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <>
      <Card className="shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 border border-color-medium theme-transition">
        <div className="p-4">
          <div className="border-b border-gray-200 dark:border-gray-700 bg-gradient-primary shadow-md p-6 rounded-t-xl flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-bg-accent p-2 rounded-lg shadow-sm">
                <MapPin className="h-6 w-6 text-text-on-dark" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-brand-deep">
                  Attendance Tracker
                </h2>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Click on check-in/check-out times to view location details
                </p>
              </div>
            </div>
            <button
              onClick={handleRetry}
              disabled={loading}
              className="flex items-center space-x-2 px-3 py-2 bg-[var(--bg-accent)] text-white rounded-lg hover:bg-[var(--bg-accent)]/80 transition-colors disabled:opacity-50"
              title="Refresh data"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>

          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AlertTriangle className="h-5 w-5 text-red-600 mr-2 flex-shrink-0" />
                  <div>
                    <p className="text-red-800 dark:text-red-200 font-medium">
                      Error loading attendance data
                    </p>
                    <p className="text-red-700 dark:text-red-300 text-sm mt-1">
                      {error}
                    </p>
                    {retryCount > 0 && (
                      <p className="text-red-600 dark:text-red-400 text-xs mt-1">
                        Retry attempt: {retryCount}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={handleRetry}
                  disabled={loading}
                  className="ml-4 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors disabled:opacity-50 text-sm"
                >
                  {loading ? 'Retrying...' : 'Retry'}
                </button>
              </div>
            </div>
          )}

          <div
            className="bg-[var(--bg-secondary)] p-6 rounded-[var(--radius-lg)] shadow-inner border border-[var(--border-light)]"
            style={{ margin: '1.5rem 0' }}
          >
            <div className="flex items-center mb-4 text-text-secondary dark:text-text-secondary">
              <Filter size={16} className="mr-2" />
              <h3 className="text-sm font-medium">Filter Attendance Records</h3>
            </div>
            <div className="flex flex-wrap gap-4 items-end">
              {isAdmin && (
                <div className="relative">
                  <label className="block text-sm font-medium mb-2 text-[var(--text-muted)]">
                    Employee
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      className="border border-[var(--border-light)] rounded-[var(--radius-lg)] p-3 pr-10 flex items-center justify-between md:min-w-[200px] min-w-[155px] h-11 bg-[var(--bg-primary)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--bg-accent)] focus:border-[var(--bg-accent)] transition-all"
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                    >
                      <span className="truncate font-medium">
                        {getSelectedUserName()}
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-[var(--text-muted)] transition-transform duration-200 ${
                          dropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {dropdownOpen && (
                      <div className="absolute z-10 mt-1 w-full bg-[var(--bg-primary)] border border-[var(--border-light)] rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] max-h-60 overflow-auto">
                        <div
                          className="p-3 hover:bg-[var(--table-row-hover)] cursor-pointer border-b border-[var(--border-light)] font-medium text-[var(--bg-accent)]"
                          onClick={() => handleUserChange(user.id)}
                        >
                          My Attendance
                        </div>
                        {allUsers.map((userItem) => (
                          <div
                            key={userItem.id}
                            className="p-3 hover:bg-[var(--table-row-hover)] cursor-pointer transition-colors"
                            onClick={() => handleUserChange(userItem.id)}
                          >
                            {userItem.fullName ||
                              userItem.name ||
                              `User ${userItem.id}`}
                          </div>
                        ))}
                        {allUsers.length === 0 && (
                          <div className="p-3 text-[var(--text-muted)] text-center">
                            No users available
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-2 text-[var(--text-muted)]">
                  Start Date
                </label>
                <input
                  type="date"
                  name="startDate"
                  value={dateRange.startDate}
                  onChange={handleDateChange}
                  className="border border-[var(--border-light)] rounded-[var(--radius-lg)] p-3 h-11 bg-[var(--bg-primary)] text-[var(--text-primary)] focus:border-[var(--bg-accent)] focus:ring-2 focus:ring-[var(--bg-accent)] outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2 text-[var(--text-muted)]">
                  End Date
                </label>
                <input
                  type="date"
                  name="endDate"
                  value={dateRange.endDate}
                  onChange={handleDateChange}
                  className="border border-[var(--border-light)] rounded-[var(--radius-lg)] p-3 h-11 bg-[var(--bg-primary)] text-[var(--text-primary)] focus:border-[var(--bg-accent)] focus:ring-2 focus:ring-[var(--bg-accent)] outline-none transition-all"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-[var(--bg-primary)] p-6 rounded-xl text-center shadow-md border border-[var(--border-light)] hover:shadow-lg transition-all transform hover:scale-105">
              <div className="text-sm text-[var(--text-muted)] flex justify-center items-center space-x-2 mb-3">
                <Users size={18} className="text-[var(--bg-accent)]" />
                <span>Total Records</span>
              </div>
              <div className="text-3xl font-bold text-[var(--text-primary)]">
                {stats.total}
              </div>
            </div>
            <div className="status-success p-6 rounded-xl text-center shadow-md border border-status-success-border hover:shadow-lg transition-all transform hover:scale-105">
              <div className="text-sm text-status-success-text flex justify-center items-center space-x-2 mb-3">
                <UserCheck size={18} />
                <span>On Time</span>
              </div>
              <div className="text-3xl font-bold text-status-success-text">
                {stats.onTime}
              </div>
            </div>
            <div className="status-warning p-6 rounded-xl text-center shadow-md border border-status-warning-border hover:shadow-lg transition-all transform hover:scale-105">
              <div className="text-sm text-status-warning-text flex justify-center items-center space-x-2 mb-3">
                <AlertTriangle size={18} />
                <span>Late</span>
              </div>
              <div className="text-3xl font-bold text-status-warning-text">
                {stats.late}
              </div>
            </div>
            <div className="status-error p-6 rounded-xl text-center shadow-md border border-status-error-border hover:shadow-lg transition-all transform hover:scale-105">
              <div className="text-sm text-status-error-text flex justify-center items-center space-x-2 mb-3">
                <UserX size={18} />
                <span>Absent</span>
              </div>
              <div className="text-3xl font-bold text-status-error-text">
                {stats.absent}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-20">
              <Loading />
              <p className="text-center text-[var(--text-muted)] mt-4">
                Loading attendance records...
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-light)] shadow-md">
              <table className="min-w-full divide-y divide-[var(--border-light)]">
                <thead>
                  <tr className="bg-[var(--table-header-bg)]">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      <div className="flex items-center">
                        <Calendar size={14} className="mr-2" />
                        Date
                      </div>
                    </th>
                    {isAdmin && selectedUserId !== user.id && (
                      <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                        <div className="flex items-center">
                          <Users size={14} className="mr-2" />
                          Employee
                        </div>
                      </th>
                    )}
                    <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      <div className="flex items-center">
                        <LogIn size={14} className="mr-2 text-green-600" />
                        Check In
                      </div>
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      <div className="flex items-center">
                        <LogOut size={14} className="mr-2 text-red-600" />
                        Check Out
                      </div>
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      <div className="flex items-center">
                        <Clock size={14} className="mr-2" />
                        Working Hours
                      </div>
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-[var(--bg-primary)] divide-y divide-[var(--border-light)]">
                  {Array.isArray(attendanceData) &&
                  attendanceData.length > 0 ? (
                    attendanceData.map((record, index) => (
                      <tr
                        key={`${record.id || index}-${record.date}`}
                        className="hover:bg-[var(--table-row-hover)] transition-colors duration-150"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm font-medium text-[var(--text-primary)]">
                            <Calendar
                              size={14}
                              className="mr-2 text-[var(--bg-accent)]"
                            />
                            {new Date(record.date).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </div>
                        </td>
                        {isAdmin && selectedUserId !== user.id && (
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-[var(--text-primary)]">
                              {record.fullName || record.name || 'Unknown'}
                            </div>
                          </td>
                        )}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <TimeCell
                            time={record.check_in_time}
                            locationData={record.check_in_location}
                            type="check-in"
                            record={record}
                            label="Check In"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <TimeCell
                            time={record.check_out_time}
                            locationData={record.check_out_location}
                            type="check-out"
                            record={record}
                            label="Check Out"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-[var(--text-primary)]">
                            {record.workingHours || record.working_hours
                              ? `${(
                                  record.workingHours || record.working_hours
                                ).toFixed(2)} hrs`
                              : 'N/A'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`px-3 py-1 inline-flex text-xs leading-5 font-medium rounded-full transition-all ${
                              record.status === 'on-time'
                                ? 'status-success'
                                : record.status === 'late'
                                ? 'status-warning'
                                : 'status-error'
                            }`}
                          >
                            {record.status === 'on-time'
                              ? 'On Time'
                              : record.status === 'late'
                              ? 'Late'
                              : 'Absent'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={
                          isAdmin && selectedUserId !== user.id ? '6' : '5'
                        }
                        className="px-6 py-16 text-center"
                      >
                        <div className="flex flex-col items-center justify-center">
                          <Calendar
                            size={48}
                            className="text-[var(--text-muted)] opacity-20 mb-4"
                          />
                          <h3 className="text-lg font-medium text-[var(--text-primary)] mb-2">
                            No Records Found
                          </h3>
                          <p className="text-[var(--text-muted)] mb-4">
                            No attendance records found for the selected date
                            range.
                          </p>
                          {error ? (
                            <button
                              onClick={handleRetry}
                              disabled={loading}
                              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
                            >
                              <RefreshCw
                                size={16}
                                className={loading ? 'animate-spin' : ''}
                              />
                              <span>
                                {loading ? 'Retrying...' : 'Try Again'}
                              </span>
                            </button>
                          ) : (
                            <p className="text-[var(--text-muted)] text-sm">
                              Try adjusting your date range or check back later.
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {selectedLocation && (
        <LocationModal
          location={selectedLocation}
          onClose={() => setSelectedLocation(null)}
        />
      )}
    </>
  )
}

const LocationModal = ({ location, onClose }) => {
  const mapContainer = useRef(null)
  const map = useRef(null)
  const marker = useRef(null)

  useEffect(() => {
    if (location?.latitude && location?.longitude) {
      if (map.current) {
        map.current.dispose()
        map.current = null
      }

      if (mapContainer.current && !map.current) {
        const platform = new H.service.Platform({
          apikey: '2KPupkATKtdLAb5r0EQsVlJp3I-lLs0nmTxmwxV0NuI',
        })

        const defaultLayers = platform.createDefaultLayers()

        map.current = new H.Map(
          mapContainer.current,
          defaultLayers.vector.normal.map,
          {
            center: { lat: location.latitude, lng: location.longitude },
            zoom: 16,
            pixelRatio: window.devicePixelRatio || 1,
          }
        )

        const onResize = () => map.current.getViewPort().resize()
        window.addEventListener('resize', onResize)

        const behavior = new H.mapevents.Behavior(
          new H.mapevents.MapEvents(map.current)
        )

        const ui = H.ui.UI.createDefault(map.current, defaultLayers)

        const employeePosition = {
          lat: location.latitude,
          lng: location.longitude,
        }
        marker.current = new H.map.Marker(employeePosition)
        map.current.addObject(marker.current)

        return () => {
          window.removeEventListener('resize', onResize)
          if (map.current) {
            map.current.dispose()
            map.current = null
          }
        }
      }
    }
  }, [location])

  if (!location) return null

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div className="bg-[var(--bg-primary)] rounded-[var(--radius-xl)] p-6 max-w-4xl w-full relative shadow-[var(--shadow-lg)] border border-[var(--border-light)] max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-2 rounded-full hover:bg-[var(--table-row-hover)] transition-all z-10"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="flex items-center mb-6 pr-12">
          <div
            className={`p-3 rounded-[var(--radius-lg)] mr-4 ${
              location.type === 'check-in'
                ? 'bg-green-100 dark:bg-green-900/30'
                : 'bg-red-100 dark:bg-red-900/30'
            }`}
          >
            {location.type === 'check-in' ? (
              <LogIn size={24} className="text-green-600 dark:text-green-400" />
            ) : (
              <LogOut size={24} className="text-red-600 dark:text-red-400" />
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-1">
              {location.type === 'check-in' ? 'Check-in' : 'Check-out'} Location
            </h2>
            <p className="text-[var(--text-muted)]">
              {location.employeeName} •{' '}
              {new Date(location.date).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="w-full h-96 rounded-[var(--radius-lg)] overflow-hidden border border-[var(--border-light)] shadow-inner mb-6">
          <div ref={mapContainer} className="w-full h-full" />
        </div>

        <div className="bg-[var(--bg-secondary)] p-6 rounded-[var(--radius-lg)] border border-[var(--border-light)]">
          <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center">
            <MapPin size={18} className="mr-2 text-[var(--bg-accent)]" />
            Location Details
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                  Time
                </label>
                <p className="text-[var(--text-primary)] font-medium">
                  {location.time
                    ? new Date(location.time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })
                    : 'N/A'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                  Location Type
                </label>
                <p className="text-[var(--text-primary)] font-medium">
                  {location.location_type || 'Unknown'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-muted)] mb-1">
                  Coordinates
                </label>
                <div className="text-[var(--text-primary)] font-mono text-sm">
                  <p>Lat: {location.latitude}</p>
                  <p>Lng: {location.longitude}</p>
                </div>
              </div>
            </div>
          </div>

          {location.address && (
            <div className="mt-6 pt-4 border-t border-[var(--border-light)]">
              <label className="block text-sm font-medium text-[var(--text-muted)] mb-2">
                Address
              </label>
              <p className="text-[var(--text-primary)] leading-relaxed">
                {location.address}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AttendanceTracker

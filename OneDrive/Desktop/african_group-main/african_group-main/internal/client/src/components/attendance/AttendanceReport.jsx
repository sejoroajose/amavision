import { useState, useEffect } from 'react'
import useAuth from '../../hooks/useAuth'
import attendanceService from '../../services/attendanceService'
import Card from '../common/Card'
import Button from '../common/Button'
import Loading from '../common/Loading'
import userService from '../../services/userService'
import { formatDate, exportToCSV } from '../../utils/helpers'
import {
  Calendar,
  FileDown,
  Clock,
  UserCheck,
  UserX,
  AlertTriangle,
  Filter,
  BarChart,
} from 'lucide-react'
import departmentService from '../../services/departmentService'

const AttendanceReport = () => {
  const { user } = useAuth()
  const [summaryData, setSummaryData] = useState([])
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [filterType, setFilterType] = useState('all')
  const [filters, setFilters] = useState({
    startDate: new Date(new Date().setDate(new Date().getDate() - 30))
      .toISOString()
      .split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    department: '',
    users: [],
  })
  const [departments, setDepartments] = useState([])

  const isAdmin = user?.role === 'admin' || user?.role === 'hr'

  useEffect(() => {
    fetchDepartments()
    if (isAdmin) {
      fetchUsers()
    }
    fetchSummaryData()
  }, [])

  useEffect(() => {
    fetchSummaryData()
  }, [filters, filterType])

  const fetchDepartments = async () => {
    try {
      const deptData = await departmentService.getAllDepartments()
      setDepartments(deptData)
    } catch (error) {
      console.error('Failed to fetch departments:', error)
    }
  }

  const fetchUsers = async () => {
    try {
      const userData = await userService.getUsers()
      setUsers(userData)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    }
  }

  const fetchSummaryData = async () => {
    setLoading(true)
    try {
      if (isAdmin) {
        if (filterType === 'department' && filters.department) {
          const departmentId =
            typeof filters.department === 'object'
              ? filters.department.id
              : filters.department
          const data = await attendanceService.getGroupStats(
            filters.startDate,
            filters.endDate,
            departmentId
          )
          setSummaryData(data.users || [])
        } else if (filterType === 'users' && filters.users.length > 0) {
          const data = await attendanceService.getGroupStats(
            filters.startDate,
            filters.endDate,
            null,
            filters.users
          )
          setSummaryData(data.users || []) 
        } else {
          const data = await attendanceService.getGroupStats(
            filters.startDate,
            filters.endDate
          )
          setSummaryData(data.users || []) 
        }
      } else {
        const data = await attendanceService.getAttendanceStats(
          filters.startDate,
          filters.endDate,
          user.id
        )
        setSummaryData(data || [])
      }
    } catch (error) {
      console.error('Failed to fetch attendance report:', error)
      setSummaryData([])
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (e) => {
    const { name, value } = e.target
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleUserChange = (e) => {
    const selectedOptions = Array.from(
      e.target.selectedOptions,
      (option) => option.value
    )
    setFilters((prev) => ({
      ...prev,
      users: selectedOptions,
    }))
  }

  const calculateWorkingDays = (startDate, endDate) => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    let workingDays = 0

    const currentDate = new Date(start)
    while (currentDate <= end) {
      const dayOfWeek = currentDate.getDay()
      // 0 = Sunday, 6 = Saturday - exclude weekends
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        workingDays++
      }
      currentDate.setDate(currentDate.getDate() + 1)
    }

    return workingDays
  }

  const calculateOverallSummary = () => {
    const totalDays = calculateWorkingDays(filters.startDate, filters.endDate)

    if (!summaryData.length)
      return { totalDays, onTime: 0, late: 0, absent: 0, totalHours: 0 }

    const onTime = summaryData.reduce(
      (acc, employee) => acc + employee.onTimeDays,
      0
    )
    const late = summaryData.reduce(
      (acc, employee) => acc + employee.lateDays,
      0
    )
    const absent = summaryData.reduce(
      (acc, employee) => acc + employee.absentDays,
      0
    )
    const totalHours = summaryData.reduce(
      (acc, employee) => acc + parseFloat(employee.totalWorkingHours),
      0
    )

    return { totalDays, onTime, late, absent, totalHours }
  }

  const handleExport = () => {
    const csvData = summaryData.map((employee) => ({
      'Employee ID': employee.employeeId || 'N/A',
      'Employee Name': employee.name || 'N/A',
      'Total Days': employee.totalDays,
      'Present Days': employee.presentDays,
      'On-Time Days': employee.onTimeDays,
      'Late Days': employee.lateDays,
      'Absent Days': employee.absentDays,
      'Total Working Hours': employee.totalWorkingHours,
      'Average Daily Hours': employee.avgDailyHours,
    }))
    exportToCSV(
      csvData,
      `Attendance_Report_${filters.startDate}_to_${filters.endDate}`
    )
  }

  const summary = calculateOverallSummary()

  return (
    <Card className="shadow-lg hover:shadow-xl transition-all theme-transition">
      <div className="p-0">
        <div className="header p-5 rounded-t-xl flex items-center space-x-3 mb-6">
          <BarChart className="h-6 w-6 text-green-400" />
          <h2 className="text-2xl font-bold text-brand-deep">
            Monthly Attendance Summary
          </h2>
        </div>

        <div className="p-6 bg-bg-secondary dark:bg-bg-tertiary rounded-lg mx-4 mb-6 border border-color-medium">
          <div className="flex items-center mb-4">
            <Filter size={18} className="text-text-secondary mr-2" />
            <h3 className="text-lg font-semibold">Filters</h3>
          </div>

          <div className="flex flex-wrap gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-text-secondary">
                Start Date
              </label>
              <input
                type="date"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
                className="border themed-border rounded-lg p-2 focus:border-bg-accent focus:ring focus:ring-opacity-50 focus:ring-green-300 dark:focus:ring-green-800 theme-transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-text-secondary">
                End Date
              </label>
              <input
                type="date"
                name="endDate"
                value={filters.endDate}
                onChange={handleFilterChange}
                className="border themed-border rounded-lg p-2 focus:border-bg-accent focus:ring focus:ring-opacity-50 focus:ring-green-300 dark:focus:ring-green-800 theme-transition"
              />
            </div>
            {isAdmin && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2 text-text-secondary">
                    Filter By
                  </label>
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="border themed-border rounded-lg p-2 focus:border-bg-accent focus:ring focus:ring-opacity-50 focus:ring-green-300 dark:focus:ring-green-800 theme-transition"
                  >
                    <option value="all">All Users</option>
                    <option value="department">Department</option>
                    <option value="users">Specific Users</option>
                  </select>
                </div>
                {filterType === 'department' && (
                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-secondary">
                      Department
                    </label>
                    <select
                      name="department"
                      value={filters.department}
                      onChange={handleFilterChange}
                      className="border themed-border rounded-lg p-2 focus:border-bg-accent focus:ring focus:ring-opacity-50 focus:ring-green-300 dark:focus:ring-green-800 theme-transition"
                    >
                      <option value="">Select Department</option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {filterType === 'users' && (
                  <div>
                    <label className="block text-sm font-medium mb-2 text-text-secondary">
                      Users
                    </label>
                    <select
                      multiple
                      name="users"
                      value={filters.users}
                      onChange={handleUserChange}
                      className="border themed-border rounded-lg p-2 h-32 focus:border-bg-accent focus:ring focus:ring-opacity-50 focus:ring-green-300 dark:focus:ring-green-800 theme-transition"
                    >
                      {users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.fullName || user.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
            <div className="flex items-end">
              <Button
                onClick={handleExport}
                disabled={loading || !summaryData.length}
                className="btn-primary flex items-center space-x-2 px-4 py-2"
              >
                <FileDown size={18} />
                <span>Export to CSV</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 px-4">
          <div className="card theme-transition p-4 text-center flex flex-col items-center justify-center">
            <div className="bg-gray-200 dark:bg-gray-700 p-2 rounded-full mb-2">
              <Clock size={20} className="text-text-secondary" />
            </div>
            <div className="text-sm text-text-tertiary mb-1">
              Total Working Days
            </div>
            <div className="text-2xl font-bold">{summary.totalDays}</div>
          </div>
          <div className="card theme-transition p-4 text-center flex flex-col items-center justify-center border-l-4 border-green-500">
            <div className="bg-green-100 dark:bg-green-900 p-2 rounded-full mb-2">
              <UserCheck
                size={20}
                className="text-green-600 dark:text-green-300"
              />
            </div>
            <div className="text-sm text-green-600 dark:text-green-300 mb-1">
              On Time
            </div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-300">
              {summary.onTime}
            </div>
          </div>
          <div className="card theme-transition p-4 text-center flex flex-col items-center justify-center border-l-4 border-yellow-500">
            <div className="bg-yellow-100 dark:bg-yellow-900 p-2 rounded-full mb-2">
              <AlertTriangle
                size={20}
                className="text-yellow-600 dark:text-yellow-300"
              />
            </div>
            <div className="text-sm text-yellow-600 dark:text-yellow-300 mb-1">
              Late
            </div>
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-300">
              {summary.late}
            </div>
          </div>
          <div className="card theme-transition p-4 text-center flex flex-col items-center justify-center border-l-4 border-red-500">
            <div className="bg-red-100 dark:bg-red-900 p-2 rounded-full mb-2">
              <UserX size={20} className="text-red-600 dark:text-red-300" />
            </div>
            <div className="text-sm text-red-600 dark:text-red-300 mb-1">
              Absent
            </div>
            <div className="text-2xl font-bold text-red-600 dark:text-red-300">
              {summary.absent}
            </div>
          </div>
        </div>

        {/* Table Section */}
        <div className="px-4 pb-6">
          {loading ? (
            <Loading />
          ) : (
            <div className="overflow-hidden rounded-lg border themed-border shadow-md">
              <table className="min-w-full divide-y themed-border">
                <thead>
                  <tr>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      Employee ID
                    </th>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      Employee Name
                    </th>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      Total Days
                    </th>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      On Time
                    </th>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      Late
                    </th>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      Absent
                    </th>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      Total Hours
                    </th>
                    <th className="px-6 py-3 bg-table-header-bg text-left text-xs font-medium text-text-secondary uppercase tracking-wider border-b themed-border">
                      Avg Daily Hours
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-bg-primary divide-y themed-border">
                  {summaryData.length > 0 ? (
                    summaryData.map((employee) => (
                      <tr
                        key={employee.userId}
                        className="hover:bg-table-row-hover transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {employee.employeeId || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {employee.name || 'N/A'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {employee.totalDays}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full status-success">
                            {employee.onTimeDays}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full status-warning">
                            {employee.lateDays}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full status-error">
                            {employee.absentDays}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {employee.totalWorkingHours.toFixed(2)} hrs
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          {employee.avgDailyHours} hrs
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="8"
                        className="px-6 py-10 text-center text-sm text-text-muted"
                      >
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <Calendar
                            size={32}
                            className="text-text-muted opacity-50"
                          />
                          <p>
                            No attendance summary data found for the selected
                            filters.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

export default AttendanceReport


/**
 * Generate HTML template for morning sign-in report
 * @param {Array} attendanceData - Array of employee attendance records
 * @param {string} date - Report date (YYYY-MM-DD)
 * @param {boolean} isHoliday - Whether the date is a holiday
 * @param {Object} holiday - Holiday information
 * @returns {string} HTML content for email
 */
export const generateMorningReportHTML = (
  attendanceData,
  date,
  isHoliday = false,
  holiday = null
) => {
  const totalEmployees = attendanceData.length
  const presentEmployees = attendanceData.filter(
    (emp) => emp.status !== 'absent'
  ).length
  const onTimeEmployees = attendanceData.filter(
    (emp) => emp.status === 'on-time'
  ).length
  const lateEmployees = attendanceData.filter(
    (emp) => emp.status === 'late'
  ).length
  const absentEmployees = attendanceData.filter(
    (emp) => emp.status === 'absent'
  ).length

  const formatTime = (timestamp) => {
    return timestamp
      ? new Date(timestamp).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      : 'N/A'
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>African Group - Morning Attendance Report</title>
    <style>
        ${getCommonEmailStyles()}
        
        .header {
            background: linear-gradient(135deg, #404040 0%, #2d2d2d 100%);
            color: white;
            padding: 30px;
            text-align: center;
            position: relative;
        }
        
        .stat-card.present { border-left-color: #8BC34A; }
        .stat-card.on-time { border-left-color: #8BC34A; }
        .stat-card.late { border-left-color: #FF9800; }
        .stat-card.absent { border-left-color: #E53935; }
        
        ${
          isHoliday
            ? `
        .holiday-banner {
            background: linear-gradient(45deg, #ff6b6b, #ee5a52);
            color: white;
            padding: 15px;
            text-align: center;
            font-weight: bold;
            font-size: 1.1em;
        }
        `
            : ''
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🌅 African Group - Morning Attendance</h1>
            <div class="date-info">${formatDate(date)}</div>
            <div class="report-time">Generated at ${new Date().toLocaleTimeString(
              'en-US',
              { hour12: true }
            )}</div>
        </div>
        
        ${
          isHoliday
            ? `
        <div class="holiday-banner">
            🎉 Today is a Holiday: ${holiday?.name || 'Public Holiday'} 🎉
        </div>
        `
            : ''
        }
        
        <div class="stats-container">
            <div class="stat-card present">
                <div class="stat-number">${presentEmployees}</div>
                <div class="stat-label">Present</div>
            </div>
            <div class="stat-card on-time">
                <div class="stat-number">${onTimeEmployees}</div>
                <div class="stat-label">On Time</div>
            </div>
            <div class="stat-card late">
                <div class="stat-number">${lateEmployees}</div>
                <div class="stat-label">Late</div>
            </div>
            <div class="stat-card absent">
                <div class="stat-number">${absentEmployees}</div>
                <div class="stat-label">Absent</div>
            </div>
        </div>
        
        <div class="attendance-table">
            <div class="table-header">
                📋 Individual Attendance Records (${totalEmployees} employees)
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Employee ID</th>
                        <th>Name</th>
                        <th>Check-in Time</th>
                        <th>Status</th>
                        <th>Location</th>
                    </tr>
                </thead>
                <tbody>
                    ${attendanceData
                      .map(
                        (employee) => `
                        <tr>
                            <td><strong>${employee.employee_id}</strong></td>
                            <td>${employee.name}</td>
                            <td>${formatTime(employee.check_in_time)}</td>
                            <td>
                                <span class="status-badge status-${
                                  employee.status
                                }">
                                    ${
                                      employee.status === 'on-time'
                                        ? '✅ On Time'
                                        : employee.status === 'late'
                                        ? '⏰ Late'
                                        : employee.status === 'absent'
                                        ? '❌ Absent'
                                        : employee.status === 'holiday'
                                        ? '🎉 Holiday'
                                        : employee.status
                                    }
                                </span>
                            </td>
                            <td>
                                ${
                                  employee.check_in_location?.location_type ===
                                  'office'
                                    ? '🏢 Office'
                                    : employee.check_in_location
                                        ?.location_type === 'remote'
                                    ? '🏠 Remote'
                                    : employee.check_in_location?.address
                                    ? `📍 ${employee.check_in_location.address.substring(
                                        0,
                                        30
                                      )}...`
                                    : 'N/A'
                                }
                            </td>
                        </tr>
                    `
                      )
                      .join('')}
                </tbody>
            </table>
        </div>
        
        ${getEmailFooter()}
    </div>
</body>
</html>
  `
}

/**
 * Generate HTML template for evening sign-out report
 * @param {Array} attendanceData - Array of employee attendance records
 * @param {string} date - Report date (YYYY-MM-DD)
 * @returns {string} HTML content for email
 */
export const generateEveningReportHTML = (attendanceData, date) => {
  const totalEmployees = attendanceData.length
  const checkedOutEmployees = attendanceData.filter(
    (emp) => emp.check_out_time
  ).length
  const stillInOffice = attendanceData.filter(
    (emp) => emp.check_in_time && !emp.check_out_time
  ).length
  const avgWorkingHours =
    attendanceData.reduce((sum, emp) => sum + (emp.working_hours || 0), 0) /
      totalEmployees || 0

  const formatTime = (timestamp) => {
    return timestamp
      ? new Date(timestamp).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      : 'N/A'
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatHours = (hours) => {
    if (!hours) return '0h 0m'
    const h = Math.floor(hours)
    const m = Math.round((hours - h) * 60)
    return `${h}h ${m}m`
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>African Group - Evening Attendance Report</title>
    <style>
        ${getCommonEmailStyles()}
        
        .header {
            background: linear-gradient(135deg, #404040 0%, #2d2d2d 100%);
            color: white;
            padding: 30px;
            text-align: center;
            position: relative;
        }
        
        .stat-card.checked-out { border-left-color: #8BC34A; }
        .stat-card.still-in { border-left-color: #FF9800; }
        .stat-card.avg-hours { border-left-color: #8BC34A; }
        .stat-card.total { border-left-color: #404040; }
        
        .hours-badge {
            padding: 6px 12px;
            border-radius: 15px;
            font-weight: bold;
            font-size: 0.9em;
        }
        
        .hours-good {
            background: #d4edda;
            color: #155724;
        }
        
        .hours-short {
            background: #fff3cd;
            color: #856404;
        }
        
        .hours-overtime {
            background: #d1ecf1;
            color: #0c5460;
        }
        
        .status-completed {
            background: #d4edda;
            color: #155724;
        }
        
        .status-in-progress {
            background: #fff3cd;
            color: #856404;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🌆 African Group - Evening Report</h1>
            <div class="date-info">${formatDate(date)}</div>
            <div class="report-time">Generated at ${new Date().toLocaleTimeString(
              'en-US',
              { hour12: true }
            )}</div>
        </div>
        
        <div class="stats-container">
            <div class="stat-card checked-out">
                <div class="stat-number">${checkedOutEmployees}</div>
                <div class="stat-label">Checked Out</div>
            </div>
            <div class="stat-card still-in">
                <div class="stat-number">${stillInOffice}</div>
                <div class="stat-label">Still In Office</div>
            </div>
            <div class="stat-card avg-hours">
                <div class="stat-number">${formatHours(avgWorkingHours)}</div>
                <div class="stat-label">Avg Hours</div>
            </div>
            <div class="stat-card total">
                <div class="stat-number">${totalEmployees}</div>
                <div class="stat-label">Total Present</div>
            </div>
        </div>
        
        <div class="attendance-table">
            <div class="table-header">
                📊 Daily Work Summary (${totalEmployees} employees)
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Employee ID</th>
                        <th>Name</th>
                        <th>Check-in</th>
                        <th>Check-out</th>
                        <th>Hours Worked</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${attendanceData
                      .map((employee) => {
                        const hours = employee.working_hours || 0
                        const hoursClass =
                          hours >= 8
                            ? 'hours-good'
                            : hours >= 6
                            ? 'hours-short'
                            : hours > 8
                            ? 'hours-overtime'
                            : 'hours-short'
                        const status = employee.check_out_time
                          ? 'completed'
                          : employee.check_in_time
                          ? 'in-progress'
                          : 'absent'

                        return `
                        <tr>
                            <td><strong>${employee.employee_id}</strong></td>
                            <td>${employee.name}</td>
                            <td>${formatTime(employee.check_in_time)}</td>
                            <td>${formatTime(employee.check_out_time)}</td>
                            <td>
                                <span class="hours-badge ${hoursClass}">
                                    ${formatHours(hours)}
                                </span>
                            </td>
                            <td>
                                <span class="status-badge status-${status}">
                                    ${
                                      status === 'completed'
                                        ? '✅ Completed'
                                        : status === 'in-progress'
                                        ? '🔄 In Progress'
                                        : '❌ Absent'
                                    }
                                </span>
                            </td>
                        </tr>
                        `
                      })
                      .join('')}
                </tbody>
            </table>
        </div>
        
        ${getEmailFooter()}
    </div>
</body>
</html>
  `
}

/**
 * Common CSS styles for all email templates
 * @returns {string} CSS styles
 */
const getCommonEmailStyles = () => {
  return `
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Arial', sans-serif;
            line-height: 1.6;
            color: #333;
            background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
            min-height: 100vh;
            padding: 20px;
        }
        
        .container {
            max-width: 900px;
            margin: 0 auto;
            background: white;
            border-radius: 15px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        
        .header h1 {
            font-size: 2.5em;
            margin-bottom: 10px;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        
        .date-info {
            font-size: 1.2em;
            margin-bottom: 15px;
            font-weight: 300;
        }
        
        .report-time {
            font-size: 0.9em;
            opacity: 0.9;
        }
        
        .stats-container {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 30px;
            background: #f8f9fa;
        }
        
        .stat-card {
            background: white;
            padding: 25px;
            border-radius: 12px;
            text-align: center;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            transition: transform 0.3s ease;
            border-left: 4px solid;
        }
        
        .stat-card:hover {
            transform: translateY(-5px);
        }
        
        .stat-number {
            font-size: 2.5em;
            font-weight: bold;
            margin-bottom: 5px;
            color: #2c3e50;
        }
        
        .stat-label {
            color: #7f8c8d;
            font-size: 0.9em;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .attendance-table {
            margin: 30px;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }
        
        .table-header {
            background: linear-gradient(135deg, #404040 0%, #2d2d2d 100%);
            color: white;
            padding: 20px;
            font-size: 1.3em;
            font-weight: bold;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            background: white;
        }
        
        th {
            background: #ecf0f1;
            padding: 15px;
            text-align: left;
            font-weight: 600;
            color: #2c3e50;
            border-bottom: 2px solid #bdc3c7;
        }
        
        td {
            padding: 15px;
            border-bottom: 1px solid #ecf0f1;
        }
        
        tr:hover {
            background: #f8f9fa;
        }
        
        .status-badge {
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 0.8em;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
        .status-on-time {
            background: #d4edda;
            color: #155724;
        }
        
        .status-late {
            background: #fff3cd;
            color: #856404;
        }
        
        .status-absent {
            background: #f8d7da;
            color: #721c24;
        }
        
        .status-holiday {
            background: #cce7ff;
            color: #0066cc;
        }
        
        .footer {
            background: #404040;
            color: white;
            padding: 25px;
            text-align: center;
        }
        
        .footer p {
            margin-bottom: 10px;
        }
        
        .generated-time {
            font-size: 0.9em;
            opacity: 0.8;
        }
        
        @media (max-width: 600px) {
            .stats-container {
                grid-template-columns: repeat(2, 1fr);
                gap: 15px;
                padding: 20px;
            }
            
            .attendance-table {
                margin: 20px 15px;
            }
            
            table {
                font-size: 0.9em;
            }
            
            th, td {
                padding: 10px 8px;
            }
        }
  `
}

/**
 * Common footer for all email templates
 * @returns {string} Footer HTML
 */
const getEmailFooter = () => {
  return `
        <div class="footer">
            <p><strong>African Group - Automated Attendance Management System</strong></p>
            <p>SURVEYING | MAPPING | REAL ESTATE | CONSTRUCTION | AGRO</p>
            <p class="generated-time">Report generated on ${new Date().toLocaleString()}</p>
        </div>
  `
}

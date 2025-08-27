import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Card from '../common/Card'
import Loading from '../common/Loading'
import useTrainingService from '../../services/trainingService'
import useAuth from '../../hooks/useAuth'

const StaffTrainingDashboard = () => {
  const [trainingData, setTrainingData] = useState({
    inProgress: [],
    recommended: [],
    completed: [],
    departmentProgress: [],
    upcomingDeadlines: [],
  })
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('staff') // 'staff' or 'manager'
  const { user } = useAuth()
  const { getStaffTrainingData, getManagerTrainingData } = useTrainingService()

  useEffect(() => {
    const fetchTrainingData = async () => {
      setLoading(true)
      try {
        let data
        if (view === 'staff' || !user.isManager) {
          data = await getStaffTrainingData()
        } else {
          data = await getManagerTrainingData()
        }
        setTrainingData(data)
      } catch (error) {
        console.error('Failed to fetch training data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTrainingData()
  }, [view, user.isManager, getStaffTrainingData, getManagerTrainingData])

  if (loading) return <Loading />

  const ProgressBar = ({ percentage }) => (
    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
      <div
        className="bg-green-600 h-2.5 rounded-full"
        style={{ width: `${percentage}%` }}
      ></div>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Training Dashboard</h1>

        {user.isManager && (
          <div className="flex space-x-2">
            <button
              onClick={() => setView('staff')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                view === 'staff'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
              }`}
            >
              My Training
            </button>
            <button
              onClick={() => setView('manager')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                view === 'manager'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
              }`}
            >
              Team Overview
            </button>
          </div>
        )}
      </div>

      {view === 'staff' && (
        <>
          {/* In Progress Courses */}
          <section>
            <h2 className="text-xl font-semibold mb-4">In Progress</h2>
            {trainingData.inProgress.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trainingData.inProgress.map((course) => (
                  <motion.div
                    key={course.id}
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <Card>
                      <div className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <h3 className="font-medium">{course.title}</h3>
                          <span className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs px-2 py-0.5 rounded-full">
                            {course.category}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span>{course.progress}%</span>
                          </div>
                          <ProgressBar percentage={course.progress} />
                        </div>
                        <div className="flex justify-between items-center pt-2">
                          <span className="text-sm text-gray-600 dark:text-gray-300">
                            Last accessed:{' '}
                            {new Date(course.lastAccessed).toLocaleDateString()}
                          </span>
                          <Link
                            to={`/training/course/${course.id}`}
                            className="text-green-600 dark:text-green-400 font-medium hover:underline"
                          >
                            Continue →
                          </Link>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400">
                No courses in progress.
              </p>
            )}
          </section>

          {/* Recommended Courses */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Recommended For You</h2>
            {trainingData.recommended.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {trainingData.recommended.map((course) => (
                  <motion.div
                    key={course.id}
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <Card>
                      <div className="p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <h3 className="font-medium">{course.title}</h3>
                          <span className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs px-2 py-0.5 rounded-full">
                            {course.category}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                          {course.description}
                        </p>
                        <div className="flex justify-between items-center pt-2">
                          <span className="text-sm text-gray-600 dark:text-gray-300">
                            {course.duration} mins
                          </span>
                          <Link
                            to={`/training/course/${course.id}`}
                            className="text-green-600 dark:text-green-400 font-medium hover:underline"
                          >
                            Start Course →
                          </Link>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400">
                No recommended courses at this time.
              </p>
            )}
          </section>

          {/* Completed Courses */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Completed Courses</h2>
            {trainingData.completed.length > 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Course
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Completion Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Score
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Certificate
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {trainingData.completed.map((course) => (
                      <tr key={course.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium">
                            {course.title}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            {course.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {new Date(course.completedAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {course.score}%
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <a
                            href="#"
                            className="text-green-600 dark:text-green-400 hover:underline text-sm"
                          >
                            Download
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400">
                No completed courses yet.
              </p>
            )}
          </section>
        </>
      )}

      {view === 'manager' && user.isManager && (
        <>
          {/* Team Training Overview */}
          <section>
            <h2 className="text-xl font-semibold mb-4">
              Department Training Progress
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <div className="p-4">
                  <h3 className="font-medium mb-4">
                    Compliance Training Status
                  </h3>
                  <div className="space-y-4">
                    {trainingData.departmentProgress.map((item) => (
                      <div key={item.name} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{item.name}</span>
                          <span>{item.completePercentage}%</span>
                        </div>
                        <ProgressBar percentage={item.completePercentage} />
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              <Card>
                <div className="p-4">
                  <h3 className="font-medium mb-4">
                    Team Members By Completion Status
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full bg-green-500 mr-2"></div>
                      <span className="text-sm">
                        Completed All Required (8)
                      </span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full bg-yellow-500 mr-2"></div>
                      <span className="text-sm">In Progress (5)</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-3 h-3 rounded-full bg-red-500 mr-2"></div>
                      <span className="text-sm">Not Started (2)</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </section>

          {/* Team Members Training Status */}
          <section>
            <h2 className="text-xl font-semibold mb-4">
              Team Members Training Status
            </h2>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Employee
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Completed
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      In Progress
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Not Started
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Overall Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {trainingData.departmentProgress.map((item) => (
                    <tr key={item.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center">
                            <span className="text-xs font-medium">
                              {item.name
                                .split(' ')
                                .map((n) => n[0])
                                .join('')}
                            </span>
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium">
                              {item.name}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {item.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">{item.role}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">{item.completed}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">{item.inProgress}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm">{item.notStarted}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                          ${
                            item.completePercentage === 100
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : item.completePercentage >= 50
                              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}
                        >
                          {item.completePercentage === 100
                            ? 'Completed'
                            : item.completePercentage > 0
                            ? 'In Progress'
                            : 'Not Started'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Upcoming Training Deadlines */}
          <section>
            <h2 className="text-xl font-semibold mb-4">
              Upcoming Training Deadlines
            </h2>
            {trainingData.upcomingDeadlines.length > 0 ? (
              <Card>
                <div className="p-4">
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {trainingData.upcomingDeadlines.map((deadline) => (
                      <div
                        key={deadline.id}
                        className="py-3 flex justify-between items-center"
                      >
                        <div>
                          <h4 className="font-medium">{deadline.course}</h4>
                          <div className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                            Due:{' '}
                            {new Date(deadline.dueDate).toLocaleDateString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <span
                            className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full 
                            ${
                              new Date(deadline.dueDate) - new Date() <
                              7 * 24 * 60 * 60 * 1000
                                ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                            }`}
                          >
                            {new Date(deadline.dueDate) - new Date() <
                            7 * 24 * 60 * 60 * 1000
                              ? 'Urgent'
                              : 'Upcoming'}
                          </span>
                          <div className="text-sm mt-1">
                            {deadline.completedCount} of {deadline.totalCount}{' '}
                            completed
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ) : (
              <p className="text-gray-500 dark:text-gray-400">
                No upcoming deadlines.
              </p>
            )}
          </section>

          {/* Training Metrics */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Training Metrics</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <div className="p-4 text-center">
                  <h3 className="text-gray-500 dark:text-gray-400 text-sm uppercase">
                    Department Completion Rate
                  </h3>
                  <div className="mt-2 text-3xl font-bold">
                    {trainingData.departmentProgress.reduce(
                      (sum, item) => sum + item.completePercentage,
                      0
                    ) / (trainingData.departmentProgress.length || 1)}
                    %
                  </div>
                </div>
              </Card>
              <Card>
                <div className="p-4 text-center">
                  <h3 className="text-gray-500 dark:text-gray-400 text-sm uppercase">
                    Average Course Rating
                  </h3>
                  <div className="mt-2 text-3xl font-bold">4.7/5</div>
                </div>
              </Card>
              <Card>
                <div className="p-4 text-center">
                  <h3 className="text-gray-500 dark:text-gray-400 text-sm uppercase">
                    Training Hours This Month
                  </h3>
                  <div className="mt-2 text-3xl font-bold">247</div>
                </div>
              </Card>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default StaffTrainingDashboard

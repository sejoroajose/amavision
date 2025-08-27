import React, { useState, useEffect } from 'react'
import useAuth from '../hooks/useAuth'
import Layout from '../components/layout/Layout'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'
import TrainingModules from '../components/training/TrainingModules'
import CourseViewer from '../components/training/CourseViewer'
import StaffTrainingDashboard from '../components/training/StaffTrainingDashboard'
import trainingService from '../services/trainingService'

const Training = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [trainingData, setTrainingData] = useState({
    modules: [],
    completedCourses: [],
    inProgressCourses: [],
    recommendedCourses: [],
  })
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [view, setView] = useState('dashboard') // dashboard, modules, course

  useEffect(() => {
    const fetchTrainingData = async () => {
      try {
        setLoading(true)
        const modules = await trainingService.getModules()
        const userTrainingData = await trainingService.getUserTrainingData(
          user.id
        )

        setTrainingData({
          modules,
          completedCourses: userTrainingData.completedCourses || [],
          inProgressCourses: userTrainingData.inProgressCourses || [],
          recommendedCourses: userTrainingData.recommendedCourses || [],
        })
      } catch (error) {
        console.error('Error fetching training data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTrainingData()
  }, [user.id])

  const handleCourseSelect = (course) => {
    setSelectedCourse(course)
    setView('course')
  }

  const handleBackToDashboard = () => {
    setView('dashboard')
    setSelectedCourse(null)
  }

  const handleModulesView = () => {
    setView('modules')
    setSelectedCourse(null)
  }

  const renderContent = () => {
    if (loading) {
      return <Loading />
    }

    switch (view) {
      case 'dashboard':
        return (
          <StaffTrainingDashboard
            completedCourses={trainingData.completedCourses}
            inProgressCourses={trainingData.inProgressCourses}
            recommendedCourses={trainingData.recommendedCourses}
            onCourseSelect={handleCourseSelect}
            onViewAllModules={handleModulesView}
          />
        )
      case 'modules':
        return (
          <TrainingModules
            modules={trainingData.modules}
            onCourseSelect={handleCourseSelect}
            completedCourses={trainingData.completedCourses}
            inProgressCourses={trainingData.inProgressCourses}
          />
        )
      case 'course':
        return (
          <CourseViewer
            course={selectedCourse}
            onBack={handleBackToDashboard}
            userId={user.id}
          />
        )
      default:
        return null
    }
  }

  return (
    <div>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Training & Development</h1>
          <div className="flex space-x-4">
            {view !== 'dashboard' && (
              <Button onClick={handleBackToDashboard}>Back to Dashboard</Button>
            )}
            {view !== 'modules' && (
              <Button onClick={handleModulesView}>View All Modules</Button>
            )}
          </div>
        </div>

        <Card>{renderContent()}</Card>
      </div>
    </div>
  )
}

export default Training

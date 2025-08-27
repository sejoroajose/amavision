import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Card from '../common/Card'
import Loading from '../common/Loading'
import useTrainingService from '../../services/trainingService'

const TrainingModules = () => {
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const { getTrainingModules } = useTrainingService()

  useEffect(() => {
    const fetchModules = async () => {
      try {
        const data = await getTrainingModules()
        setModules(data)
      } catch (error) {
        console.error('Failed to fetch training modules:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchModules()
  }, [getTrainingModules])

  const filteredModules =
    filter === 'all'
      ? modules
      : modules.filter((module) => module.category === filter)

  const categories = [
    'all',
    ...new Set(modules.map((module) => module.category)),
  ]

  if (loading) return <Loading />

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Training Modules</h1>
        <div className="flex space-x-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setFilter(category)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                filter === category
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
              }`}
            >
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredModules.map((module) => (
          <motion.div
            key={module.id}
            whileHover={{ scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            <Card>
              <div className="p-6 space-y-4">
                <div className="h-40 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden">
                  {module.thumbnail && (
                    <img
                      src={module.thumbnail}
                      alt={module.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <h3 className="text-lg font-semibold">{module.title}</h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {module.description}
                </p>
                <div className="flex justify-between items-center">
                  <span className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 text-xs font-medium px-2.5 py-0.5 rounded-full">
                    {module.category}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {module.duration} mins
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="flex items-center text-sm">
                    <span className="text-yellow-500 mr-1">★</span>
                    {module.rating} ({module.reviews} reviews)
                  </span>
                  <a
                    href={`/training/course/${module.id}`}
                    className="text-green-600 dark:text-green-400 font-medium hover:underline"
                  >
                    Start Course →
                  </a>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {filteredModules.length === 0 && (
        <div className="text-center py-10">
          <p className="text-gray-500 dark:text-gray-400">
            No training modules found in this category.
          </p>
        </div>
      )}
    </div>
  )
}

export default TrainingModules

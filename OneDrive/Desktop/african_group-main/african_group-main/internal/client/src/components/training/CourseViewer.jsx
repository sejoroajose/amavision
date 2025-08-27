import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import Loading from '../common/Loading'
import Button from '../common/Button'
import Modal from '../common/Modal'
import useTrainingService from '../../services/trainingService'

const CourseViewer = () => {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const [course, setCourse] = useState(null)
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState(0)
  const [quizMode, setQuizMode] = useState(false)
  const [quizAnswers, setQuizAnswers] = useState({})
  const [showResults, setShowResults] = useState(false)
  const [score, setScore] = useState(0)
  const [showCertificateModal, setShowCertificateModal] = useState(false)
  const videoRef = useRef(null)
  const { getCourseDetails, updateProgress, completeCourse } =
    useTrainingService()

  useEffect(() => {
    const fetchCourseDetails = async () => {
      setLoading(true)
      try {
        const data = await getCourseDetails(courseId)
        setCourse(data)

        // Set progress if returning to the course
        if (data.userProgress) {
          setCurrentLessonIndex(data.userProgress.lastLessonIndex || 0)
          setProgress(data.userProgress.progressPercentage || 0)
        }
      } catch (error) {
        console.error('Failed to fetch course details:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchCourseDetails()
  }, [courseId, getCourseDetails])

  const handleLessonComplete = async () => {
    if (!course) return

    const nextLessonIndex = currentLessonIndex + 1

    // Update progress
    const newProgress = Math.min(
      Math.round((nextLessonIndex / course.lessons.length) * 100),
      100
    )

    try {
      await updateProgress(courseId, {
        lastLessonIndex: currentLessonIndex,
        progressPercentage: newProgress,
        completedLessons: [
          ...(course.userProgress?.completedLessons || []),
          course.lessons[currentLessonIndex].id,
        ],
      })

      setProgress(newProgress)

      // If there are more lessons, go to next lesson
      if (nextLessonIndex < course.lessons.length) {
        setCurrentLessonIndex(nextLessonIndex)
      } else {
        // Handle course completion
        await completeCourse(courseId)
        setShowCertificateModal(true)
      }
    } catch (error) {
      console.error('Failed to update progress:', error)
    }
  }

  const handleVideoEnd = () => {
    const currentLesson = course?.lessons[currentLessonIndex]
    if (currentLesson?.type === 'video') {
      handleLessonComplete()
    }
  }

  const handleQuizSubmit = () => {
    if (!course) return

    const currentLesson = course.lessons[currentLessonIndex]
    if (currentLesson.type !== 'quiz') return

    // Calculate score
    let correctAnswers = 0
    currentLesson.questions.forEach((question, index) => {
      if (quizAnswers[index] === question.correctAnswer) {
        correctAnswers++
      }
    })

    const calculatedScore = Math.round(
      (correctAnswers / currentLesson.questions.length) * 100
    )
    setScore(calculatedScore)
    setShowResults(true)

    // Mark lesson as complete if pass score achieved
    if (calculatedScore >= (currentLesson.passScore || 70)) {
      handleLessonComplete()
    }
  }

  const resetQuiz = () => {
    setQuizAnswers({})
    setShowResults(false)
  }

  const handleAnswerSelect = (questionIndex, answerIndex) => {
    setQuizAnswers({
      ...quizAnswers,
      [questionIndex]: answerIndex,
    })
  }

  if (loading) return <Loading />
  if (!course) return <div>Course not found</div>

  const currentLesson = course.lessons[currentLessonIndex]

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <button
            onClick={() => navigate('/training')}
            className="text-green-600 dark:text-green-400 mb-2 flex items-center"
          >
            ← Back to Training
          </button>
          <h1 className="text-2xl font-bold">{course.title}</h1>
        </div>

        <div className="flex items-center space-x-2">
          <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
            <div
              className="bg-green-600 h-2.5 rounded-full"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <span className="text-sm font-medium">{progress}% complete</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Sidebar: Course Outline */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow md:col-span-1">
          <h3 className="font-medium mb-4">Course Outline</h3>
          <ul className="space-y-2">
            {course.lessons.map((lesson, index) => (
              <li
                key={lesson.id}
                className={`p-2 rounded cursor-pointer ${
                  index === currentLessonIndex
                    ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                } ${
                  course.userProgress?.completedLessons?.includes(lesson.id)
                    ? 'text-green-600 dark:text-green-400'
                    : ''
                }`}
                onClick={() => setCurrentLessonIndex(index)}
              >
                <div className="flex items-center">
                  <span className="mr-2">
                    {lesson.type === 'video'
                      ? '🎬'
                      : lesson.type === 'quiz'
                      ? '📝'
                      : '📄'}
                  </span>
                  <span className="truncate">{lesson.title}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Main Content */}
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow md:col-span-3">
          <motion.div
            key={currentLessonIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-xl font-semibold mb-4">
              {currentLesson.title}
            </h2>

            {currentLesson.type === 'video' && (
              <div className="aspect-w-16 aspect-h-9 bg-black rounded-lg overflow-hidden mb-4">
                <video
                  ref={videoRef}
                  controls
                  className="w-full"
                  src={currentLesson.videoUrl}
                  poster={currentLesson.thumbnailUrl}
                  onEnded={handleVideoEnd}
                />
              </div>
            )}

            {currentLesson.type === 'text' && (
              <div className="prose dark:prose-invert max-w-none">
                <div
                  dangerouslySetInnerHTML={{ __html: currentLesson.content }}
                />
              </div>
            )}

            {currentLesson.type === 'quiz' && !quizMode && (
              <div className="text-center py-10">
                <h3 className="text-lg font-medium mb-2">
                  Ready to take the quiz?
                </h3>
                <p className="mb-6 text-gray-600 dark:text-gray-300">
                  This quiz contains {currentLesson.questions?.length || 0}{' '}
                  questions. You need {currentLesson.passScore || 70}% to pass.
                </p>
                <Button onClick={() => setQuizMode(true)}>Start Quiz</Button>
              </div>
            )}

            {currentLesson.type === 'quiz' && quizMode && (
              <div className="space-y-6">
                {!showResults ? (
                  <>
                    {currentLesson.questions.map((question, qIndex) => (
                      <div
                        key={qIndex}
                        className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg"
                      >
                        <h3 className="font-medium mb-3">
                          {qIndex + 1}. {question.text}
                        </h3>
                        <div className="space-y-2">
                          {question.answers.map((answer, aIndex) => (
                            <div
                              key={aIndex}
                              onClick={() => handleAnswerSelect(qIndex, aIndex)}
                              className={`p-3 rounded-lg cursor-pointer ${
                                quizAnswers[qIndex] === aIndex
                                  ? 'bg-green-100 dark:bg-green-900 border-2 border-green-500'
                                  : 'bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'
                              }`}
                            >
                              {answer}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                    <div className="flex justify-end space-x-4">
                      <Button variant="outline" onClick={resetQuiz}>
                        Reset
                      </Button>
                      <Button
                        onClick={handleQuizSubmit}
                        disabled={
                          Object.keys(quizAnswers).length !==
                          currentLesson.questions.length
                        }
                      >
                        Submit Quiz
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6">
                    <h3 className="text-xl font-medium mb-2">
                      Quiz Results: {score}%
                    </h3>
                    <p className="mb-6">
                      {score >= (currentLesson.passScore || 70)
                        ? "Congratulations! You've passed the quiz."
                        : "You didn't meet the passing score. Please try again."}
                    </p>
                    {score >= (currentLesson.passScore || 70) ? (
                      <Button
                        onClick={() => {
                          if (currentLessonIndex + 1 < course.lessons.length) {
                            setCurrentLessonIndex(currentLessonIndex + 1)
                            setQuizMode(false)
                            setShowResults(false)
                          } else {
                            setShowCertificateModal(true)
                          }
                        }}
                      >
                        Continue
                      </Button>
                    ) : (
                      <Button onClick={resetQuiz}>Try Again</Button>
                    )}
                  </div>
                )}
              </div>
            )}

            {currentLesson.type === 'text' && (
              <div className="mt-6 flex justify-end">
                <Button onClick={handleLessonComplete}>
                  Mark Complete & Continue
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Certificate Modal */}
      <Modal
        isOpen={showCertificateModal}
        onClose={() => {
          setShowCertificateModal(false)
          navigate('/training')
        }}
        title="Course Completed!"
      >
        <div className="text-center py-6">
          <div className="mb-6 text-green-500 dark:text-green-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-16 w-16 mx-auto"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-2xl font-bold mb-2">Congratulations!</h3>
          <p className="mb-6 text-gray-600 dark:text-gray-300">
            You've successfully completed "{course.title}"
          </p>
          <div className="border-4 border-double border-gray-300 dark:border-gray-600 p-6 mb-6 max-w-md mx-auto">
            <h4 className="text-xl font-serif mb-4">
              Certificate of Completion
            </h4>
            <p className="font-medium">This certifies that</p>
            <p className="text-lg my-2 font-semibold">User Name</p>
            <p className="mb-2">has successfully completed</p>
            <p className="text-lg font-semibold mb-4">{course.title}</p>
            <p className="text-sm">{new Date().toLocaleDateString()}</p>
          </div>
          <div className="flex justify-center space-x-4">
            <Button variant="outline">Download Certificate</Button>
            <Button
              onClick={() => {
                setShowCertificateModal(false)
                navigate('/training')
              }}
            >
              Back to Training
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default CourseViewer

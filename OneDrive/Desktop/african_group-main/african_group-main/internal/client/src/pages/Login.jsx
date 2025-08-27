import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Loading from '../components/common/Loading'
import QuickAttendanceCheck from '../components/Attendance'
import { Eye, EyeOff, CheckCircle } from 'lucide-react'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [attendanceComplete, setAttendanceComplete] = useState(null)

  const { login } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      console.log('Login attempt with:', email)
      const userData = await login(email, password)
      console.log('Login successful, received user data:', userData)

      setTimeout(() => {
        console.log('Navigating to dashboard...')
        navigate('/')
      }, 500)
    } catch (err) {
      console.error('Login error:', err)
      const errorMessage = err.message || 'Failed to login. Please try again.'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const handleAttendanceComplete = (attendanceData) => {
    setAttendanceComplete(attendanceData)

    // Clear the notification after 10 seconds
    setTimeout(() => {
      setAttendanceComplete(null)
    }, 10000)
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-[#121212] p-4 sm:p-6 md:p-8 theme-transition">
      <div className="w-full max-w-md space-y-6">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <div className="flex items-center">
            <img
              src="/logo.jpg"
              alt="African Survey Group"
              className="rounded-xl max-w-[200px] h-auto"
            />
          </div>
        </div>

        {/* Attendance Success Notification */}
        {attendanceComplete?.success && (
          <div className="fixed top-4 right-4 z-50 bg-green-50 dark:bg-green-900 border border-green-200 dark:border-green-700 text-green-700 dark:text-green-300 px-4 py-3 rounded-lg shadow-lg flex items-center space-x-2 animate-slide-in theme-transition">
            <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            <div>
              <p className="font-medium">
                {attendanceComplete.type === 'sign-in'
                  ? 'Signed In'
                  : 'Signed Out'}{' '}
                Successfully!
              </p>
              <p className="text-sm text-green-600 dark:text-green-400">
                {attendanceComplete.employeeName} •{' '}
                {attendanceComplete.locationType} • {attendanceComplete.time}
              </p>
            </div>
          </div>
        )}

        {/* Quick Attendance Check */}
        <div className="mb-8">
          <QuickAttendanceCheck
            onAttendanceComplete={handleAttendanceComplete}
          />
        </div>

        {/* Divider */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-gray-50 dark:bg-[#121212] text-gray-500 dark:text-gray-400">
              Continue to Dashboard
            </span>
          </div>
        </div>

        {/* Login Form */}
        <Card className="w-full p-6 md:p-8 shadow-lg border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-[#263238] theme-transition">
          <div className="text-center mb-6">
            <h1 className="text-xl sm:text-2xl font-bold text-brand-deep dark:text-white">
              Dashboard Login
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-2 text-sm">
              Sign in to access your ERP dashboard
            </p>
          </div>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                className="block text-sm font-medium text-black text-left dark:text-gray-200 mb-2"
                htmlFor="email"
              >
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#8BC34A] focus:border-[#8BC34A] dark:bg-gray-700 dark:text-white transition-colors"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  className="block text-sm font-medium text-black dark:text-gray-200"
                  htmlFor="password"
                >
                  Password
                </label>
                <a
                  href="/forgot-password"
                  className="text-xs text-[#263238] hover:text-[#8BC34A] dark:text-[#8BC34A] hover:underline transition-colors"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#8BC34A] focus:border-[#8BC34A] dark:bg-gray-700 dark:text-white transition-colors"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-100 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-[#8BC34A] focus:ring-[#8BC34A] border-gray-300 rounded"
              />
              <label
                htmlFor="remember-me"
                className="ml-2 block text-sm text-black dark:text-gray-300"
              >
                Remember me
              </label>
            </div>

            <Button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-[#263238] to-[#8BC34A] hover:from-[#8BC34A] hover:to-[#263238] text-white font-medium rounded-lg transition-all duration-300 transform hover:-translate-y-1 hover:shadow-md"
              disabled={isLoading}
            >
              {isLoading ? <Loading size="sm" /> : 'Access Dashboard'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <p className="text-black dark:text-gray-300">
              Need access?{' '}
              <a
                href="#"
                className="text-[#263238] hover:text-[#8BC34A] dark:text-[#8BC34A] font-medium hover:underline transition-colors"
              >
                Contact Administrator
              </a>
            </p>
          </div>
        </Card>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 dark:text-gray-400 mt-6">
          <p>
            © {new Date().getFullYear()} African Group. All Rights Reserved.
          </p>
        </div>
      </div>

      {/* Custom styles for animations */}
      <style jsx>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }

        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}

export default Login

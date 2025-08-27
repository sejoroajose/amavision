import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Save, ArrowLeft, AlertCircle } from 'lucide-react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'
import userService from '../services/userService'
import { useTheme } from '../context/ThemeContext'

const ResetPassword = () => {
  const { theme } = useTheme()
  const { token } = useParams()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const [tokenValid, setTokenValid] = useState(null)
  const [tokenChecking, setTokenChecking] = useState(true)

  useEffect(() => {
    const checkToken = async () => {
      try {
        setTokenChecking(true)
        await userService.checkResetToken(token)
        setTokenValid(true)
      } catch (error) {
        console.error('Invalid token:', error)
        setTokenValid(false)
        setError('This password reset link is invalid or has expired.')
      } finally {
        setTokenChecking(false)
      }
    }

    if (token) {
      checkToken()
    } else {
      setTokenValid(false)
      setError('Missing password reset token.')
      setTokenChecking(false)
    }
  }, [token])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    setLoading(true)

    try {
      await userService.resetPassword(token, password)
      setSuccess(true)
      setTimeout(() => {
        navigate('/login')
      }, 3000)
    } catch (error) {
      console.error('Failed to reset password:', error)
      setError(
        error.response?.data?.message ||
          'Failed to reset password. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)] p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        className="w-full max-w-md"
      >
        <Card className="shadow-lg">
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-center mb-6">
              <img
                src="/logo.jpg"
                alt="African Survey Group"
                className="rounded-xl"
              />
            </div>

            <h1 className="text-2xl font-bold text-center mb-6">
              Set New Password
            </h1>

            {tokenChecking ? (
              <div className="text-center py-8">
                <Loading size="lg" />
                <p className="mt-4 text-[var(--text-muted)]">
                  Verifying your reset link...
                </p>
              </div>
            ) : !tokenValid ? (
              <div className="text-center py-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] mb-4">
                  <AlertCircle size={32} />
                </div>
                <h2 className="text-xl font-semibold mb-2">Invalid Link</h2>
                <p className="text-[var(--text-muted)] mb-6">
                  {error ||
                    'This password reset link is invalid or has expired.'}
                </p>
                <Link to="/forgot-password">
                  <Button className="w-full">Request New Reset Link</Button>
                </Link>
              </div>
            ) : success ? (
              <div className="text-center py-4">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-text)] mb-4">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 6L9 17l-5-5"></path>
                  </svg>
                </div>
                <h2 className="text-xl font-semibold mb-2">
                  Password Reset Successful
                </h2>
                <p className="text-[var(--text-muted)] mb-6">
                  Your password has been reset successfully. Redirecting to
                  login...
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium mb-2"
                  >
                    New Password
                  </label>
                  <input
                    type="password"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    placeholder="Enter new password"
                    required
                  />
                </div>

                <div className="mb-6">
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-medium mb-2"
                  >
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                    placeholder="Confirm new password"
                    required
                  />
                </div>

                {error && (
                  <div className="mb-4 p-3 bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] rounded-[var(--radius-lg)]">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2"
                  disabled={loading}
                >
                  {loading ? <Loading size="sm" /> : <Save size={18} />}
                  Reset Password
                </Button>
              </form>
            )}

            <div className="mt-6 text-center">
              <Link
                to="/login"
                className="flex items-center justify-center gap-1 text-sm text-[var(--text-accent)]"
              >
                <ArrowLeft size={16} />
                Back to Login
              </Link>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}

export default ResetPassword

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Send, ArrowLeft } from 'lucide-react'
import Card from '../components/common/Card'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'
import userService from '../services/userService'
import { useTheme } from '../context/ThemeContext'

const ForgotPassword = () => {
  const { theme } = useTheme()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await userService.forgotPassword(email)
      setSubmitted(true)
    } catch (error) {
      console.error('Failed to submit forgot password request:', error)
      setError('Failed to process your request. Please try again later.')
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
              Reset Your Password
            </h1>

            {!submitted ? (
              <>
                <p className="text-[var(--text-muted)] mb-6 text-center">
                  Enter your email address and we'll send you instructions to
                  reset your password.
                </p>

                <form onSubmit={handleSubmit}>
                  <div className="mb-6">
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium mb-2"
                    >
                      Email Address
                    </label>
                    <input
                      type="email"
                      id="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full p-3 border border-[var(--border-light)] rounded-[var(--radius-lg)] bg-[var(--bg-tertiary)]"
                      placeholder="Enter your email"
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
                    {loading ? <Loading size="sm" /> : <Send size={18} />}
                    Send Reset Instructions
                  </Button>
                </form>
              </>
            ) : (
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[var(--status-success-bg)] text-[var(--status-success-text)] mb-4">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 6L9 17l-5-5"></path>
                  </svg>
                </div>

                <h2 className="text-xl font-semibold mb-2">Check Your Email</h2>
                <p className="text-[var(--text-muted)] mb-6">
                  We've sent password reset instructions to {email}
                </p>

                <p className="text-sm text-[var(--text-muted)] mb-4">
                  Didn't receive an email? Check your spam folder or try again.
                </p>

                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    setSubmitted(false)
                    setEmail('')
                  }}
                >
                  Try Again
                </Button>
              </div>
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

export default ForgotPassword

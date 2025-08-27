import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'
import { useEffect } from 'react'
import { ThemeProvider } from './context/ThemeContext'
import { NotificationProvider } from './context/NotificationContext'
import { ToastProvider } from './components/common/Toast'
import useAuth from './hooks/useAuth'
import Layout from './components/layout/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Attendance from './pages/Attendance'
import Tasks from './pages/Tasks'
import Communications from './pages/Communications'
import Calendar from './pages/Calendar'
import CompanyDrive from './pages/CompanyDrive'
import Training from './pages/Training'
import Departments from './pages/Departments'
import UserManagement from './pages/UserManagement'
import UserProfile from './pages/UserProfile'
import ResetPassword from './pages/PasswordReset'
import ForgotPassword from './pages/FogotPassword'
import NotificationsPage from './pages/Notifications'
import { AnimatePresence } from 'framer-motion'
import Loading from './components/common/Loading'
import './App.css'
import {
  initializeAuthIntegration,
  synchronizeTokens,
  clearAllTokens,
  isTokenValid,
} from './services/authIntegration'

function App() {
  const { user, loading, isAuthenticated } = useAuth()

  useEffect(() => {
    initializeAuthIntegration()
  }, [])

  useEffect(() => {
    console.log('App rendered with auth state:', {
      user: user ? { id: user.id, employeeId: user.employeeId } : null,
      loading,
      isAuthenticated,
    })

    if (isAuthenticated && user) {
      synchronizeTokens()
    }
  }, [user, loading, isAuthenticated])

  useEffect(() => {
    const handleAuthError = (event) => {
      console.log('Authentication error detected, clearing tokens')
      clearAllTokens()

      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    window.addEventListener('auth:error', handleAuthError)
    document.addEventListener('app:auth-required', handleAuthError)

    return () => {
      window.removeEventListener('auth:error', handleAuthError)
      document.removeEventListener('app:auth-required', handleAuthError)
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated && !isTokenValid()) {
      console.log('Invalid token detected, clearing auth state')
      clearAllTokens()
      window.location.reload()
    }
  }, [isAuthenticated])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#263238]">
        <Loading size="lg" color="green" />
      </div>
    )
  }

  return (
    <ThemeProvider>
      <NotificationProvider>
        <ToastProvider>
          <Router>
            <AnimatePresence mode="wait">
              <Routes>
                <Route
                  path="/login"
                  element={isAuthenticated ? <Navigate to="/" /> : <Login />}
                />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route
                  path="/reset-password/:token"
                  element={<ResetPassword />}
                />
                <Route
                  path="/"
                  element={
                    isAuthenticated ? <Layout /> : <Navigate to="/login" />
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="dashboard" element={<Dashboard />} />
                  <Route path="attendance" element={<Attendance />} />
                  <Route path="tasks" element={<Tasks />} />
                  <Route path="communications" element={<Communications />} />
                  <Route path="calendar" element={<Calendar />} />
                  <Route path="drive" element={<CompanyDrive />} />
                  <Route path="training" element={<Training />} />
                  <Route path="departments" element={<Departments />} />
                  <Route path="users" element={<UserManagement />} />
                  <Route path="profile" element={<UserProfile />} />
                  <Route path="profile/:id" element={<UserProfile />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AnimatePresence>
          </Router>
        </ToastProvider>
      </NotificationProvider>
    </ThemeProvider>
  )
}

export default App

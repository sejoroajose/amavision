import React, { useState } from 'react'
import { Fingerprint, AlertCircle, CheckCircle, UserCircle } from 'lucide-react'
import EnhancedAttendanceService from '../services/EnhancedAttendanceService'

const EmployeeBiometricRegistration = ({ onRegistrationComplete }) => {
  const [employeeId, setEmployeeId] = useState('')
  const [employeeData, setEmployeeData] = useState(null)
  const [step, setStep] = useState('input') // 'input', 'confirm', 'processing', 'success', 'error'
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchEmployee = async () => {
    if (!employeeId.trim()) return

    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        'https://african-group-qk4l.onrender.com/api/users/find-by-id',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ employee_id: employeeId.toUpperCase() }),
        }
      )

      if (response.ok) {
        const data = await response.json()
        setEmployeeData(data.data)
        setStep('confirm')
      } else {
        setError('Employee not found')
        setEmployeeData(null)
      }
    } catch (error) {
      setError('Network error. Please try again.')
      setEmployeeData(null)
    } finally {
      setLoading(false)
    }
  }

  const handleBiometricRegistration = async () => {
    setLoading(true)
    setError('')
    setStep('processing')

    try {
      // Check if employee is ready for registration
      const readiness = await EnhancedAttendanceService.checkEmployeeReadiness(
        employeeId.toUpperCase()
      )

      if (readiness.ready && !readiness.needsRegistration) {
        throw new Error(
          'Employee already has biometric credentials registered.'
        )
      }

      if (!readiness.webauthn.available) {
        throw new Error(`WebAuthn not available: ${readiness.webauthn.reason}`)
      }

      // Register the employee
      const result = await EnhancedAttendanceService.registerEmployee(
        employeeId.toUpperCase()
      )

      setStep('success')

      // Notify parent component
      if (onRegistrationComplete) {
        onRegistrationComplete({
          success: true,
          employeeId: employeeId.toUpperCase(),
          employeeName: employeeData?.fullName || 'Employee',
          credentialId: result.credentialId,
        })
      }

      // Auto reset after 3 seconds
      setTimeout(() => {
        resetComponent()
      }, 3000)
    } catch (error) {
      console.error('Registration error:', error)
      setError(error.message)
      setStep('error')
    } finally {
      setLoading(false)
    }
  }

  const resetComponent = () => {
    setStep('input')
    setEmployeeId('')
    setEmployeeData(null)
    setError('')
    setLoading(false)
  }

  const renderStepContent = () => {
    switch (step) {
      case 'input':
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <div className="flex justify-center mb-4">
                <UserCircle className="h-12 w-12 text-[#263238]" />
              </div>
              <h3 className="text-lg font-semibold text-[#263238] mb-2">
                Employee Lookup
              </h3>
              <p className="text-sm text-gray-600">
                Enter employee ID to begin biometric registration
              </p>
            </div>

            <div className="space-y-4">
              <input
                type="text"
                placeholder="Enter Employee ID"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#8BC34A] focus:border-[#8BC34A] transition-all"
                autoFocus
                disabled={loading}
              />

              <button
                onClick={fetchEmployee}
                disabled={!employeeId.trim() || loading}
                className="w-full bg-[#8BC34A] hover:bg-[#263238] text-white p-3 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Searching...' : 'Find Employee'}
              </button>
            </div>
          </div>
        )

      case 'confirm':
        return (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <div className="flex justify-center mb-4">
                <Fingerprint className="h-12 w-12 text-[#8BC34A]" />
              </div>
              <h3 className="text-lg font-semibold text-[#263238] mb-2">
                Confirm Registration
              </h3>
              <p className="text-sm text-gray-600">
                Verify employee details and proceed with biometric setup
              </p>
            </div>

            {employeeData && (
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
                <h4 className="font-medium text-gray-800 mb-3">
                  Employee Details
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Name:</span>
                    <span className="text-gray-800">
                      {employeeData.fullName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">ID:</span>
                    <span className="text-gray-800">
                      {employeeData.employeeId}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">Email:</span>
                    <span className="text-gray-800">{employeeData.email}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <button
                onClick={handleBiometricRegistration}
                disabled={loading}
                className="w-full bg-[#8BC34A] hover:bg-[#263238] text-white p-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Fingerprint size={18} />
                {loading ? 'Registering...' : 'Register Biometric'}
              </button>

              <button
                onClick={resetComponent}
                className="w-full bg-gray-200 hover:bg-gray-300 text-gray-700 p-3 rounded-lg font-medium transition-all duration-200"
              >
                Back to Search
              </button>
            </div>
          </div>
        )

      case 'processing':
        return (
          <div className="text-center py-8">
            <div className="flex justify-center mb-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#8BC34A]"></div>
            </div>
            <h3 className="text-lg font-semibold text-[#263238] mb-2">
              Registering Biometric
            </h3>
            <p className="text-sm text-gray-600">
              Please complete the biometric authentication when prompted...
            </p>
          </div>
        )

      case 'success':
        return (
          <div className="text-center py-8">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-green-100 p-4">
                <CheckCircle className="h-12 w-12 text-green-600" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-green-700 mb-2">
              Registration Successful!
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              {employeeData?.fullName || 'Employee'} can now use biometric
              attendance
            </p>
            <div className="text-xs text-gray-500">
              Returning to search in 3 seconds...
            </div>
          </div>
        )

      case 'error':
        return (
          <div className="text-center py-8">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-red-100 p-4">
                <AlertCircle className="h-12 w-12 text-red-600" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-red-700 mb-2">
              Registration Failed
            </h3>
            <p className="text-sm text-red-600 mb-4">{error}</p>
            <button
              onClick={resetComponent}
              className="px-4 py-2 bg-[#263238] text-white rounded-lg hover:bg-[#8BC34A] transition-colors"
            >
              Try Again
            </button>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-[#263238] to-[#8BC34A]"></div>

        <div className="p-6">
          <div className="text-center mb-6">
            <h2 className="text-xl font-semibold text-[#8BC34A] flex items-center justify-center gap-2">
              <Fingerprint size={24} />
              Biometric Registration
            </h2>
          </div>

          {renderStepContent()}

          {error && step === 'input' && (
            <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg flex items-start gap-2">
              <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default EmployeeBiometricRegistration

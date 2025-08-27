import React, { useEffect, useRef, useState } from 'react'
import { Camera, X, AlertCircle, Scan, RefreshCw } from 'lucide-react'

// Enhanced QR Scanner with better mobile support
const EnhancedQRScanner = ({
  onScanSuccess,
  onScanError,
  onClose,
  isVisible,
  expectedQRCode,
}) => {
  const scannerRef = useRef(null)
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState('')
  const [scanAttempts, setScanAttempts] = useState(0)
  const [cameras, setCameras] = useState([])
  const [selectedCamera, setSelectedCamera] = useState(null)

  useEffect(() => {
    if (isVisible) {
      initializeScanner()
    } else {
      cleanup()
    }

    return () => {
      cleanup()
    }
  }, [isVisible])

  const initializeScanner = async () => {
    try {
      setError('')
      setIsScanning(true)

      // Get available cameras
      const devices = await navigator.mediaDevices.enumerateDevices()
      const videoDevices = devices.filter(
        (device) => device.kind === 'videoinput'
      )
      setCameras(videoDevices)

      // Prefer back camera if available
      const backCamera = videoDevices.find(
        (device) =>
          device.label.toLowerCase().includes('back') ||
          device.label.toLowerCase().includes('rear') ||
          device.label.toLowerCase().includes('environment')
      )

      setSelectedCamera(backCamera || videoDevices[0])
      startCamera(backCamera?.deviceId || videoDevices[0]?.deviceId)
    } catch (error) {
      console.error('Scanner initialization error:', error)
      handleCameraError(error)
    }
  }

  const startCamera = async (deviceId) => {
    try {
      if (!scannerRef.current) return

      const constraints = {
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          facingMode: deviceId ? undefined : { ideal: 'environment' },
          width: { ideal: 1920, min: 640 },
          height: { ideal: 1080, min: 480 },
        },
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      const video = scannerRef.current

      if (video) {
        video.srcObject = stream
        video.setAttribute('playsinline', true)
        video.setAttribute('muted', true)

        video.onloadedmetadata = () => {
          video.play()
          startQRDetection()
        }
      }
    } catch (error) {
      console.error('Camera start error:', error)
      handleCameraError(error)
    }
  }

  const startQRDetection = () => {
    if (!scannerRef.current) return

    // Use requestAnimationFrame for better performance
    const detectFrame = () => {
      if (!isScanning || !scannerRef.current) return

      try {
        detectQRFromVideo()
        setScanAttempts((prev) => prev + 1)
        requestAnimationFrame(detectFrame)
      } catch (error) {
        console.error('Detection error:', error)
      }
    }

    detectFrame()
  }

  const detectQRFromVideo = () => {
    const video = scannerRef.current
    if (!video || video.readyState !== video.HAVE_ENOUGH_DATA) return

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    context.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Try native barcode detection first
    if ('BarcodeDetector' in window) {
      const barcodeDetector = new BarcodeDetector({ formats: ['qr_code'] })

      barcodeDetector
        .detect(canvas)
        .then((barcodes) => {
          if (barcodes.length > 0) {
            handleQRDetected(barcodes[0].rawValue)
          }
        })
        .catch((error) => {
          // Fallback to manual detection
          console.warn('Native barcode detection failed:', error)
        })
    }

    // Manual QR detection could be added here using jsQR library
    // For now, we'll rely on native detection or show instructions
  }

  const handleQRDetected = (qrContent) => {
    console.log('QR Code detected:', qrContent?.substring(0, 50) + '...')

    if (qrContent === expectedQRCode) {
      setIsScanning(false)
      cleanup()
      onScanSuccess(qrContent)
    } else {
      setError(
        '❌ Invalid QR code. Please scan the official office attendance QR code.'
      )
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleCameraError = (error) => {
    setIsScanning(false)
    let errorMessage = 'Camera access failed. '

    if (error.name === 'NotAllowedError') {
      errorMessage += 'Please allow camera permission and try again.'
    } else if (error.name === 'NotFoundError') {
      errorMessage += 'No camera found on this device.'
    } else if (error.name === 'NotSupportedError') {
      errorMessage += 'Camera not supported on this browser.'
    } else if (error.name === 'OverconstrainedError') {
      errorMessage +=
        'Camera constraints not supported. Trying with different settings...'
      // Try with basic constraints
      setTimeout(() => {
        startCamera(null)
      }, 1000)
      return
    } else {
      errorMessage += 'Please check camera settings and try again.'
    }

    setError(errorMessage)
  }

  const cleanup = () => {
    if (scannerRef.current && scannerRef.current.srcObject) {
      const tracks = scannerRef.current.srcObject.getTracks()
      tracks.forEach((track) => track.stop())
      scannerRef.current.srcObject = null
    }
    setIsScanning(false)
  }

  const switchCamera = () => {
    if (cameras.length > 1) {
      const currentIndex = cameras.findIndex(
        (cam) => cam.deviceId === selectedCamera?.deviceId
      )
      const nextIndex = (currentIndex + 1) % cameras.length
      const nextCamera = cameras[nextIndex]

      setSelectedCamera(nextCamera)
      cleanup()
      setTimeout(() => {
        startCamera(nextCamera.deviceId)
      }, 500)
    }
  }

  const handleClose = () => {
    cleanup()
    onClose()
  }

  if (!isVisible) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-95 z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white">
        <div className="flex items-center">
          <Scan className="w-6 h-6 text-blue-600 mr-2" />
          <div>
            <h3 className="font-semibold text-gray-900">Scan Office QR Code</h3>
            <p className="text-sm text-gray-600">
              Point camera at the entrance QR code
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {cameras.length > 1 && (
            <button
              onClick={switchCamera}
              className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
              title="Switch Camera"
            >
              <RefreshCw size={20} />
            </button>
          )}
          <button
            onClick={handleClose}
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Scanner Area */}
      <div className="flex-1 relative flex items-center justify-center bg-black">
        {isScanning && !error ? (
          <div className="relative w-full h-full max-w-md mx-auto">
            <video
              ref={scannerRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              style={{ transform: 'scaleX(-1)' }} // Mirror for better UX
            />

            {/* Scanning overlay */}
            <div className="absolute inset-0">
              {/* Scanning frame */}
              <div className="absolute inset-8 border-2 border-white rounded-xl">
                {/* Corner indicators */}
                <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-lg"></div>
                <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-lg"></div>
                <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-lg"></div>
                <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-lg"></div>

                {/* Scanning line animation */}
                <div className="absolute inset-0 overflow-hidden rounded-lg">
                  <div className="w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent animate-pulse absolute top-1/2 transform -translate-y-1/2"></div>
                </div>
              </div>

              {/* Dark overlay outside scanning area */}
              <div className="absolute inset-0 bg-black bg-opacity-50">
                <div
                  className="absolute inset-8 bg-transparent rounded-xl"
                  style={{
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                  }}
                ></div>
              </div>
            </div>

            {/* Instructions */}
            <div className="absolute bottom-8 left-4 right-4 bg-black bg-opacity-80 text-white p-4 rounded-lg">
              <p className="text-sm text-center mb-2">
                📱 Position the QR code within the frame
              </p>
              <p className="text-xs text-center text-gray-300">
                {scanAttempts < 20
                  ? 'Hold steady and ensure good lighting'
                  : 'Having trouble? Try moving closer or improving lighting'}
              </p>
            </div>
          </div>
        ) : (
          <div className="text-center p-8 max-w-md">
            {error ? (
              <div className="bg-red-900 bg-opacity-80 border border-red-700 rounded-lg p-4 mb-4">
                <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
                <p className="text-red-200 text-sm mb-3">{error}</p>
                <button
                  onClick={() => {
                    setError('')
                    initializeScanner()
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-500 transition-colors"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <div className="text-white">
                <Camera className="w-12 h-12 mx-auto mb-4 animate-pulse" />
                <p className="mb-2">Starting camera...</p>
                <p className="text-sm text-gray-300">
                  Please allow camera access when prompted
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Security Notice */}
      <div className="bg-yellow-900 bg-opacity-90 border-t border-yellow-700 p-4">
        <div className="flex items-center text-yellow-200">
          <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
          <p className="text-sm">
            🔒 For security, only live camera scanning is allowed. File uploads
            are disabled.
          </p>
        </div>
      </div>

      {/* Instructions for better scanning */}
      {isScanning && scanAttempts > 30 && (
        <div className="bg-blue-900 bg-opacity-90 border-t border-blue-700 p-4">
          <div className="text-center text-blue-200">
            <p className="text-sm font-medium mb-1">💡 Scanning Tips:</p>
            <p className="text-xs">
              • Ensure good lighting • Hold phone steady • Clean camera lens •
              Get closer to QR code
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default EnhancedQRScanner

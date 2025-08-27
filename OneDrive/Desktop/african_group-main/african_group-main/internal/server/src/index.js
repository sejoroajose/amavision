import dotenv from 'dotenv'
dotenv.config()

import express from 'express'
import cors from 'cors'
import session from 'express-session'
import { WebSocketServer } from 'ws'
import jwt from 'jsonwebtoken'
import http from 'http'

import { sequelize, syncModels } from './models/index.js'
import { setupAttendanceCronJobs } from './utils/cronHandler.js'
import { setupWebSocketConnection } from './controllers/notification.controller.js'
import apiRoutes from './routes/index.js'

const app = express()
const PORT = process.env.PORT || 3000
const server = http.createServer(app)

const corsOptions = {
  origin: ['http://localhost:5173', 'https://internal.africangroupng.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
    'Access-Control-Request-Method',
    'Access-Control-Request-Headers',
  ],
  credentials: true,
  optionsSuccessStatus: 200,
  preflightContinue: false,
}

const authenticateToken = async (token) => {
  try {
    if (!token) return null
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    return decoded
  } catch (error) {
    console.error('WebSocket authentication error:', error)
    return null
  }
}

const wss = new WebSocketServer({
  noServer: true,
  perMessageDeflate: {
    zlibDeflateOptions: {
      chunkSize: 1024,
      memLevel: 7,
      level: 3,
    },
    zlibInflateOptions: {
      chunkSize: 10 * 1024,
    },
    clientNoContextTakeover: true,
    serverNoContextTakeover: true,
    serverMaxWindowBits: 10,
    concurrencyLimit: 10,
    threshold: 1024,
  },
})

setupWebSocketConnection(wss, authenticateToken)
server.on('upgrade', (request, socket, head) => {
  console.log('Upgrade request received for:', request.url)

  try {
    const url = new URL(request.url, `http://${request.headers.host}`)
    const pathname = url.pathname

    console.log('WebSocket upgrade path:', pathname)

    if (pathname === '/ws/notifications') {
      console.log('Processing WebSocket upgrade for notifications')
      wss.handleUpgrade(request, socket, head, (ws) => {
        console.log('WebSocket upgrade successful')
        wss.emit('connection', ws, request)
      })
    } else {
      console.log('Unknown WebSocket path, closing connection:', pathname)
      socket.destroy()
    }
  } catch (error) {
    console.error('Error in WebSocket upgrade handler:', error)
    socket.destroy()
  }
})

app.use(cors(corsOptions))
app.use((req, res, next) => {
  const origin = req.headers.origin
  const allowedOrigins = [
    'http://localhost:5173',
    'https://internal.africangroupng.com',
  ]

  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  }

  res.setHeader(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, DELETE, OPTIONS, PATCH'
  )
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Accept, Origin'
  )
  res.setHeader('Access-Control-Allow-Credentials', 'true')
  res.setHeader('Access-Control-Max-Age', '86400')

  if (req.method === 'OPTIONS') {
    console.log('Handling preflight request for:', req.url)
    res.status(200).end()
    return
  }

  next()
})

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use(
  session({
    secret: process.env.JWT_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 30 * 60 * 1000,
    },
    proxy: true,
  })
)

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url} - Origin: ${req.headers.origin}`)
  if (req.method === 'OPTIONS') {
    console.log('Preflight request headers:', req.headers)
  }
  next()
})

app.get('/api/test-cors', (req, res) => {
  res.json({
    message: 'CORS is working!',
    origin: req.headers.origin,
    timestamp: new Date().toISOString(),
  })
})

setupAttendanceCronJobs()

const initializeDatabase = async () => {
  try {
    console.log('Testing database connection...')

    await sequelize.authenticate()
    console.log('✅ Database connection established successfully.')

    const [results] = await sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'Users'
    `)

    const isExistingDatabase = results.length > 0
    console.log(`Database status: ${isExistingDatabase ? 'Existing' : 'Fresh'}`)

    if (isExistingDatabase) {
      console.log('🔄 Existing database detected - using safe sync mode...')
    } else {
      console.log('🆕 Fresh database detected - creating all tables...')

      await syncModels({
        force: false,
        alter: false,
      })
    }

    console.log('✅ Database models synchronized successfully.')
    return true
  } catch (error) {
    console.error('❌ Database initialization failed:', error)
    throw error
  }
}

const startServer = async () => {
  try {
    await initializeDatabase()

    console.log('🔧 Setting up routes...')

    app.use('/api', apiRoutes)

    app.all('/api/*', (req, res) => {
      res.status(404).json({
        message: 'API endpoint not found',
        path: req.path,
        method: req.method,
      })
    })

    app.get('*', (req, res) => {
      res.status(404).json({
        message: 'Route not found',
        path: req.path,
      })
    })

    console.log('✅ Routes configured successfully')

    // Global error handler
    app.use((error, req, res, next) => {
      console.error('Global error handler:', error)
      res.status(500).json({
        message: 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { error: error.message }),
      })
    })

    console.log('🚀 Starting server...')

    server.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`)
      console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`)
      console.log(
        `🔗 CORS enabled for: http://localhost:5173, https://internal.africangroupng.com`
      )
      console.log(
        `📡 WebSocket endpoint: ws://localhost:${PORT}/ws/notifications`
      )
      console.log(
        `🧪 Test CORS: https://african-group-qk4l.onrender.com/api/test-cors`
      )
    })
  } catch (error) {
    console.error('❌ Error starting server:', error)
    process.exit(1)
  }
}

process.on('SIGINT', async () => {
  console.log('\n🛑 Received SIGINT. Shutting down gracefully...')

  try {
    await sequelize.close()
    console.log('✅ Database connection closed.')

    server.close(() => {
      console.log('✅ Server closed.')
      process.exit(0)
    })
  } catch (error) {
    console.error('❌ Error during shutdown:', error)
    process.exit(1)
  }
})

process.on('SIGTERM', async () => {
  console.log('\n🛑 Received SIGTERM. Shutting down gracefully...')

  try {
    await sequelize.close()
    server.close(() => {
      process.exit(0)
    })
  } catch (error) {
    console.error('❌ Error during shutdown:', error)
    process.exit(1)
  }
})

startServer()

export default app

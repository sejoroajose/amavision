import express from 'express'
const router = express.Router()

const safeImportRoute = async (routePath, routeName) => {
  try {
    console.log(`🔍 Importing ${routeName} from ${routePath}...`)
    const routeModule = await import(routePath)
    console.log(`✅ Successfully imported ${routeName}`)
    return routeModule.default
  } catch (error) {
    console.error(`❌ Failed to import ${routeName}:`, error.message)
    console.error(`🚨 PROBLEMATIC ROUTE FILE: ${routePath}`)
    return null
  }
}

const safeRegisterRoute = (router, endpoint, routeHandler, routeName) => {
  try {
    console.log(`🔗 Registering ${routeName} at ${endpoint}...`)

    const testApp = express()
    testApp.use(endpoint, routeHandler)

    router.use(endpoint, routeHandler)
    console.log(`✅ Successfully registered ${routeName}`)
    return true
  } catch (error) {
    console.error(`❌ Failed to register ${routeName} at ${endpoint}:`)
    console.error(`   Error: ${error.message}`)
    console.error(
      `   Stack: ${error.stack?.split('\n').slice(0, 3).join('\n')}`
    )

    if (
      error.message.includes('Missing parameter name') ||
      error.message.includes('pathToRegexpError')
    ) {
      console.error(`   🎯 FOUND THE PROBLEMATIC ROUTE IN: ${routeName}`)
    }

    router.all(endpoint + '/*', (req, res) => {
      res.status(503).json({
        error: `${routeName} temporarily unavailable`,
        message: 'Route file has configuration issues',
        details: error.message,
      })
    })

    return false
  }
}

router.get('/', (req, res) => {
  res.status(200).json({ message: 'API is healthy ✅' })
})

const registerRoutes = async () => {
  console.log('🚀 Starting route registration...')

  const routesToRegister = [
    { path: './auth.routes.js', name: 'authRoutes', endpoint: '/auth' },
    { path: './user.routes.js', name: 'userRoutes', endpoint: '/users' },
    {
      path: './department.routes.js',
      name: 'departmentRoutes',
      endpoint: '/departments',
    },
    {
      path: './attendance.routes.js',
      name: 'attendanceRoutes',
      endpoint: '/attendance',
    },
    { path: './task.routes.js', name: 'taskRoutes', endpoint: '/tasks' },
    {
      path: './communication.routes.js',
      name: 'communicationRoutes',
      endpoint: '/communications',
    },
    {
      path: './calendar.routes.js',
      name: 'calendarRoutes',
      endpoint: '/calendar',
    },
    { path: './file.routes.js', name: 'fileRoutes', endpoint: '/files' },
    {
      path: './training.routes.js',
      name: 'trainingRoutes',
      endpoint: '/training',
    },
    {
      path: './holiday.routes.js',
      name: 'holidayRoutes',
      endpoint: '/holidays',
    },
    {
      path: './notification.routes.js',
      name: 'notificationRoutes',
      endpoint: '/notifications',
    },
  ]

  let successCount = 0
  let errorCount = 0

  for (const route of routesToRegister) {
    console.log(`\n${'='.repeat(50)}`)
    console.log(`Processing: ${route.name}`)
    console.log(`${'='.repeat(50)}`)

    const routeHandler = await safeImportRoute(route.path, route.name)

    if (routeHandler) {
      const success = safeRegisterRoute(
        router,
        route.endpoint,
        routeHandler,
        route.name
      )
      if (success) {
        successCount++
      } else {
        errorCount++
      }
    } else {
      console.log(`⏭️  Skipping ${route.name} due to import error`)
      errorCount++
    }
  }

  console.log(`\n${'='.repeat(60)}`)
  console.log('🎉 Route registration completed!')
  console.log(`✅ Successfully registered: ${successCount} routes`)
  console.log(`❌ Failed to register: ${errorCount} routes`)
  console.log(`${'='.repeat(60)}`)
}

registerRoutes().catch((error) => {
  console.error('🚨 Critical error during route registration:', error)
})

export default router

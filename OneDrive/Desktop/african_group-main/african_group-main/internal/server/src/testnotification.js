import User from './models/User.js'
import { sendNotificationToUser } from './controllers/notification.controller.js'
import sequelize from './config/database.js'

// Function to create test notifications
async function createTestNotifications() {
  try {
    // Get a list of users
    const users = await User.findAll({ limit: 5 })

    if (users.length === 0) {
      console.error('No users found to test notifications')
      return
    }

    const notificationTypes = ['task', 'event', 'message', 'system']
    const priorities = ['high', 'medium', 'low']

    for (const user of users) {
      // Create 3 notifications for each user
      for (let i = 0; i < 3; i++) {
        const type =
          notificationTypes[
            Math.floor(Math.random() * notificationTypes.length)
          ]
        const priority =
          priorities[Math.floor(Math.random() * priorities.length)]

        let title, message, data

        switch (type) {
          case 'task':
            title = 'Task Update'
            message = `Task "Test Task ${i + 1}" is ${
              ['pending', 'in progress', 'completed'][i % 3]
            }`
            data = {
              taskId: i + 1,
              status: ['pending', 'in progress', 'completed'][i % 3],
            }
            break
          case 'event':
            title = 'Calendar Event'
            message = `Meeting scheduled at ${new Date(
              Date.now() + (i + 1) * 86400000
            ).toLocaleTimeString()}`
            data = {
              eventId: i + 1,
              start: new Date(Date.now() + (i + 1) * 86400000),
            }
            break
          case 'message':
            title = 'New Message'
            message = `John Doe: Hi there! This is test message ${i + 1}`
            data = { conversationId: i + 1, messageId: i + 100 }
            break
          case 'system':
            title = 'System Update'
            message = `System maintenance scheduled for ${new Date(
              Date.now() + (i + 1) * 86400000
            ).toLocaleDateString()}`
            data = { maintenanceId: i + 1 }
            break
        }

        // Use the helper function to create and potentially send via WebSocket
        await sendNotificationToUser(user.id, {
          type,
          title,
          message,
          data,
          priority,
        })

        console.log(`Created ${type} notification for user ${user.id}`)
      }
    }

    console.log('Test notifications created successfully')
  } catch (error) {
    console.error('Error creating test notifications:', error)
  } finally {
    // Close database connection
    await sequelize.close()
  }
}

// Execute if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  createTestNotifications()
    .then(() => console.log('Done!'))
    .catch((err) => console.error('Script failed:', err))
}

createTestNotifications()

export default createTestNotifications

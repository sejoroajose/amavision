import notificationapi from 'notificationapi-node-server-sdk'
import dotenv from 'dotenv'

dotenv.config()

const initNotificationAPI = () => {
  const clientId = process.env.NOTIFICATIONAPI_CLIENT_ID
  const clientSecret = process.env.NOTIFICATIONAPI_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    console.warn(
      'NotificationAPI credentials not found in environment variables'
    )
    return false
  }

  try {
    notificationapi.init(clientId, clientSecret)
    console.log('NotificationAPI initialized successfully')
    return true
  } catch (error) {
    console.error('Failed to initialize NotificationAPI:', error)
    return false
  }
}

export const sendNotification = async (
  notificationId,
  user,
  mergeTags = {}
) => {
  try {
    await notificationapi.send({
      notificationId,
      user: {
        id: user.id.toString(),
        email: user.email,
      },
      mergeTags,
    })
    return true
  } catch (error) {
    console.error(`Failed to send notification ${notificationId}:`, error)
    return false
  }
}

initNotificationAPI()

export default notificationapi

import cron from 'node-cron'
import { Op } from 'sequelize'
import { User, Attendance } from '../models/index.js'
import { sendNotification } from '../config/notificationapi.js'

const WORKDAY_START_HOUR = 8
const WORKDAY_START_MINUTE = 30
const MISSING_SIGNOUT_REMINDER_HOUR = 18
const MISSING_SIGNOUT_REMINDER_MINUTE = 30

export const setupAttendanceCronJobs = () => {
  cron.schedule(
    `${MISSING_SIGNOUT_REMINDER_MINUTE} ${MISSING_SIGNOUT_REMINDER_HOUR} * * *`,
    async () => {
      console.log('Running missing sign-out notification task...')
      await notifyMissingSignOut()
    }
  )

  console.log('Attendance cron jobs have been scheduled')
  console.log(
    `Resumption time set to ${WORKDAY_START_HOUR}:${WORKDAY_START_MINUTE.toString().padStart(
      2,
      '0'
    )}`
  )
  console.log(
    `Missing sign-out reminders will be sent at ${MISSING_SIGNOUT_REMINDER_HOUR}:${MISSING_SIGNOUT_REMINDER_MINUTE.toString().padStart(
      2,
      '0'
    )}`
  )
}

async function notifyMissingSignOut() {
  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const checkIns = await Attendance.findAll({
      where: {
        type: 'sign-in',
        timestamp: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
      include: [
        {
          model: User,
          attributes: ['id', 'fullName', 'email'],
        },
      ],
    })

    const checkOuts = await Attendance.findAll({
      where: {
        type: 'sign-out',
        timestamp: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
    })

    const usersWithMissingSignOut = checkIns.filter((checkIn) => {
      return !checkOuts.some((checkOut) => checkOut.userId === checkIn.userId)
    })

    console.log(
      `Found ${usersWithMissingSignOut.length} users with missing sign-out`
    )

    for (const record of usersWithMissingSignOut) {
      if (record.User && record.User.email) {
        await sendNotification(
          'missing-signout-reminder', 
          record.User,
          {
            userName: record.User.fullName,
            checkInTime: new Date(record.timestamp).toLocaleTimeString(),
            date: today.toLocaleDateString(),
          }
        )
        console.log(`Sent missing sign-out reminder to ${record.User.email}`)
      }
    }
  } catch (error) {
    console.error('Error in notifyMissingSignOut function:', error)
  }
}

export const updateWorkdayStartTime = (
  hour = WORKDAY_START_HOUR,
  minute = WORKDAY_START_MINUTE
) => {
  global.WORKDAY_START_HOUR = hour
  global.WORKDAY_START_MINUTE = minute
  console.log(
    `Workday start time updated to ${hour}:${minute
      .toString()
      .padStart(2, '0')}`
  )
}


export const deadlineCron = () => {
  cron.schedule('0 9 * * *', async () => {
    // Run daily at 9 AM
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Find tasks due tomorrow
    const tasks = await Task.findAll({
      where: {
        dueDate: {
          [Op.between]: [
            tomorrow,
            new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000),
          ],
        },
        status: {
          [Op.ne]: 'completed',
        },
      },
      include: [{ model: User, as: 'Assignee' }],
    })

    // Send notifications
    for (const task of tasks) {
      if (task.assigneeId) {
        await sendNotificationToUser(task.assigneeId, {
          type: 'task_deadline',
          title: 'Task Due Tomorrow',
          message: `Task "${task.title}" is due tomorrow`,
          data: { taskId: task.id },
        })
      }
    }
  })
}
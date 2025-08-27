import sequelize from '../config/database.js'
import User from './User.js'
import Department from './Department.js'
import Attendance from './Attendance.js'
import Task from './Task.js'
import Communication from './Communication.js'
import CalendarEvent from './CalendarEvent.js'
import EventAttendee from './EventAttendee.js'
import File from './File.js'
import Folder from './Folder.js'
import Training from './Training.js'
import UserTraining from './UserTraining.js'
import Conversation from './Conversation.js'
import ConversationParticipant from './ConversationParticipant.js'
import WebAuthnCredential from './WebAuthnCredential.js'
import TempAuthData from './TempAuthData.js'
import Holiday from './Holiday.js'

User.belongsTo(Department, { foreignKey: 'departmentId' })
Department.hasMany(User, { foreignKey: 'departmentId', as: 'members' })

Department.belongsTo(User, { foreignKey: 'managerId', as: 'Manager' })

Attendance.belongsTo(User, { foreignKey: 'userId' })
User.hasMany(Attendance, { foreignKey: 'userId' })

Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'Assignee' })
User.hasMany(Task, { foreignKey: 'assigneeId', as: 'AssignedTasks' })

Task.belongsTo(User, { foreignKey: 'createdBy', as: 'Creator' })
User.hasMany(Task, { foreignKey: 'createdBy', as: 'CreatedTasks' })

Task.belongsTo(Department, { foreignKey: 'departmentId' })
Department.hasMany(Task, { foreignKey: 'departmentId' })

Communication.belongsTo(Department, { foreignKey: 'departmentId' })
Department.hasMany(Communication, { foreignKey: 'departmentId' })

CalendarEvent.belongsTo(User, { foreignKey: 'createdBy', as: 'Creator' })
User.hasMany(CalendarEvent, { foreignKey: 'createdBy', as: 'CreatedEvents' })

CalendarEvent.belongsToMany(User, { through: EventAttendee, as: 'Attendees' })
User.belongsToMany(CalendarEvent, { through: EventAttendee, as: 'Events' })

CalendarEvent.belongsTo(Department, { foreignKey: 'departmentId' })
Department.hasMany(CalendarEvent, { foreignKey: 'departmentId' })

File.belongsTo(User, { foreignKey: 'uploadedBy', as: 'Uploader' })
User.hasMany(File, { foreignKey: 'uploadedBy', as: 'UploadedFiles' })

File.belongsTo(Folder, { foreignKey: 'folderId' })
Folder.hasMany(File, { foreignKey: 'folderId' })

Folder.belongsTo(User, { foreignKey: 'createdBy', as: 'Creator' })
User.hasMany(Folder, { foreignKey: 'createdBy', as: 'CreatedFolders' })

Folder.belongsTo(Folder, { foreignKey: 'parentId', as: 'ParentFolder' })
Folder.hasMany(Folder, { foreignKey: 'parentId', as: 'Subfolders' })

Training.belongsTo(User, { foreignKey: 'createdBy', as: 'Creator' })
User.hasMany(Training, { foreignKey: 'createdBy', as: 'CreatedTrainings' })

Training.belongsToMany(User, { through: UserTraining, as: 'Trainees' })
User.belongsToMany(Training, { through: UserTraining, as: 'Trainings' })

// Communication and Conversation relationships
User.hasMany(Communication, { foreignKey: 'senderId', as: 'SentMessages' })
Communication.belongsTo(User, { foreignKey: 'senderId', as: 'Sender' })

Conversation.hasMany(Communication, { foreignKey: 'conversationId' })
Communication.belongsTo(Conversation, { foreignKey: 'conversationId' })

User.belongsToMany(Conversation, {
  through: ConversationParticipant,
  foreignKey: 'userId',
})
Conversation.belongsToMany(User, {
  through: ConversationParticipant,
  foreignKey: 'conversationId',
})

Department.hasMany(Conversation, { foreignKey: 'departmentId' })
Conversation.belongsTo(Department, { foreignKey: 'departmentId' })


User.hasMany(WebAuthnCredential, {
  foreignKey: 'userId',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
})
WebAuthnCredential.belongsTo(User, {
  foreignKey: 'userId',
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
})




export const syncModels = async (options = {}) => {
  try {
    console.log('Starting database synchronization...')

    await User.sync(options)
    console.log('User model synced')

    await Department.sync(options)
    console.log('Department model synced')

    await WebAuthnCredential.sync(options)
    console.log('WebAuthnCredential model synced')

    await Attendance.sync(options)
    console.log('Attendance model synced')

    await Task.sync(options)
    await Communication.sync(options)
    await CalendarEvent.sync(options)
    await EventAttendee.sync(options)
    await File.sync(options)
    await Folder.sync(options)
    await Training.sync(options)
    await UserTraining.sync(options)
    await Conversation.sync(options)
    await ConversationParticipant.sync(options)
    await TempAuthData.sync(options)
    await Holiday.sync(options)

    console.log('All models synced successfully')

    await addCustomIndexes()
  } catch (error) {
    console.error('Error syncing models:', error)
    throw error
  }
}

const addCustomIndexes = async () => {
  try {
    console.log('Adding custom indexes and constraints...')

    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS webauthn_user_id_index 
      ON "WebAuthnCredentials" ("userId")
    `)

    console.log('Custom indexes added successfully')
  } catch (error) {
    console.warn('Some indexes may already exist:', error.message)
  }
}

export {
  sequelize,
  User,
  Department,
  Attendance,
  Task,
  Communication,
  CalendarEvent,
  EventAttendee,
  File,
  Folder,
  Training,
  UserTraining,
  Conversation,
  ConversationParticipant,
  WebAuthnCredential,
  TempAuthData,
  Holiday,
}

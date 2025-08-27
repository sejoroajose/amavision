import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const EventAttendee = sequelize.define('EventAttendee', {
  status: {
    type: DataTypes.ENUM('pending', 'accepted', 'declined', 'tentative'),
    defaultValue: 'pending',
  },
})

export default EventAttendee

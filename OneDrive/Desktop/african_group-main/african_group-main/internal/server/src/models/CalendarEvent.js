import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const CalendarEvent = sequelize.define('CalendarEvent', {
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  startDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  endDate: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  location: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  isAllDay: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  recurrence: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  notifyBefore: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
})

export default CalendarEvent

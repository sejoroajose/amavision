import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const UserTraining = sequelize.define('UserTraining', {
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  trainingId: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  progress: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  completed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  completedDate: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  score: {
    type: DataTypes.FLOAT,
    allowNull: true,
  },
})

export default UserTraining

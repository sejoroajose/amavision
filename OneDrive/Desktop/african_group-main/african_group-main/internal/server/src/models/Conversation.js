import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const Conversation = sequelize.define('Conversation', {
  title: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  type: {
    type: DataTypes.ENUM('direct', 'group', 'department', 'announcement'),
    allowNull: false,
  },
  isGlobal: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  departmentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
})

export default Conversation

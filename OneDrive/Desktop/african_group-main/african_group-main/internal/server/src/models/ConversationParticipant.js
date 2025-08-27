import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'

const ConversationParticipant = sequelize.define(
  'ConversationParticipant',
  {
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    conversationId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    isAdmin: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    lastReadMessageId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: 'ConversationParticipants',
  }
)

export default ConversationParticipant

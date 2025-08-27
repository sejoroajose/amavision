import { DataTypes } from 'sequelize'
import { sequelize } from './index.js'

const TempAuthData = sequelize.define(
  'TempAuthData',
  {
    token: {
      type: DataTypes.STRING,
      primaryKey: true,
      allowNull: false,
    },
    challenge: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    attendanceType: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    locationType: {
      type: DataTypes.STRING,
      allowNull: true, 
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    tableName: 'temp_auth_data',
    timestamps: false,
    indexes: [{ fields: ['token'] }, { fields: ['expiresAt'] }],
  }
)

export default TempAuthData

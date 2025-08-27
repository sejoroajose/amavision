import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'
import { v4 as uuidv4 } from 'uuid'

const WebAuthnCredential = sequelize.define(
  'WebAuthnCredential',
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id',
      },
    },
    deviceId: {
      type: DataTypes.UUID,
      allowNull: true, 
      references: {
        model: 'Devices',
        key: 'id',
      },
    },
    credentialId: {
      type: DataTypes.BLOB,
      allowNull: false,
      unique: true,
    },
    publicKey: {
      type: DataTypes.BLOB,
      allowNull: false,
    },
    signCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
    },
    aaguid: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    platform: {
      type: DataTypes.ENUM('platform', 'cross-platform', 'unknown'),
      allowNull: false,
      defaultValue: 'unknown',
    },
    lastUsedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    credentialDeviceType: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    credentialBackedUp: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
    },
    usageCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
    },
  },
  {
    timestamps: true,
    indexes: [
      {
        fields: ['userId'],
      },
      {
        fields: ['deviceId'],
      },
      {
        fields: ['credentialId'],
        unique: true,
      },
      {
        fields: ['userId', 'isActive'],
      },
    ],
  }
)

export default WebAuthnCredential

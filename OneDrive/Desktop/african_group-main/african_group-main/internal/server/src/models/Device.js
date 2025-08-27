import { DataTypes } from 'sequelize'
import sequelize from '../config/database.js'
import { v4 as uuidv4 } from 'uuid'

const Device = sequelize.define(
  'Device',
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
    deviceIdentifier: {
      type: DataTypes.STRING(500), // Increased length for smart identifiers
      allowNull: false,
      unique: false,
    },
    deviceName: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'Unknown Device',
    },
    deviceType: {
      type: DataTypes.ENUM('mobile', 'tablet', 'desktop', 'unknown'),
      allowNull: false,
      defaultValue: 'unknown',
    },
    platform: {
      type: DataTypes.ENUM('platform', 'cross-platform', 'unknown'),
      allowNull: false,
      defaultValue: 'unknown',
    },
    // Enhanced fingerprinting fields for smart detection
    fingerprint: {
      type: DataTypes.STRING(500), // Hardware fingerprint
      allowNull: true,
      comment: 'Hardware-based device fingerprint for smart detection',
    },
    hardwareFingerprint: {
      type: DataTypes.STRING(500), // Additional hardware fingerprint
      allowNull: true,
      comment: 'Secondary hardware fingerprint for cross-validation',
    },
    canvasFingerprint: {
      type: DataTypes.TEXT, // Canvas fingerprint for enhanced detection
      allowNull: true,
      comment: 'Canvas-based fingerprint for persistent identification',
    },
    browserInfo: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    osInfo: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    // Enhanced metadata for smart detection
    registrationMetadata: {
      type: DataTypes.TEXT, // JSON field for storing device capabilities and registration info
      allowNull: true,
      comment:
        'JSON metadata including device capabilities, registration context, etc.',
    },
    deviceCapabilities: {
      type: DataTypes.TEXT, // JSON field for WebAuthn capabilities
      allowNull: true,
      comment: 'JSON object storing WebAuthn and biometric capabilities',
    },
    // Screen and hardware characteristics for matching
    screenResolution: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Screen resolution for device matching',
    },
    timezone: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Device timezone for additional matching',
    },
    language: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Device language settings',
    },
    // Enhanced security and management
    isAuthorized: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false,
    },
    lastUsed: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    registrationIP: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    isBlocked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    // Smart detection confidence tracking
    detectionConfidence: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Last smart detection confidence score (0-100)',
    },
    lastDetectionMethod: {
      type: DataTypes.ENUM(
        'exact_match',
        'fingerprint_match',
        'smart_detection',
        'manual_registration'
      ),
      allowNull: true,
      defaultValue: 'manual_registration',
      comment: 'Method used for last successful device detection',
    },
    // Usage tracking for smart algorithms
    usageCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: 'Number of times this device has been used for attendance',
    },
    lastSuccessfulAuth: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Last successful biometric authentication timestamp',
    },
    // Anti-fraud measures
    suspiciousActivityCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment:
        'Counter for suspicious activities (multiple failed attempts, etc.)',
    },
    isTrusted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment:
        'Whether this device is marked as trusted after successful verifications',
    },
  },
  {
    timestamps: true,
    indexes: [
      {
        fields: ['userId', 'deviceIdentifier'],
        name: 'user_device_identifier_idx',
      },
      {
        fields: ['userId', 'isAuthorized'],
        name: 'user_authorized_devices_idx',
      },
      {
        fields: ['deviceType'],
        name: 'device_type_idx',
      },
      {
        fields: ['fingerprint'],
        name: 'device_fingerprint_idx',
      },
      {
        fields: ['hardwareFingerprint'],
        name: 'hardware_fingerprint_idx',
      },
      {
        fields: ['lastUsed'],
        name: 'last_used_idx',
      },
      {
        fields: ['userId', 'isTrusted', 'isAuthorized'],
        name: 'trusted_authorized_devices_idx',
      },
      {
        fields: ['lastDetectionMethod'],
        name: 'detection_method_idx',
      },
    ],
    // Add model methods for smart detection
    instanceMethods: {
      // Update device usage statistics
      updateUsageStats: async function () {
        this.usageCount += 1
        this.lastUsed = new Date()
        this.lastSuccessfulAuth = new Date()

        // Mark as trusted after 5 successful uses
        if (this.usageCount >= 5 && !this.isTrusted) {
          this.isTrusted = true
        }

        return await this.save()
      },

      // Update detection confidence
      updateDetectionConfidence: async function (confidence, method) {
        this.detectionConfidence = confidence
        this.lastDetectionMethod = method
        return await this.save()
      },

      // Check if device needs re-verification
      needsReVerification: function () {
        if (!this.lastUsed) return true

        const daysSinceLastUse =
          (new Date() - new Date(this.lastUsed)) / (1000 * 60 * 60 * 24)

        // Require re-verification after 30 days of inactivity
        return daysSinceLastUse > 30
      },

      // Get device risk score
      getRiskScore: function () {
        let riskScore = 0

        // High risk if not trusted
        if (!this.isTrusted) riskScore += 30

        // Risk based on suspicious activity
        riskScore += this.suspiciousActivityCount * 10

        // Risk based on last detection confidence
        if (this.detectionConfidence && this.detectionConfidence < 80) {
          riskScore += 80 - this.detectionConfidence
        }

        // Risk based on inactivity
        if (this.lastUsed) {
          const daysSinceLastUse =
            (new Date() - new Date(this.lastUsed)) / (1000 * 60 * 60 * 24)
          if (daysSinceLastUse > 7)
            riskScore += Math.min(daysSinceLastUse * 2, 40)
        }

        return Math.min(riskScore, 100) // Cap at 100
      },
    },

    classMethods: {
      findByFingerprint: async function (fingerprint, userId, threshold = 80) {
        const devices = await this.findAll({
          where: {
            userId,
            isAuthorized: true,
            [sequelize.Op.or]: [
              { fingerprint },
              { hardwareFingerprint: fingerprint },
            ],
          },
        })

        return devices
      },

      // Find similar devices using multiple criteria
      findSimilarDevices: async function (
        deviceInfo,
        userId,
        confidenceThreshold = 70
      ) {
        const devices = await this.findAll({
          where: {
            userId,
            isAuthorized: true,
          },
        })

        return devices.filter((device) => {
          // Device matching logic would go here
          return true // Placeholder
        })
      },

      // Get trusted devices for a user
      getTrustedDevices: async function (userId) {
        return await this.findAll({
          where: {
            userId,
            isTrusted: true,
            isAuthorized: true,
            isBlocked: false,
          },
          order: [['lastUsed', 'DESC']],
        })
      },
    },
  }
)

export default Device

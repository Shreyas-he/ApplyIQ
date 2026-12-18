
const mongoose = require('mongoose')

const emailVerificationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true
    },

    password: {
      type: String,
      required: true
    },

    otpHash: {
      type: String,
      required: true
    },

    expiresAt: {
      type: Date,
      required: true
    },

    attempts: {
      type: Number,
      default: 0
    },

    lastSentAt: {
  type: Date,
  default: Date.now
},

sendCount: {
  type: Number,
  default: 1
},

sendWindowStartedAt: {
  type: Date,
  default: Date.now
}

  },
  {
    timestamps: true
  }
)

emailVerificationSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
)

const EmailVerification = mongoose.model(
  'EmailVerification',
  emailVerificationSchema
)

module.exports = EmailVerification

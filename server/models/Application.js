
const mongoose = require('mongoose')

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: true,
      trim: true
    },
    role: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      required: true,
      default: 'Applied'
    },
    date: {
      type: Date,
      required: true
    },
    interviewDate: {
      type: Date,
      default: null
    },
    followUpDate: {
      type: Date,
      default: null
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
)

const Application = mongoose.model('Application', applicationSchema)

module.exports = Application

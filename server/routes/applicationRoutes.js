
const express = require('express')
const mongoose = require('mongoose')
const Application = require('../models/Application')
const protect = require('../middleware/authMiddleware')

const router = express.Router()

router.use(protect)

function formatApplication(app) {
  return {
    id: app._id.toString(),
    company: app.company,
    role: app.role,
    status: app.status,
    date: app.date.toISOString().split('T')[0],
    interviewDate: app.interviewDate
      ? app.interviewDate.toISOString().split('T')[0]
      : '',
    followUpDate: app.followUpDate
      ? app.followUpDate.toISOString().split('T')[0]
      : '',
    notes: app.notes || ''
  }
}

// Get all applications
router.get('/', async (req, res) => {
  try {
    const applications = await Application.find({
      user: req.user._id
    }).sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      applications: applications.map(formatApplication)
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
})

// Add a new application
router.post('/', async (req, res) => {
  try {
    const {
      company,
      role,
      status,
      date,
      interviewDate,
      followUpDate,
      notes
    } = req.body

    if (!company || !role || !date) {
      return res.status(400).json({
        success: false,
        message: 'Company, role and application date are required.'
      })
    }

    const application = await Application.create({
      company,
      role,
      status: status || 'Applied',
      date,
      interviewDate: interviewDate || null,
      followUpDate: followUpDate || null,
      notes: notes || '',
      user: req.user._id
    })

    res.status(201).json({
      success: true,
      application: formatApplication(application)
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
})

// Update an application
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID.'
      })
    }

    const {
      company,
      role,
      status,
      date,
      interviewDate,
      followUpDate,
      notes
    } = req.body

    const application = await Application.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id
      },
      {
        company,
        role,
        status,
        date,
        interviewDate: interviewDate || null,
        followUpDate: followUpDate || null,
        notes: notes || ''
      },
      {
        new: true,
        runValidators: true
      }
    )

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.'
      })
    }

    res.status(200).json({
      success: true,
      application: formatApplication(application)
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
})

// Delete an application
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid application ID.'
      })
    }

    const application = await Application.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    })

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found.'
      })
    }

    res.status(200).json({
      success: true,
      message: 'Application deleted successfully.'
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    })
  }
})

module.exports = router

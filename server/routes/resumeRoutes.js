const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const Resume = require('../models/Resume')
const protect = require('../middleware/authMiddleware')
const router = express.Router()

router.use(protect)

const uploadDir = path.join(__dirname, '../uploads/resumes')

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname).toLowerCase()}`
    cb(null, uniqueName)
  }
})

const fileFilter = (req, file, cb) => {
  if (
    file.mimetype === 'application/pdf' &&
    path.extname(file.originalname).toLowerCase() === '.pdf'
  ) {
    cb(null, true)
  } else {
    cb(new Error('Only PDF files are allowed'))
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
})

// Upload resume
router.post('/upload', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please select a PDF file' })
    }

    const resume = await Resume.create({
      originalName: req.file.originalname,
      filename: req.file.filename,
      path: req.file.path,
      user: req.user._id
    })

    res.status(201).json(resume)
  } catch (error) {
    if (req.file) {
      fs.unlink(req.file.path, () => {})
    }

    res.status(500).json({ message: error.message })
  }
})

// Get user's resumes
router.get('/', async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.user._id })
      .sort({ createdAt: -1 })

    res.json(resumes)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Delete resume
router.delete('/:id', async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user._id
    })

    if (!resume) {
      return res.status(404).json({ message: 'Resume not found' })
    }

    if (fs.existsSync(resume.path)) {
      fs.unlinkSync(resume.path)
    }

    await resume.deleteOne()

    res.json({ message: 'Resume deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

module.exports = router
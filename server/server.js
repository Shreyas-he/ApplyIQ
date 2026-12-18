
const express = require('express')
const cors = require('cors')
require('dotenv').config()

// Import database connection
const connectDB = require('./config/db')

// Import routes
const applicationRoutes = require('./routes/applicationRoutes')
const authRoutes = require('./routes/authRoutes')
const resumeRoutes = require('./routes/resumeRoutes')

// Create Express application
const app = express()

// Define port
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())

// Home route
app.get('/', (req, res) => {
  res.send('ApplyIQ backend is running!')
})

// Health check route
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'ApplyIQ API is working!'
  })
})

// Application routes
app.use('/api/applications', applicationRoutes)
app.use('/api/resumes', resumeRoutes)
app.use('/uploads', express.static('uploads'))

// Authentication routes
app.use('/api/auth', authRoutes)

// Start server after database connection
const startServer = async () => {
  await connectDB()

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
}

startServer()

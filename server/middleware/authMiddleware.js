
const jwt = require('jsonwebtoken')
const User = require('../models/User')

const protect = async (req, res, next) => {
  try {
    let token

    // Get token from Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1]
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please login.'
      })
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    )

    // Find logged-in user
    const user = await User.findById(decoded.id).select('-password')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Please login again.'
      })
    }

    // Attach user to request
    req.user = user

    // Continue to the next middleware or route
    next()

 } catch (error) {
  console.log('AUTH ERROR:', error.message)

  return res.status(401).json({
    success: false,
    message: 'Invalid or expired token. Please login again.'
  })
}
}

module.exports = protect

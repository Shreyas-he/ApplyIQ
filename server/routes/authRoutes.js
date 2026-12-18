
const express = require('express')
const router = express.Router()

const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const crypto = require('crypto')

const User = require('../models/User')
const EmailVerification = require('../models/EmailVerification')

// POST - Send or Resend OTP
router.post('/send-otp', async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all details'
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address'
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters'
      })
    }

    if (!process.env.BREVO_API_KEY ||
        !process.env.BREVO_SENDER_EMAIL ||
        !process.env.BREVO_SENDER_NAME) {
      console.error('Brevo environment variables are missing')

      return res.status(500).json({
        success: false,
        message: 'Email service is not configured'
      })
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    })

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    const now = new Date()

    let verification = await EmailVerification.findOne({
      email: normalizedEmail
    })

    // Apply cooldown and rate limits
    if (verification) {
      const lastSentAt = verification.lastSentAt ||
        verification.createdAt || now

      const secondsSinceLastSend =
        (now - lastSentAt) / 1000

      // 60-second cooldown
      if (secondsSinceLastSend < 60) {
        const remaining = Math.ceil(
          60 - secondsSinceLastSend
        )

        return res.status(429).json({
          success: false,
          message: `Please wait ${remaining} seconds before requesting another OTP`
        })
      }

      const windowStartedAt =
        verification.sendWindowStartedAt ||
        verification.createdAt || now

      const windowExpired =
        now - windowStartedAt >= 15 * 60 * 1000

      if (windowExpired) {
        verification.sendCount = 0
        verification.sendWindowStartedAt = now
      }

      // Maximum 5 OTP emails in 15 minutes
      if ((verification.sendCount ?? 1) >= 5) {
        return res.status(429).json({
          success: false,
          message: 'OTP limit reached. Please try again after 15 minutes.'
        })
      }
    }

    // Generate a new 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString()

    const otpHash = crypto
      .createHash('sha256')
      .update(otp)
      .digest('hex')

    const hashedPassword = await bcrypt.hash(password, 10)

    // Save the new OTP and registration details
    if (verification) {
      verification.name = name.trim()
      verification.password = hashedPassword
      verification.otpHash = otpHash
      verification.expiresAt = new Date(
        now.getTime() + 10 * 60 * 1000
      )
      verification.attempts = 0
      verification.lastSentAt = now
      verification.sendCount =
        (verification.sendCount ?? 1) + 1

      await verification.save()
    } else {
      await EmailVerification.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        otpHash,
        expiresAt: new Date(
          now.getTime() + 10 * 60 * 1000
        ),
        attempts: 0,
        lastSentAt: now,
        sendCount: 1,
        sendWindowStartedAt: now
      })
    }

    // Send OTP using Brevo
    const brevoResponse = await fetch(
      'https://api.brevo.com/v3/smtp/email',
      {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          sender: {
            name: process.env.BREVO_SENDER_NAME,
            email: process.env.BREVO_SENDER_EMAIL
          },
          to: [{ email: normalizedEmail }],
          subject: 'Your ApplyIQ Verification Code',
          htmlContent: `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
              <h2>Welcome to ApplyIQ!</h2>
              <p>Your email verification code is:</p>
              <h1 style="letter-spacing: 8px;">${otp}</h1>
              <p>This code expires in 10 minutes.</p>
              <p>If you did not request this code, ignore this email.</p>
            </div>
          `
        })
      }
    )

    if (!brevoResponse.ok) {
      const errorData = await brevoResponse.json().catch(() => ({}))

      // Keep the rate-limit record even if delivery fails
      console.error('Brevo error:', errorData)

      return res.status(502).json({
        success: false,
        message: 'Unable to send verification email. Please try again later.'
      })
    }

    return res.json({
      success: true,
      message: 'Verification code sent to your email'
    })

  } catch (error) {
    console.error('Send OTP error:', error)

    return res.status(500).json({
      success: false,
      message: 'Something went wrong while sending OTP'
    })
  }
})

// POST - Verify OTP and create account
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body

    if (
      typeof email !== 'string' ||
      typeof otp !== 'string' ||
      !email.trim() ||
      !otp
    ) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required'
      })
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit OTP'
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const verification = await EmailVerification.findOne({
      email: normalizedEmail
    })

    if (!verification) {
      return res.status(400).json({
        success: false,
        message: 'No pending verification found. Please request a new OTP.'
      })
    }

    if (verification.expiresAt <= new Date()) {
      await EmailVerification.deleteOne({
        email: normalizedEmail
      })

      return res.status(400).json({
        success: false,
        message: 'OTP expired. Please request a new one.'
      })
    }

    if (verification.attempts >= 5) {
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Please request a new OTP.'
      })
    }

    verification.attempts += 1
    await verification.save()

    const submittedHash = crypto
      .createHash('sha256')
      .update(otp)
      .digest('hex')

    const isValid = crypto.timingSafeEqual(
      Buffer.from(submittedHash, 'hex'),
      Buffer.from(verification.otpHash, 'hex')
    )

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect OTP. Please try again.'
      })
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    })

    if (existingUser) {
      await EmailVerification.deleteOne({
        email: normalizedEmail
      })

      return res.status(409).json({
        success: false,
        message: 'Email already registered'
      })
    }

    const newUser = await User.create({
      name: verification.name,
      email: verification.email,
      password: verification.password
    })

    const token = jwt.sign(
      { id: newUser._id },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    await EmailVerification.deleteOne({
      email: normalizedEmail
    })

    return res.status(201).json({
      success: true,
      message: 'Email verified and account created successfully',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email
      }
    })

  } catch (error) {
    console.error('Verify OTP error:', error)

    return res.status(500).json({
      success: false,
      message: 'Something went wrong while verifying OTP'
    })
  }
})

// POST - Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password'
      })
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    })

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    )

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      })
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    )

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    })

  } catch (error) {
    console.error('Login error:', error)

    return res.status(500).json({
      success: false,
      message: 'Something went wrong while logging in'
    })
  }
})

module.exports = router

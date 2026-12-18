
import { useState, useEffect } from 'react'
import Calendar from 'react-calendar'
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts'
import 'react-calendar/dist/Calendar.css'
import './App.css'

const API_URL = 'http://localhost:5000/api/applications'
const AUTH_URL = 'http://localhost:5000/api/auth'

const STATUS_COLORS = {
  Applied: '#3b82f6',
  Shortlisted: '#8b5cf6',
  Interview: '#f59e0b',
  Selected: '#10b981',
  Rejected: '#ef4444'
}

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem('applyiq_token') || ''
  )

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('applyiq_user')
    return savedUser ? JSON.parse(savedUser) : null
  })

  const [authMode, setAuthMode] = useState('login')
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authMessage, setAuthMessage] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [resendTimer, setResendTimer] = useState(0)

  const [applications, setApplications] = useState([])
  const [resumes, setResumes] = useState([])
  const [resumeLoading, setResumeLoading] = useState(false)
  const [resumeMessage, setResumeMessage] = useState('')

  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [date, setDate] = useState('')
  const [interviewDate, setInterviewDate] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState('Applied')
  const [editingId, setEditingId] = useState(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('All')
  const [loading, setLoading] = useState(false)

  const [activePage, setActivePage] = useState('Dashboard')
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('applyiq_theme') === 'dark'
  )

  function toggleTheme() {
    setDarkMode(previousMode => {
      const nextMode = !previousMode
      localStorage.setItem('applyiq_theme', nextMode ? 'dark' : 'light')
      return nextMode
    })
  }

  function resetForm() {
    setCompany('')
    setRole('')
    setDate('')
    setInterviewDate('')
    setFollowUpDate('')
    setNotes('')
    setStatus('Applied')
    setEditingId(null)
  }

  function logout() {
    localStorage.removeItem('applyiq_token')
    localStorage.removeItem('applyiq_user')
    setToken('')
    setUser(null)
    setApplications([])
    setResumes([])
    resetForm()
    setActivePage('Dashboard')
  }

  async function fetchResumes() {
    try {
      const response = await fetch('http://localhost:5000/api/resumes', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch resumes')
      }

      setResumes(data)
    } catch (error) {
      setResumeMessage(error.message)
    }
  }

  async function uploadResume(e) {
    const file = e.target.files[0]

    if (!file) return

    if (file.type !== 'application/pdf') {
      setResumeMessage('Please select a PDF file')
      e.target.value = ''
      return
    }

    const formData = new FormData()
    formData.append('resume', file)

    setResumeLoading(true)
    setResumeMessage('')

    try {
      const response = await fetch('http://localhost:5000/api/resumes/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Resume upload failed')
      }

      setResumeMessage('Resume uploaded successfully!')
      await fetchResumes()
    } catch (error) {
      setResumeMessage(error.message)
    } finally {
      setResumeLoading(false)
      e.target.value = ''
    }
  }

  async function deleteResume(id) {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this resume?'
    )

    if (!confirmDelete) return

    try {
      const response = await fetch(`http://localhost:5000/api/resumes/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Resume deletion failed')
      }

      setResumeMessage('Resume deleted successfully!')
      await fetchResumes()
    } catch (error) {
      setResumeMessage(error.message)
    }
  }

  async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`
      }
    })

    const data = await response.json()

    if (response.status === 401) {
      logout()
      throw new Error('Your session has expired. Please log in again.')
    }

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Something went wrong')
    }

    return data
  }

  function saveSession(data) {
    localStorage.setItem('applyiq_token', data.token)
    localStorage.setItem('applyiq_user', JSON.stringify(data.user))

    setToken(data.token)
    setUser(data.user)
    setAuthEmail('')
    setAuthPassword('')
    setAuthName('')
    setAuthMessage('')
  }


  useEffect(() => {
  if (resendTimer <= 0) return

  const timer = setTimeout(() => {
    setResendTimer(previous => previous - 1)
  }, 1000)

  return () => clearTimeout(timer)
}, [resendTimer])
  
async function handleAuth(event) {
  event.preventDefault()
  setAuthLoading(true)
  setAuthMessage('')

  try {
    // Login flow
    if (authMode === 'login') {
      const response = await fetch(`${AUTH_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword
        })
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Login failed')
      }

      saveSession(data)
    }

    // Registration: Send OTP
    else if (!otpSent) {
      const response = await fetch(`${AUTH_URL}/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName,
          email: authEmail,
          password: authPassword
        })
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to send OTP')
      }

      setOtpSent(true)
      setResendTimer(60)
      setAuthMessage('OTP sent to your email. Please check your inbox.')
    }

    // Registration: Verify OTP
    else {
      const response = await fetch(`${AUTH_URL}/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          otp
        })
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'OTP verification failed')
      }

      saveSession(data)
    }

  } catch (error) {
    setAuthMessage(error.message)
  } finally {
    setAuthLoading(false)
  }
}

async function handleResendOtp() {
  setAuthLoading(true)
  setAuthMessage('')

  try {
    const response = await fetch(`${AUTH_URL}/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: authName,
        email: authEmail,
        password: authPassword
      })
    })

    const data = await response.json()

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Unable to resend OTP')
    }

    setOtp('')
    setResendTimer(60)
    setAuthMessage('A new verification code has been sent to your email.')

  } catch (error) {
    setAuthMessage(error.message)
  } finally {
    setAuthLoading(false)
  }
}


  async function fetchApplications() {
    setLoading(true)

    try {
      const data = await apiRequest(API_URL)
      setApplications(data.applications)
    } catch (error) {
      console.error('Fetch error:', error)

      if (!error.message.includes('session has expired')) {
        alert(error.message)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) {
      fetchApplications()
      fetchResumes()
    } else {
      setApplications([])
      setResumes([])
      setLoading(false)
    }
  }, [token])

  function formatDate(dateValue) {
    return new Date(dateValue + 'T00:00:00').toLocaleDateString(
      'en-GB',
      {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }
    )
  }

  function convertToInputDate(dateValue) {
    return String(dateValue || '').split('T')[0]
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (!company.trim() || !role.trim() || !date) {
      alert('Please fill in all required fields')
      return
    }

    const newApplication = {
      company: company.trim(),
      role: role.trim(),
      date,
      status,
      interviewDate: interviewDate || null,
      followUpDate: followUpDate || null,
      notes: notes.trim()
    }

    try {
      await apiRequest(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newApplication)
      })

      await fetchApplications()
      resetForm()
      alert('Application added successfully!')
    } catch (error) {
      alert(error.message)
    }
  }

  async function handleDelete(id) {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this application?'
    )

    if (!confirmDelete) return

    try {
      await apiRequest(`${API_URL}/${id}`, {
        method: 'DELETE'
      })

      await fetchApplications()

      if (editingId === id) resetForm()

      alert('Application deleted successfully!')
    } catch (error) {
      alert(error.message)
    }
  }

  function handleEdit(app) {
    setEditingId(app.id)
    setCompany(app.company)
    setRole(app.role)
    setDate(convertToInputDate(app.date))
    setInterviewDate(convertToInputDate(app.interviewDate))
    setFollowUpDate(convertToInputDate(app.followUpDate))
    setNotes(app.notes || '')
    setStatus(app.status)
    setActivePage('Dashboard')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleUpdate(event) {
    event.preventDefault()

    if (!company.trim() || !role.trim() || !date) {
      alert('Please fill in all required fields')
      return
    }

    const updatedApplication = {
      company: company.trim(),
      role: role.trim(),
      date,
      status,
      interviewDate: interviewDate || null,
      followUpDate: followUpDate || null,
      notes: notes.trim()
    }

    try {
      await apiRequest(`${API_URL}/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedApplication)
      })

      await fetchApplications()
      resetForm()
      alert('Application updated successfully!')
    } catch (error) {
      alert(error.message)
    }
  }

  const filteredApplications = applications.filter(app => {
    const matchesSearch =
      app.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.role.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus =
      filterStatus === 'All' || app.status === filterStatus

    return matchesSearch && matchesStatus
  })

  const shortlistedCount = applications.filter(
    app => app.status === 'Shortlisted'
  ).length

  const interviewCount = applications.filter(
    app => app.status === 'Interview'
  ).length

  const offersCount = applications.filter(
    app => app.status === 'Selected'
  ).length

  const today = new Date()

const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, '0'),
  String(today.getDate()).padStart(2, '0')
].join('-')

const sevenDaysLater = new Date(today)
sevenDaysLater.setDate(sevenDaysLater.getDate() + 7)

const upcomingLimit = [
  sevenDaysLater.getFullYear(),
  String(sevenDaysLater.getMonth() + 1).padStart(2, '0'),
  String(sevenDaysLater.getDate()).padStart(2, '0')
].join('-')

const pendingFollowUps = applications.filter(app =>
  app.followUpDate &&
  !['Selected', 'Rejected'].includes(app.status)
)

const overdueReminders = pendingFollowUps.filter(
  app => app.followUpDate < todayString
)

const todayReminders = pendingFollowUps.filter(
  app => app.followUpDate === todayString
)

const upcomingReminders = pendingFollowUps.filter(
  app =>
    app.followUpDate > todayString &&
    app.followUpDate <= upcomingLimit
)

  const offerRate = applications.length > 0
    ? Math.round((offersCount / applications.length) * 100)
    : 0

  const statusData = Object.keys(STATUS_COLORS).map(name => ({
    name,
    value: applications.filter(app => app.status === name).length
  }))

  const selectedDateString = [
    selectedDate.getFullYear(),
    String(selectedDate.getMonth() + 1).padStart(2, '0'),
    String(selectedDate.getDate()).padStart(2, '0')
  ].join('-')

  const selectedDateApplications = applications.filter(app => {
    const applicationDay = convertToInputDate(app.date)
    const interviewDay = convertToInputDate(app.interviewDate)

    return (
      applicationDay === selectedDateString ||
      interviewDay === selectedDateString
    )
  })

  function getTileClass({ date: tileDate, view }) {
    if (view !== 'month') return null

    const tileDateString = [
      tileDate.getFullYear(),
      String(tileDate.getMonth() + 1).padStart(2, '0'),
      String(tileDate.getDate()).padStart(2, '0')
    ].join('-')

    const hasInterview = applications.some(
      app => convertToInputDate(app.interviewDate) === tileDateString
    )

    const hasApplication = applications.some(
      app => convertToInputDate(app.date) === tileDateString
    )

    if (hasInterview && hasApplication) return 'both-dates'
    if (hasInterview) return 'interview-date'
    if (hasApplication) return 'application-date'

    return null
  }

  if (!token) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1 className="auth-logo">ApplyIQ</h1>
          <p className="auth-subtitle">
            Your intelligent job application tracker
          </p>

          <div className="auth-tabs">
            <button
              className={authMode === 'login' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => {
                setAuthMode('login')
                setAuthMessage('')
              }}
            >
              Login
            </button>

            <button
              className={authMode === 'register' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => {
                setAuthMode('register')
                setAuthMessage('')
              }}
            >
              Sign Up
            </button>
          </div>

          <form className="auth-form" onSubmit={handleAuth}>
            {authMode === 'register' && !otpSent && (
              <input
                type="text"
                placeholder="Full Name"
                value={authName}
                onChange={e => setAuthName(e.target.value)}
                required
              />
            )}

            {(!otpSent || authMode === 'login') && (
              <input
                type="email"
                placeholder="Email Address"
                value={authEmail}
                onChange={e => setAuthEmail(e.target.value)}
                required
              />
            )}

            
              {(!otpSent || authMode === 'login') && (
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password (minimum 6 characters)"
                    value={authPassword}
                    onChange={e => setAuthPassword(e.target.value)}
                    minLength="6"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(previous => !previous)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                        <path d="M9.9 5.2A10.8 10.8 0 0112 5c5.2 0 9 4.5 10 7-.4 1-1.2 2.2-2.4 3.3M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.5 4.8 7 10 7 1.2 0 2.3-.2 3.3-.6" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              )}


              {authMode === 'register' && otpSent && (
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  maxLength="6"
                  required
                />
              )}


              {authMode === 'register' && otpSent && (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="resend-otp-button"
                  disabled={authLoading || resendTimer > 0}
                >
                  {resendTimer > 0
                    ? `Resend OTP in ${resendTimer}s`
                    : 'Resend OTP'}
                </button>
              )}
              



            {authMessage && (
              <p className="auth-message">{authMessage}</p>
            )}

            <button type="submit" disabled={authLoading}>
              {authLoading
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Login to ApplyIQ'
                  : otpSent
                    ? 'Verify OTP'
                    : 'Send Verification Code'}
            </button>
          </form>

          <p className="auth-footer">
            Manage your applications. Track your progress. Get hired.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`app ${darkMode ? 'dark-mode' : ''}`}>
      <aside className="sidebar">
        <h2 className="logo">ApplyIQ</h2>

        <nav>
          {['Dashboard', 'My Applications', 'Calendar', 'Resume Manager', 'Settings'].map(page => (
            <a
              href="#"
              key={page}
              className={activePage === page ? 'active' : ''}
              onClick={e => {
                e.preventDefault()
                setActivePage(page)
              }}
            >
              {page}
            </a>
          ))}
        </nav>

        

        <div className="profile">
          <h4>{user?.name || 'My Profile'}</h4>
          <p>{user?.email || 'Student Account'}</p>
          <button className="logout-btn" onClick={logout}>Logout</button>
        </div>
      </aside>

      <main className="main-content">
        {activePage === 'Dashboard' && (
          <>
            <header className="header">
  <div>
    <h2>Dashboard</h2>
    <p>
      Welcome back, {user?.name || 'Student'}! Here's your application overview.
    </p>
  </div>

  <button
    className="theme-toggle"
    onClick={toggleTheme}
    type="button"
    title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
  >
    <span>{darkMode ? '☀️' : '🌙'}</span>
  </button>
</header>

            <section className="stats">
              <div className="stat-card total-card">
                <div className="stat-card-top">
                  <h3>Total Applications</h3>
                  <span className="stat-tag">TOTAL</span>
                </div>
                <h1>{applications.length}</h1>
                <p className="stat-description">All your job applications</p>
              </div>

              <div className="stat-card shortlisted-card">
                <div className="stat-card-top">
                  <h3>Shortlisted</h3>
                  <span className="stat-tag">PROGRESS</span>
                </div>
                <h1>{shortlistedCount}</h1>
                <p className="stat-description">Applications shortlisted</p>
              </div>

              <div className="stat-card interview-card">
                <div className="stat-card-top">
                  <h3>Interviews</h3>
                  <span className="stat-tag">ACTIVE</span>
                </div>
                <h1>{interviewCount}</h1>
                <p className="stat-description">Interview opportunities</p>
              </div>

              <div className="stat-card offers-card">
                <div className="stat-card-top">
                  <h3>Offers</h3>
                  <span className="stat-tag">SUCCESS</span>
                </div>
                <h1>{offersCount}</h1>
                <p className="stat-description">
                  {applications.length > 0
                    ? `${offerRate}% offer conversion rate`
                    : 'No offers yet'}
                </p>
              </div>
            </section>

            <section className="reminders-section">
              <div className="section-heading">
                <h2>Follow-up Reminders</h2>
                <p>Stay on top of your job applications</p>
              </div>

              <div className="reminder-categories">

                <div className="reminder-card overdue-reminder">
                  <h3>Overdue</h3>
                  <span>{overdueReminders.length}</span>
                </div>

                <div className="reminder-card today-reminder">
                  <h3>Due Today</h3>
                  <span>{todayReminders.length}</span>
                </div>

                <div className="reminder-card upcoming-reminder">
                  <h3>Upcoming</h3>
                  <span>{upcomingReminders.length}</span>
                </div>

              </div>

              <div className="reminder-list">

                
            {[...overdueReminders, ...todayReminders, ...upcomingReminders].map(app => {
              const reminderStatus = app.followUpDate < todayString
                ? 'Overdue'
                : app.followUpDate === todayString
                  ? 'Due Today'
                  : 'Upcoming'

              const daysOverdue = Math.floor(
                (new Date(todayString + 'T00:00:00') -
                  new Date(app.followUpDate + 'T00:00:00')) / (1000 * 60 * 60 * 24)
              )

              return (
                <div className="reminder-item" key={app.id}>
                  <div>
                    <h4>{app.company}</h4>
                    <p>{app.role}</p>
                    <small>Follow-up: {formatDate(app.followUpDate)}</small>

                    <div className={`reminder-status ${reminderStatus.toLowerCase().replace(' ', '-')}`}>
                      {reminderStatus}
                      {reminderStatus === 'Overdue' && ` · ${daysOverdue} day(s) overdue`}
                    </div>
                  </div>

                  <button onClick={() => handleEdit(app)}>
                    Edit
                  </button>
                </div>
              )
            })}


                {pendingFollowUps.length === 0 && (
                  <p className="no-reminders">
                    No follow-up reminders yet. Add a follow-up date to an application!
                  </p>
                )}

              </div>
            </section>

            <section className="analytics-grid">
              <div className="chart-card">
                <h2>Application Status Distribution</h2>
                {applications.length === 0 ? (
                  <p className="chart-empty">Add applications to view analytics.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label
                      >
                        {statusData.map(entry => (
                          <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="chart-card">
                <h2>Applications Overview</h2>
                {applications.length === 0 ? (
                  <p className="chart-empty">Add applications to view analytics.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={statusData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {statusData.map(entry => (
                          <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </section>

            <section className="applications">
              <h2>{editingId ? 'Edit Application' : 'Add New Application'}</h2>

              <form
                className="application-form"
                onSubmit={editingId ? handleUpdate : handleSubmit}
              >
                <input
                  type="text"
                  placeholder="Company Name"
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  required
                />

                <input
                  type="text"
                  placeholder="Job Role"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  required
                />

                <div className="date-field">
                  <label>Application Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    required
                  />
                </div>

                <div className="date-field">
                  <label>Interview Date (Optional)</label>
                  <input
                    type="date"
                    value={interviewDate}
                    onChange={e => setInterviewDate(e.target.value)}
                  />
                </div>

                <div className="date-field full-width-field">
                  <label>Follow-up Date (Optional)</label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={e => setFollowUpDate(e.target.value)}
                  />
                </div>

                <div className="notes-field">
                  <label>Personal Notes (Optional)</label>
                  <textarea
                    placeholder="Add HR contact details, interview preparation, feedback, etc."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    rows="3"
                  />
                </div>

                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                >
                  <option value="Applied">Applied</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interview">Interview</option>
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                </select>

                <button type="submit">
                  {editingId ? 'Update Application' : 'Add Application'}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}
              </form>
            </section>

            <section className="applications">
              <h2>Recent Applications</h2>

              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Role</th>
                    <th>Date Applied</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {applications.slice(0, 5).map(app => (
                    <tr key={app.id}>
                      <td>{app.company}</td>
                      <td>{app.role}</td>
                      <td>{formatDate(convertToInputDate(app.date))}</td>
                      <td>{app.status}</td>
                      <td>
                        <button
                          className="edit-btn"
                          onClick={() => handleEdit(app)}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-btn"
                          onClick={() => handleDelete(app.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {applications.length === 0 && (
                    <tr>
                      <td colSpan="5">No applications added yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </>
        )}

        {activePage === 'Calendar' && (
          <>
            <header className="header">
              <h2>Application Calendar</h2>
              <p>Track your application dates and upcoming interviews.</p>
            </header>

            <section className="calendar-layout">
              <div className="calendar-card">
                <h2>Monthly Overview</h2>

                <Calendar
                  value={selectedDate}
                  onChange={setSelectedDate}
                  tileClassName={getTileClass}
                />

                <div className="calendar-legend">
                  <span className="legend-dot"></span>
                  Application date

                  <span className="legend-dot interview-dot"></span>
                  Interview date
                </div>
              </div>

              <div className="calendar-details">
                <h2>
                  {selectedDate.toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </h2>

                <h3>Applications and interviews</h3>

                {selectedDateApplications.length === 0 ? (
                  <p className="chart-empty">
                    No applications or interviews recorded for this date.
                  </p>
                ) : (
                  selectedDateApplications.map(app => {
                    const isApplicationDate =
                      convertToInputDate(app.date) === selectedDateString

                    const isInterviewDate =
                      convertToInputDate(app.interviewDate) === selectedDateString

                    return (
                      <div className="calendar-application" key={app.id}>
                        <h3>{app.company}</h3>
                        <p>{app.role}</p>

                        {isApplicationDate && (
                          <span className="calendar-status">
                            Application date
                          </span>
                        )}

                        {isInterviewDate && (
                          <span className="calendar-status interview">
                            Interview scheduled
                          </span>
                        )}

                        <span className={`calendar-status ${app.status.toLowerCase()}`}>
                          Status: {app.status}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
            </section>
          </>
        )}

        {activePage === 'My Applications' && (
          <>
            <header className="header">
              <h2>My Applications</h2>
              <p>View all your job and internship applications.</p>
            </header>

            <section className="applications">
              <div className="search-filter">
                <input
                  type="text"
                  placeholder="Search company or job role..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />

                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Applied">Applied</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Interview">Interview</option>
                  <option value="Selected">Selected</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Role</th>
                    <th>Date Applied</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredApplications.map(app => (
                    <tr key={app.id}>
                      <td>{app.company}</td>
                      <td>{app.role}</td>
                      <td>{formatDate(convertToInputDate(app.date))}</td>
                      <td>{app.status}</td>
                      <td>
                        <button className="edit-btn" onClick={() => handleEdit(app)}>
                          Edit
                        </button>
                        <button className="delete-btn" onClick={() => handleDelete(app.id)}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredApplications.length === 0 && (
                    <tr>
                      <td colSpan="5">No applications found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>
          </>
        )}

        {activePage === 'Resume Manager' && (
          <div className="resume-manager">
            <header className="resume-header">
              <div>
                <h2>Resume Manager</h2>
                <p>Organize and manage your professional resumes.</p>
              </div>

              <div className="resume-count">
                <span>{resumes.length}</span>
                <small>Total Resumes</small>
              </div>
            </header>

            <section className="resume-upload-panel">
              <div className="upload-icon">
                <span>↑</span>
              </div>

              <h3>Upload a New Resume</h3>
              <p>
                Keep your resumes organized and ready for your next opportunity.
              </p>

              <label className="resume-upload-button">
                {resumeLoading ? 'Uploading...' : '+ Choose PDF Resume'}
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={uploadResume}
                  disabled={resumeLoading}
                  hidden
                />
              </label>

              <span className="upload-hint">
                PDF format only · Maximum file size 5 MB
              </span>

              {resumeMessage && (
                <p className="resume-message">{resumeMessage}</p>
              )}
            </section>

            <section className="resume-library">
              <div className="resume-library-header">
                <div>
                  <h3>Your Resumes</h3>
                  <p>All your uploaded resumes in one place.</p>
                </div>

                <span className="resume-total">{resumes.length} files</span>
              </div>

              {resumes.length === 0 ? (
                <div className="resume-empty">
                  <div className="empty-resume-icon">📄</div>
                  <h3>No resumes uploaded yet</h3>
                  <p>Upload your first resume to get started.</p>
                </div>
              ) : (
                <div className="resume-list">
                  {resumes.map(resume => (
                    <div className="resume-card" key={resume._id}>
                      <div className="resume-file-icon">
                        <span>PDF</span>
                      </div>

                      <div className="resume-file-info">
                        <h4 title={resume.originalName}>
                          {resume.originalName}
                        </h4>
                        <p>
                          Uploaded {new Date(resume.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <span className="resume-file-type">PDF</span>

                      <div className="resume-actions">
                        <button
                          className="resume-view-button"
                          onClick={() =>
                            window.open(
                              `http://localhost:5000/uploads/resumes/${resume.filename}`,
                              '_blank'
                            )
                          }
                        >
                          View
                        </button>

                        <button
                          className="resume-delete-button"
                          onClick={() => deleteResume(resume._id)}
                          title="Delete resume"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {activePage === 'Settings' && (
          <>
            <header className="header">
              <h2>Settings</h2>
              <p>Manage your ApplyIQ account.</p>
            </header>

            <section className="applications">
              <h2>Account Information</h2>
              <p><strong>Name:</strong> {user?.name}</p>
              <p><strong>Email:</strong> {user?.email}</p>
              <button className="logout-btn" onClick={logout}>Logout</button>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

export default App
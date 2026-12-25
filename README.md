# ApplyIQ

A full-stack job application tracker for managing applications, interviews, follow-ups, and resumes in one workspace.

ApplyIQ gives job seekers a dashboard of their application pipeline, a calendar for important dates, and a searchable record of each opportunity.

## Features

- **Application tracking** — Create, edit, and delete applications with company, role, status, dates, and notes.
- **Pipeline analytics** — View status distributions and application counts using pie and bar charts.
- **Calendar** — See application and interview dates in a monthly view.
- **Follow-up reminders** — Review overdue, due-today, and upcoming follow-ups on the dashboard.
- **Search and filters** — Find applications by company or role and filter by status.
- **Resume manager** — Upload, view, and delete PDF resumes up to 5 MB.
- **Account access** — Register with an email verification code, then sign in with a password. The API uses JWTs for authenticated requests.
- **Theme preference** — Switch between light and dark modes.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, React Calendar, Recharts |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | bcryptjs, JSON Web Tokens |
| File uploads | Multer |
| Verification email | Brevo API |

## How it works

The React client calls the Express API. The server connects to MongoDB through Mongoose and scopes application and resume records to the authenticated user. Registration uses Brevo to send an email verification code.

## Local setup

### Prerequisites

- Node.js 22.12+ and npm
- A local MongoDB instance or a MongoDB Atlas connection string
- A Brevo API key and verified sender email for registration

### 1. Install dependencies

From the repository root, run

```sh
npm ci --prefix server
npm ci --prefix client
```

### 2. Configure the server

Create `server/.env` and replace the placeholder values.

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/applyiq
JWT_SECRET=replace_with_a_long_random_secret
BREVO_API_KEY=replace_with_your_brevo_key
BREVO_SENDER_EMAIL=sender@example.com
BREVO_SENDER_NAME=ApplyIQ
```

Keep credentials out of version control. Use your Atlas URI for `MONGO_URI` if you prefer a hosted database.

### 3. Start the API

From the repository root, run

```sh
npm run dev --prefix server
```

Check the [health endpoint](http://localhost:5000/api/health). The client currently expects the API at port 5000.

### 4. Start the client

In a second terminal, from the repository root, run

```sh
npm run dev --prefix client
```

Open the local URL printed by Vite. Register using an email address you can access and enter the verification code.

## Project entry points

| Path | Purpose |
| --- | --- |
| `client/src/App.jsx` | Main interface, dashboard, calendar, and API requests |
| `server/server.js` | Express server and route registration |
| `server/config/db.js` | MongoDB connection |
| `server/routes/authRoutes.js` | Registration, email verification, and login |
| `server/routes/applicationRoutes.js` | Application CRUD endpoints |
| `server/routes/resumeRoutes.js` | Resume upload, listing, and deletion |

## API overview

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API availability |
| POST | `/api/auth/send-otp` | Send a registration code |
| POST | `/api/auth/verify-otp` | Verify the code and create an account |
| POST | `/api/auth/login` | Sign in |
| GET, POST | `/api/applications` | List or create applications |
| PUT, DELETE | `/api/applications/:id` | Update or delete an application |
| GET | `/api/resumes` | List resumes |
| POST | `/api/resumes/upload` | Upload a PDF |
| DELETE | `/api/resumes/:id` | Delete a resume |

Application and resume API routes require a bearer token.

## Frontend build

```sh
npm run build --prefix client
```

The production build is written to `client/dist/`.

## Resume privacy

The current server serves uploaded files under `/uploads` without authentication. Use sample resumes for local demonstrations until access-controlled file serving is implemented.

# ApplyIQ

ApplyIQ helps job seekers track applications and plan interviews.

## Features

- Register with email verification and sign in with a password.
- Update application statuses and review interview dates on a calendar.
- Explore application trends with charts.
- Upload and manage resumes.

## Technology

The React client uses Vite, React Calendar, and Recharts. The Node.js API uses Express, MongoDB with Mongoose, bcryptjs, JSON Web Tokens, Multer, and Brevo for verification emails.

## Local setup

Use Node.js 22.12+ with npm, a running MongoDB instance, and a Brevo account with a verified sender for registration.

From the project root, install both sets of dependencies.

```sh
npm ci --prefix server
npm ci --prefix client
```

Create `server/.env` using the settings below. Replace the placeholders with a long random signing secret, your Brevo API key, and your verified email address.

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/applyiq
JWT_SECRET=replace_with_random_secret
BREVO_API_KEY=replace_with_brevo_key
BREVO_SENDER_EMAIL=sender@example.com
BREVO_SENDER_NAME=ApplyIQ
```

Start the API from the project root.

```sh
npm run dev --prefix server
```

Check [API health](http://localhost:5000/api/health). The client expects port 5000.

In another terminal at the project root, start the client and open the local URL printed by Vite.

```sh
npm run dev --prefix client
```

Run `npm run build --prefix client` to build the frontend into `client/dist/`.

## Resume privacy

The server stores resumes in `server/uploads/resumes/` and serves files under `/uploads` without authentication. Use sample resumes until access controls are in place. Git ignores uploads and local environment files.

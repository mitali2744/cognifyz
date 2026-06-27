# Cognifyz Task 6

This task implements database integration and user authentication using Node.js, SQLite, and JWT.

## Files
- `app.js` — Express server with SQLite tables for users and notes
- `public/index.html` — front-end authentication and note management UI
- `public/script.js` — client logic for register/login and protected note CRUD
- `public/styles.css` — UI styling

## Setup
```bash
cd task6
npm install
npm start
```

## Usage
1. Open `http://localhost:3006`
2. Register a new user
3. Login with the registered credentials
4. Create notes and view them securely

## API Endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/notes`
- `POST /api/notes`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`
- `GET /api/me`

JWT tokens must be sent in the `Authorization: Bearer <token>` header for protected endpoints.

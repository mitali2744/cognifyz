# Cognifyz Technologies – Full Stack Development Internship

Completed projects for the Cognifyz Technologies Full Stack Development Internship Program.

---

## Tasks Overview

| Task | Level | Description | Port |
|------|-------|-------------|------|
| Task 1 | Beginner | HTML Structure & Basic Server Interaction (EJS + Express) | 3000 |
| Task 2 | Beginner | Inline Styles, Client & Server-Side Validation | 3001 |
| Task 3 | Intermediate | Advanced CSS Styling & Responsive Design (Bootstrap) | — |
| Task 4 | Intermediate | Complex Form Validation & Dynamic DOM Manipulation | — |
| Task 5 | Advanced | RESTful API Integration & Front-End CRUD | 3005 |
| Task 6 | Advanced | Database Integration (SQLite) & JWT Authentication | 3006 |
| Task 7 | Expert | Advanced API Usage & External API Integration | 3007 |
| Task 8 | Expert | Advanced Server-Side Functionality (Middleware, Cache, Jobs) | 3008 |

---

## How to Run

### Tasks 1 & 2 (Express + EJS)
```bash
# Task 1
cd cognifyz
npm install
node app.js
# Visit http://localhost:3000

# Task 2
cd task2
npm install
node app.js
# Visit http://localhost:3001
```

### Tasks 3 & 4 (Static HTML — no server needed)
Open `task3/index.html` or `task4/index.html` directly in a browser.

### Tasks 5–8 (Express API servers)
```bash
cd task5   # or task6, task7, task8
npm install
node app.js
```

---

## Tech Stack
- **Backend:** Node.js, Express.js
- **Templating:** EJS
- **Database:** SQLite (task6)
- **Auth:** JWT + bcrypt (task6)
- **Frontend:** HTML5, CSS3, Bootstrap 5, Vanilla JS
- **External APIs:** Open-Meteo (weather), JokeAPI (task7)
- **Middleware:** Morgan, CORS, express-rate-limit (task7), UUID (task8)

---

## Features by Task

### Task 1 — Basic Server Interaction
- Express server with EJS rendering
- Form submission with server-side validation
- Error display and success result page

### Task 2 — Validation
- Inline JavaScript client-side validation
- Server-side validation with error feedback
- In-memory temporary storage of submissions

### Task 3 — Responsive Design
- Bootstrap 5 responsive grid layout
- CSS transitions, glassmorphism, hover animations
- Multi-section page with testimonial and contact form

### Task 4 — Dynamic DOM
- Hash-based client-side routing (SPA)
- Live form preview as you type
- Password strength indicator
- Complex validation rules

### Task 5 — RESTful API
- Full CRUD API (`GET`, `POST`, `PUT`, `DELETE`)
- Front-end fetches and displays data dynamically
- Task stats dashboard (total/pending/done)

### Task 6 — Auth & Database
- SQLite database with users and notes tables
- bcrypt password hashing
- JWT token authentication
- Protected API endpoints

### Task 7 — Advanced API
- Rate limiting (express-rate-limit)
- Morgan request logging
- Open-Meteo weather API integration
- JokeAPI integration
- Server-side caching (5-min TTL)
- OAuth 2.0 informational endpoint

### Task 8 — Advanced Server-Side
- Custom request ID middleware
- Morgan HTTP logger
- In-memory cache with TTL, hit/miss stats
- Background job queue (report, email, cleanup)
- Auto-scheduler (cleanup every 2 minutes)
- Live server log viewer

---

#cognifyz #cognifyzTech #cognifyzTechnologies

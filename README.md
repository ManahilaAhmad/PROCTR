# PROCTR

Secure lab-exam management: proctoring, submissions and programming exam checking.

```
PROCTR/
├── backend/            Express API (Supabase PostgreSQL + Storage)
│   ├── controllers/    request handlers
│   ├── routes/         API routes (/api/...)
│   ├── middleware/     sessions, permissions, security
│   ├── service/        storage, email, schema helpers
│   ├── examChecking/   test-case grading engine (Judge0 client, grader, AI checker)
│   ├── scripts/        one-off seed / migration / admin scripts (run via npm scripts)
│   ├── tests/          backend tests (npm test)
│   └── server.js
├── website/            React (Vite) web portal for all roles
├── Desktop/            Electron desktop app for students and teachers/invigilators
│   ├── src/            renderer UI
│   ├── python_sensors/ OS-level proctoring sensors
│   └── ai-sidecar/     fuzzy-logic activity scoring service
├── Database/           schema, seed data and SQL migrations
└── Docs/               setup guides and reports
```

## Running locally

```sh
cd backend && npm install && npm start     # API on http://localhost:5000
cd website && npm install && npm run dev   # web portal
cd Desktop && npm install && npm start     # desktop app
```

Configuration lives in `backend/.env` (`DATABASE_URL`, Supabase, SMTP, code runner).
See `Docs/exam_checking.md` for programming exam checking.

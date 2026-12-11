# Socialite

A full-stack social media platform built with React 19 and Express 5.

## Folder Map

```
new_app/
├── socialite-frontend/   React 19 + Tailwind CSS (via CRA)
│   └── src/
│       ├── components/   Page and feature components
│       ├── utils/        Axios config, hooks, text parser, theme
│       └── index.js      Entry point
├── socialize-backend/    Express 5 + Mongoose 9
│   ├── middleware/       Auth, rate limiting, validation, error handling
│   ├── models/          Mongoose schemas (User, Post, Story, Reel, etc.)
│   ├── routes/          REST API endpoints
│   ├── uploads/         User-uploaded media (gitignored)
│   └── server.js        App entry point
└── README.md            ← you are here
```

## Prerequisites

- **Node.js** ≥ 18 (developed on v22)
- **npm** ≥ 9
- A **MongoDB Atlas** cluster (or local MongoDB)

## Setup

### 1. Clone & install

```bash
git clone <repo-url> && cd new_app

# Backend
cd socialize-backend
cp .env.example .env        # then fill in real values
npm install
cd ..

# Frontend
cd socialite-frontend
cp .env.example .env        # optional — defaults work for local dev
npm install
cd ..
```

### 2. Environment variables

#### Backend (`socialize-backend/.env`)

| Variable       | Required | Description                                      |
|----------------|----------|--------------------------------------------------|
| `PORT`         | No       | Server port (default `5000`)                     |
| `MONGODB_URI`  | **Yes**  | MongoDB connection string                        |
| `JWT_SECRET`   | **Yes**  | ≥ 32-character secret for signing JWTs           |
| `NODE_ENV`     | No       | `development` or `production`                    |
| `FRONTEND_URL` | No       | Allowed CORS origin (default `http://localhost:3000`) |

> The server **exits immediately** if `JWT_SECRET` is missing or shorter than 32 characters.

#### Frontend (`socialite-frontend/.env`)

| Variable           | Required | Description                              |
|--------------------|----------|------------------------------------------|
| `REACT_APP_API_URL`| No       | Backend API base URL (default `http://localhost:5000/api`) |

### 3. Run locally

```bash
# Terminal 1 — backend
cd socialize-backend
npm run dev          # nodemon on port 5000

# Terminal 2 — frontend
cd socialite-frontend
npm start            # CRA dev server on port 3000
```

### 4. Production build

```bash
cd socialite-frontend
npm run build        # outputs to build/
```

## Tech Stack

| Layer    | Technology |
|----------|-----------|
| Frontend | React 19, Tailwind CSS 3, Framer Motion, React Router 6, Axios |
| Backend  | Express 5, Mongoose 9, JWT, Multer, Sharp, Helmet |
| Database | MongoDB Atlas |

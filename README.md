# Student CRUD Application (MERN + JWT)

A deployable student management application with React + Vite, Express, Node.js, JWT authentication, and MongoDB Atlas.

## Features
- User registration and login with JWT authentication and bcrypt password hashing
- Protected student CRUD API routes (`Authorization: Bearer <token>`)
- Create, list, update and delete students
- Search by name, email or course
- Server-side validation and duplicate-email handling
- Responsive layout, loading/error messages and delete confirmation
- Helmet, CORS allow-list, JSON body limit and API rate limiting

## Project structure
- `backend/` — Express REST API, JWT auth middleware, and Mongoose models (`User`, `Student`)
- `frontend/` — React/Vite user interface with login/register flow
- `render.yaml` — Render backend service blueprint
- `vercel.json` — Vercel frontend build configuration (and `frontend/vercel.json` for `frontend` root dir)

## API Endpoints
- `GET /api/health` — Public health & MongoDB status check
- `POST /api/auth/register` — Create an account and return `{ token, user }`
- `POST /api/auth/login` — Sign in and return `{ token, user }`
- `GET /api/auth/me` — Get current authenticated user (JWT required)
- `GET /api/students?search=` — List/search students (JWT required)
- `POST /api/students` — Create a student (JWT required)
- `PUT /api/students/:id` — Update a student (JWT required)
- `DELETE /api/students/:id` — Delete a student (JWT required)

## Run locally
1. Install Node.js LTS and create a MongoDB Atlas database.
2. In `backend/`, run `npm install`, copy `.env.example` to `.env`, and set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN=http://localhost:5173`.
3. In a terminal, run `cd backend && npm run dev`.
4. In another terminal, run `cd frontend && npm install`, copy `.env.example` to `.env`, then run `npm run dev`.
5. Open the Vite URL printed in the terminal (normally http://localhost:5173).

## Deployment summary
- Deploy `backend/` as a Render Web Service (or via `render.yaml`). Build: `npm install`; Start: `npm start`.
- Add `MONGODB_URI`, `CLIENT_ORIGIN` (your exact Vercel frontend origin, no trailing slash), `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, and `NODE_ENV=production` in Render environment variables.
- Deploy `frontend/` to Vercel (Root Directory: `frontend`, Framework: `Vite`, Build: `npm run build`, Output: `dist`). Set `VITE_API_URL` to `https://YOUR-RENDER-SERVICE.onrender.com/api`.
- Redeploy the frontend after changing `VITE_API_URL`. Update Render `CLIENT_ORIGIN` to the exact deployed Vercel origin and redeploy Render.

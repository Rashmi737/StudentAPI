# Student Management System

## Overview

**Student Management System** is a full-stack web application and REST API for storing, searching, sorting, and managing student records. It provides a public student registration form, JWT-authenticated role-based access control (`admin` and `staff`), MongoDB aggregation-powered pagination and average marks sorting, and a responsive React dashboard.

## Tech Stack

- **Backend:** Node.js 20+, Express 4.x, Mongoose, `express-validator`, `bcryptjs`, `jsonwebtoken`, `helmet`, `express-rate-limit`, `express-mongo-sanitize`, `morgan`, `cors`, `dotenv`
- **Frontend:** React 18, Vite, `react-router-dom`, plain CSS
- **Database:** MongoDB (MongoDB Atlas in production; `mongodb-memory-server` fallback in development when `MONGODB_URI` is unset)

## Features

- **Secure JWT Login & Refresh:** 7-day signed Bearer tokens, 12-round `bcryptjs` password hashing, and `/api/auth/refresh` supporting valid or recently expired tokens (up to 30 days).
- **Role-Based Access Control (RBAC):** `admin` and `staff` roles; both can view, create, update, and toggle student records, while only `admin` can delete records (`403` returned for `staff`).
- **Search, Sort & Pagination:** MongoDB aggregation pipeline (`$addFields` `avgMarks`, `$facet`) supporting case-insensitive regex-escaped `search`, page/limit pagination (max 100), and sorting by `marks`, `-marks`, `name`, `-name`, `enrolledAt`, and `-enrolledAt`.
- **Public Student Registration:** Open `POST /api/students` endpoint with sparse unique indexes on `rollNumber` and `email` so optional fields never collide.
- **API Hardening:** Helmet security headers, NoSQL injection sanitization, `10kb` JSON body limit, and tiered IP rate limiting (`100` req/15 min on `/api`, `10` req/15 min on `/api/auth/login` and `/api/auth/register`).

## API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Health check (`200 {"status":"ok"}`) |
| `POST` | `/api/auth/register` | Public | Register a new `staff` account (`201`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT (`200` / `401`) |
| `POST` | `/api/auth/refresh` | Bearer Token | Issue new 7-day JWT if valid or expired `<= 30` days (`200` / `401`) |
| `GET` | `/api/students` | Authenticated | List students with `page`, `limit`, `search`, and `sort` (`200`) |
| `GET` | `/api/students/:id` | Authenticated | Get a single student by ID (`200` / `404` / `400`) |
| `POST` | `/api/students` | Public | Register a new student (`201` / `400` / `409`) |
| `PUT` | `/api/students/:id` | Authenticated | Full update of a student record (`200` / `404` / `409`) |
| `PATCH` | `/api/students/:id` | Authenticated | Partial update of a student record (`200` / `404`) |
| `DELETE` | `/api/students/:id` | Admin Only | Delete a student record (`204` / `403` for staff / `404`) |

## Environment Variables

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Server listening port | `3001` |
| `MONGODB_URI` | MongoDB connection string (required in production) | `mongodb+srv://...` |
| `JWT_SECRET` | Secret key used to sign and verify JWT tokens | Long random string |
| `JWT_EXPIRES_IN` | Token expiration duration | `7d` |
| `NODE_ENV` | Runtime environment (`development` or `production`) | `production` |

## Demo Logins

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Admin** | `admin@demo.com` | `Admin@123` | Full CRUD including Delete (`204`) |
| **Staff** | `staff@demo.com` | `Staff@123` | View, Create, Edit, Toggle Active (`403` on Delete) |

## Local Setup

1. **Install dependencies and build the frontend:**
   ```bash
   npm install
   npm run build
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` (leave `MONGODB_URI=` blank in development to use the built-in in-memory MongoDB server):
   ```bash
   cp .env.example .env
   ```
3. **Start the server:**
   ```bash
   npm start        # or `npm run dev` for nodemon
   ```
   If the `users` collection is empty on startup, the server automatically seeds the demo accounts and sample student records.
4. **Optional frontend dev server (with hot reload):**
   ```bash
   npm run dev --prefix client
   ```
5. **Manual seed (when `MONGODB_URI` is set):**
   ```bash
   npm run seed
   ```

## Deployment on Render

1. Push the repository to GitHub.
2. Create a **Web Service** on Render connected to the repository:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
3. Configure environment variables in the Render dashboard:
   - `MONGODB_URI` — your MongoDB Atlas connection string
   - `JWT_SECRET` — a strong random secret string
   - `NODE_ENV` — `production`
   - `JWT_EXPIRES_IN` — `7d` (optional)
4. Deploy. In production mode, Express serves the compiled React app from `client/dist` for all non-`/api` routes and automatically seeds demo users and students if the database is empty.

## Deployment on Vercel

This repository includes [vercel.json](vercel.json) and the serverless Express entrypoint [api/index.js](api/index.js) so you can deploy both the Vite React frontend (`client/dist`) and the Express API together on Vercel:

1. Push the repository to GitHub.
2. Go to the **Vercel Dashboard** → **Add New Project** → import your GitHub repository.
3. Keep the root directory as `./` (Vercel reads [vercel.json](vercel.json): Build Command `npm run build`, Output Directory `client/dist`).
4. Add Environment Variables in Vercel **Project Settings → Environment Variables**:
   - `MONGODB_URI` — your MongoDB Atlas connection string (ensure Atlas Network Access allows `0.0.0.0/0`)
   - `JWT_SECRET` — a strong random secret string
   - `NODE_ENV` — `production`
   - `JWT_EXPIRES_IN` — `7d` (optional)
5. Click **Deploy**. Vercel serves the React app from `client/dist` and routes `/api/*` and `/health` to `api/index.js`.

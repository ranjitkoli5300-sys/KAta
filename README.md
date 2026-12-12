# KATA – Event Ticket Booking System

> **"Discover Events. Book Experiences."**

> **Live Demo:** [https://kata-teal.vercel.app/](https://kata-teal.vercel.app/)

KATA is a full-stack event discovery and ticket booking platform engineered with React, Vite, Tailwind CSS, Express.js, Prisma ORM, and PostgreSQL. It supports email/password authentication with email OTP verification, Google Identity Services OAuth 2.0, Razorpay ticket payments, ticket confirmation email, role-based access control (`USER` and `ADMIN`), advanced event search and filtering, concurrency-safe seat reservations, cancellations, and an Admin analytics dashboard.

---

## Table of Contents

1. [Features](#features)
2. [Technology Stack](#technology-stack)
3. [Architecture](#architecture)
4. [Folder Structure](#folder-structure)
5. [Database Schema](#database-schema)
6. [API Documentation](#api-documentation)
7. [Authentication & Security](#authentication--security)
8. [Google OAuth Setup](#google-oauth-setup)
9. [Gmail OTP & Razorpay Setup](#gmail-otp--razorpay-setup)
10. [PostgreSQL Setup & Local Installation](#postgresql-setup--local-installation)
11. [Environment Variables](#environment-variables)
12. [Database Migrations & Admin Seeding](#database-migrations--admin-seeding)
13. [Running & Testing Commands](#running--testing-commands)
14. [Actual Test Report](#actual-test-report)
15. [Screenshots](#screenshots)
16. [Deployment Guide (Vercel + Render + Neon)](#deployment-guide-vercel--render--neon)
17. [My AI Usage](#my-ai-usage)
18. [Future Improvements](#future-improvements)

---

## Features

### Attendee (`USER`)
- Register and log in via email and password with `bcryptjs` hashing and Gmail OTP verification.
- **Continue with Google** via official Google Identity Services (ID token verified server-side).
- Browse upcoming events, filter by category, venue, date range, and price range, sort, and paginate.
- View full event details with real-time seat counts and dynamic decimal total calculation.
- Pay for tickets through Razorpay checkout; seat reservations prevent overselling and confirmed ticket details are emailed.
- View personal booking history (`My Bookings`) and cancel eligible reservations before event start with automatic seat restoration.
- Manage profile details and sign out securely.

### Organizer (`ADMIN`)
- Protected Admin Dashboard with KPI cards (`Total Revenue`, `Tickets Sold`, `Total Bookings`, `Active Events`, `Registered Users`).
- Interactive category revenue chart powered by Recharts.
- View upcoming events, recent/all bookings, and registered user directory.
- Full Event Management (`Manage Events`): create events with unique `eventCode`, edit details, add seats (`+Seats`), and safely delete/archive events (preserving booking history whenever bookings exist).

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, JavaScript (ES6+), Tailwind CSS 3, React Router DOM 6, Axios, React Hook Form, Zod, Lucide React, Recharts, Sonner |
| **Backend** | Node.js 20 (ES Modules), Express.js, Prisma ORM 6, Zod, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, Nodemailer, Razorpay, Helmet, CORS, Cookie-Parser |
| **Database** | PostgreSQL (`DECIMAL(10, 2)` monetary fields, row-level locking, indexed queries) |
| **Testing** | Jest, Supertest, React Testing Library, `@testing-library/jest-dom`, `@testing-library/user-event` |
| **CI / Deployment** | GitHub Actions (`.github/workflows/ci.yml`), Vercel (Frontend), Render (Backend), Neon PostgreSQL (Database) |

---

## Architecture

- **Frontend SPA (`frontend/`)**: Uses `AuthContext` for session hydration (`GET /api/auth/me`) and CSRF token bootstrapping (`GET /api/auth/csrf-token`). All API requests go through a centralized Axios client (`withCredentials: true`) that automatically attaches `X-CSRF-Token` on state-changing requests.
- **REST API (`backend/`)**: Clean layered separation across `routes/` -> `controllers/` -> `services/` -> `Prisma`. Input validation is enforced via Zod schemas (`validators/`), errors are normalized in `error.middleware.js`, and business invariants run inside `prisma.$transaction`.
- **Concurrency & Monetary Integrity**:
  - Ticket booking locks the target `events` row with `SELECT ... FOR UPDATE` inside a PostgreSQL transaction and applies an atomic conditional decrement (`availableSeats >= tickets`).
  - Cancellation locks the `bookings` row, checks ownership and event start time, executes an atomic conditional update (`status = 'CONFIRMED'` -> `'CANCELLED'`), and increments `availableSeats` once.
  - All monetary math uses `Prisma.Decimal` (`DECIMAL(10, 2)`) to avoid IEEE-754 floating-point errors.

---

## Folder Structure

```text
KATA/
├── .github/workflows/ci.yml
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── migration_lock.toml
│   │   │   └── 20261211000000_init/migration.sql
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/          # env.js, prisma.js
│   │   ├── controllers/     # auth, event, booking, admin controllers
│   │   ├── middleware/      # auth/RBAC, CSRF protection, error handler
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & Prisma transactions
│   │   ├── tests/
│   │   │   ├── helpers/     # Stateful unit-test Prisma double
│   │   │   ├── integration/ # Real PostgreSQL integration tests
│   │   │   └── unit/        # TDD unit & Supertest API tests
│   │   ├── utils/           # money.js, jwt.js, googleAuth.js, errors.js
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
├── frontend/
│   ├── public/favicon.svg
│   ├── src/
│   │   ├── __tests__/       # Jest + React Testing Library tests
│   │   ├── components/
│   │   │   ├── admin/       # EventFormModal, AddSeatsModal
│   │   │   ├── bookings/    # CancelBookingModal
│   │   │   ├── common/      # KataLogo, GoogleAuthButton
│   │   │   ├── events/      # EventCard
│   │   │   └── layout/      # Navbar, Footer, Layout
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Home, ExploreEvents, EventDetails, Login, Register, MyBookings, Profile, AdminDashboard, ManageEvents, NotFound
│   │   ├── routes/          # ProtectedRoute, AdminRoute
│   │   ├── services/        # Axios instance & CSRF/error helpers
│   │   └── utils/           # env.js, formatters.js
│   ├── .env.example
│   ├── vercel.json
│   └── package.json
├── prompts/                 # Preserved AI session transcript
├── screenshots/             # Rendered UI screenshots
├── render.yaml
├── package.json
└── README.md
```

---

## Database Schema

Defined in `backend/prisma/schema.prisma`:

- **`User` (`users`)**: `id` (UUID), `name`, `email` (unique), `password` (nullable for Google-only users), `googleId` (unique, nullable), `profileImage` (nullable), `authProvider` (`LOCAL | GOOGLE | BOTH`), `role` (`USER | ADMIN`, default `USER`), `createdAt`, `updatedAt`.
- **`Event` (`events`)**: `id` (UUID), `eventCode` (unique), `name`, `description`, `venue`, `category`, `dateTime`, `ticketPrice` (`Decimal(10, 2)`), `totalSeats`, `availableSeats`, `image` (nullable), `isDeleted` (boolean soft-archive flag), `createdAt`, `updatedAt`. Indexed on `category`, `dateTime`, `(isDeleted, dateTime)`, and `ticketPrice`.
- **`Booking` (`bookings`)**: `id` (UUID), `userId` (FK -> `users.id`, `onDelete: Restrict`), `eventId` (FK -> `events.id`, `onDelete: Restrict`), `tickets`, `totalPrice` (`Decimal(10, 2)`), `status` (`CONFIRMED | CANCELLED`), `bookedAt`, `cancelledAt`, `createdAt`, `updatedAt`. Indexed on `userId`, `eventId`, `status`, and `bookedAt`.

---

## API Documentation

### Health & Security
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check (`{ status: "ok", service: "KATA API" }`) |
| `GET` | `/api/auth/csrf-token` | Public | Issues `kata_csrf` cookie and returns `{ csrfToken }` |

### Authentication
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Start local registration and send verification OTP |
| `POST` | `/api/auth/login` | Public | Validate password and send login OTP |
| `POST` | `/api/auth/resend-otp` | Public | Resend an OTP subject to cooldown and rate limits |
| `POST` | `/api/auth/verify-otp` | Public | Verify `{ email, purpose, otp }`; create session cookie |
| `POST` | `/api/auth/google` | Public | Verify Google ID token (`{ credential }`); login/register/link `USER` |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user |
| `PUT` | `/api/auth/profile` | Authenticated | Update user's own `name` and `profileImage` |
| `POST` | `/api/auth/logout` | Public/Auth | Clear auth & CSRF cookies |

### Events
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | List upcoming events (`page`, `limit`, `sortBy`, `order`, `category`) |
| `GET` | `/api/events/search` | Public | Search/filter (`q`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `sortBy`, `order`, `page`, `limit`) |
| `GET` | `/api/events/:id` | Public | Retrieve single active event |
| `POST` | `/api/events` | `ADMIN` | Create event with unique `eventCode` |
| `PUT` | `/api/events/:id` | `ADMIN` | Update event; validates unique `eventCode` and booked-seat floor |
| `DELETE` | `/api/events/:id` | `ADMIN` | Archives event (`isDeleted = true`) if bookings exist; hard-deletes if none |
| `POST` | `/api/events/:id/add-seats` | `ADMIN` | Atomically add positive integer `seats` to `totalSeats` & `availableSeats` |

### Bookings & Admin Analytics
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/events/:id/payment-order` | Authenticated | Create Razorpay INR order and reserve `{ tickets }` for 15 minutes |
| `POST` | `/api/bookings/verify-payment` | Authenticated | Verify Razorpay checkout signature and confirm booking |
| `POST` | `/api/payments/razorpay/webhook` | Razorpay | Verify `payment.captured` webhook and confirm/email ticket |
| `GET` | `/api/bookings/me` | Authenticated | List current user's bookings with event details |
| `POST` | `/api/bookings/:id/cancel-pending-payment` | Booking Owner | Release seats for an abandoned/failed checkout |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Transactionally cancel `CONFIRMED` booking before event start & restore seats |
| `POST` | `/api/bookings/:id/resend-ticket` | Booking Owner | Resend confirmed ticket details by email |
| `GET` | `/api/admin/dashboard` | `ADMIN` | Stats, revenue, upcoming events, recent bookings, category revenue |
| `GET` | `/api/admin/events` | `ADMIN` | List all active events for management |
| `GET` | `/api/admin/bookings` | `ADMIN` | List all platform bookings |
| `GET` | `/api/admin/users` | `ADMIN` | List registered users (without password hashes) |

---

## Authentication & Security

1. **HttpOnly Cookie JWT**: Upon login, registration, or Google authentication, the server signs a JWT (`JWT_SECRET`, `JWT_EXPIRES_IN`) and stores it in an `HttpOnly` cookie (`kata_token`), preventing client-side JavaScript XSS exfiltration.
2. **SameSite & Secure**: Cookies use `SameSite=Lax` in development and `SameSite=None; Secure=true` in production (`NODE_ENV=production`) for cross-origin Vercel + Render compatibility.
3. **CSRF Protection**: Authenticated cookie-bearing mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) require an `X-CSRF-Token` header matching the `kata_csrf` cookie via constant-time `crypto.timingSafeEqual`.
4. **Google OAuth Integrity**: `POST /api/auth/google` verifies tokens via `google-auth-library` (`verifyIdToken`) checking `GOOGLE_CLIENT_ID` audience, Google issuer, and `email_verified === true`. Existing `LOCAL` accounts matched by verified email link cleanly to `BOTH` without altering `role`, and Google sign-in can never create an `ADMIN` user.

---

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create/select a project (`KATA`).
2. Configure the **OAuth consent screen** (External, app name `KATA`, add scopes `email`, `profile`, `openid`).
3. Create **Credentials -> OAuth Client ID -> Web application**.
4. Add **Authorized JavaScript origins**:
   - Local: `http://localhost:5173`
   - Production: `https://your-kata-frontend.vercel.app`
5. Copy the **Client ID** into:
   - `backend/.env` as `GOOGLE_CLIENT_ID=...`
   - `frontend/.env` as `VITE_GOOGLE_CLIENT_ID=...`
   *(Never expose any Client Secret in `frontend/`.)*

Email/password registration and login require an email OTP. Google Sign-In uses Google's verified email and does not send an additional OTP.

---

## Gmail OTP & Razorpay Setup

1. Enable 2-Step Verification for the Gmail account used to send email, then create a Google **App Password**. Use that app password, not the normal Gmail password.
2. Set backend environment variables `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and optionally `EMAIL_FROM`.
3. Get Razorpay API keys from the Razorpay dashboard and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on the backend. Set `VITE_RAZORPAY_KEY_ID` in the frontend to the same Key ID. Keep the Key Secret backend-only.
4. Configure a Razorpay webhook at `https://your-api-domain/api/payments/razorpay/webhook` for the `payment.captured` event. Set its generated secret as backend `RAZORPAY_WEBHOOK_SECRET`.
5. Start with Razorpay **Test Mode** keys. Checkout and displayed prices use INR. Seats are held for 15 minutes while payment is pending. The server verifies checkout signatures and webhook signatures before confirming the booking and emailing ticket details.
6. Apply migrations with `npx prisma migrate deploy` before using the updated app. Ticket details can be emailed again from My Bookings.

Never commit `.env` files or share Gmail App Passwords, Razorpay secrets, or database URLs.

---

## PostgreSQL Setup & Local Installation

### Prerequisites
- Node.js `v20+` and `npm`
- A running PostgreSQL 15+ instance (local PostgreSQL or cloud Neon PostgreSQL)

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment Files
Copy `.env.example` to `.env` in both `backend/` and `frontend/` and fill in your values.

---

## Environment Variables

### `backend/.env.example`
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/kata_db?sslmode=require
TEST_DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/kata_test_db?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret_at_least_32_chars
JWT_EXPIRES_IN=1d
BCRYPT_SALT_ROUNDS=12
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
GMAIL_USER=your_gmail_address@gmail.com
GMAIL_APP_PASSWORD=your_16_character_google_app_password
EMAIL_FROM=KATA Tickets <your_gmail_address@gmail.com>
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
ADMIN_NAME=KATA Admin
ADMIN_EMAIL=admin@kataevents.com
ADMIN_PASSWORD=ReplaceWithStrongAdminPassword123!
```

### `frontend/.env.example`
```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
VITE_RAZORPAY_KEY_ID=rzp_test_your_key_id
```

---

## Database Migrations & Admin Seeding

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```
To also seed 6 sample upcoming events alongside the admin account:
```bash
SEED_SAMPLE_EVENTS=true npm run prisma:seed
```

---

## Running & Testing Commands

### Run Locally (two terminals)
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Frontend SPA (http://localhost:5173)
npm run dev:frontend
```

### Run Automated Tests
```bash
# Backend unit & Supertest API tests
npm --prefix backend run test:unit

# Backend real PostgreSQL integration tests (requires TEST_DATABASE_URL pointing to a migrated test DB)
npm --prefix backend run test:integration

# Frontend Jest + React Testing Library tests
npm --prefix frontend test

# Frontend production build check
npm --prefix frontend run build
```

---

## Actual Test Report

Below are the **exact** verification runs executed in this workspace:

### 1. Backend Unit & Supertest API Suite (`npm --prefix backend run test:unit`)
- **Result**: **5 test suites passed, 5 total — 33 tests passed, 33 total** (exit code `0`)
  - `src/tests/unit/auth.test.js`: 13 passed (registration, duplicate email 409, login, invalid password, missing/invalid JWT, Google registration/login/existing user, invalid Google token, unverified Google email, `LOCAL` -> `BOTH` linking preserving `ADMIN` role & local login, Google cannot create `ADMIN`, logout + cookie clearing)
  - `src/tests/unit/events.test.js`: 7 passed (Admin create event, User 403 forbidden, duplicate `eventCode` 409, update & `eventCode` conflict, positive integer `add-seats`, safe archive on delete when bookings exist vs hard delete when empty, search & combined filters)
  - `src/tests/unit/bookings.test.js`: 9 passed (booking + exact decimal price + seat decrement, zero/negative/decimal ticket rejection, insufficient seats rejection without seat mutation, past event rejection, own bookings + 401 unauthenticated check, owner cancellation + single seat restoration + double-cancel rejection, unauthorized 403 cancel, cancel after event start rejection, concurrent booking protection)
  - `src/tests/unit/money.test.js`: 2 passed (`19.99 * 7 = 139.93`, `64.99 * 3 = 194.97`)
  - `src/tests/unit/admin.test.js`: 2 passed (User 403 on admin routes, accurate stats/revenue/upcomingEvents/recentBookings/users)
- *Scope note*: `test:unit` exercises the real Express app, Zod validators, JWT/CSRF/RBAC middleware, `bcryptjs`, and services against a dependency-injected stateful repository test double (`fakePrisma.js`).

### 2. Backend PostgreSQL Integration Suite (`npm --prefix backend run test:integration`)
- **Result**: **1 test suite passed, 1 total — 3 tests passed, 3 total** (exit code `0`, executed against a live Neon PostgreSQL database after `npx prisma migrate deploy`)
  - `src/tests/integration/postgres.integration.test.js`:
    - User persistence, unique email enforcement (`409`), bcrypt password hashing, and JWT cookie authentication (`5268 ms`)
    - Exact `Decimal(10,2)` monetary total storage (`19.99 * 7 = 139.93`), single seat restoration on cancellation, double-cancel rejection (`400`), and safe event archival (`isDeleted = true`) preserving booking history (`21832 ms`)
    - Concurrent booking overselling protection via PostgreSQL `SELECT ... FOR UPDATE` row locking under parallel requests (`9994 ms`)

### 3. Frontend Jest + React Testing Library (`npm --prefix frontend test`)
- **Result**: **3 test suites passed, 3 total — 5 tests passed, 5 total** (exit code `0`)
  - `src/__tests__/AuthPages.test.jsx`: 2 passed (KATA branding, Login show/hide password toggle, Continue with Google button, Register confirm-password mismatch validation)
  - `src/__tests__/EventBooking.test.jsx`: 2 passed (Dynamic total price update on ticket increment, disabled button on sold-out event)
  - `src/__tests__/AdminDashboard.test.jsx`: 1 passed (KPI revenue formatting, upcoming event & recent booking rendering)

### 4. Frontend Production Build (`npm --prefix frontend run build`)
- **Result**: **Passed** (`vite build` exit code `0`, `2093 modules transformed`, output written to `frontend/dist/`).

---

## Screenshots

Rendered screenshots captured from the production Vite build (`screenshots/`):

- **Home (Desktop)**: [screenshots/home-desktop.png](screenshots/home-desktop.png)
- **Home (Mobile 390px)**: [screenshots/home-mobile.png](screenshots/home-mobile.png)
- **Explore Events & Filters**: [screenshots/explore-events.png](screenshots/explore-events.png)
- **Event Details & Booking**: [screenshots/event-details.png](screenshots/event-details.png)
- **Login (with Continue with Google)**: [screenshots/login.png](screenshots/login.png)
- **Register**: [screenshots/register.png](screenshots/register.png)
- **My Bookings**: [screenshots/my-bookings.png](screenshots/my-bookings.png)
- **User Profile**: [screenshots/profile.png](screenshots/profile.png)
- **Admin Dashboard**: [screenshots/admin-dashboard.png](screenshots/admin-dashboard.png)
- **Manage Events**: [screenshots/manage-events.png](screenshots/manage-events.png)

---

## Deployment Guide (Vercel + Render + Neon)

1. **Neon PostgreSQL**:
   - Create a Neon project and copy the pooled/direct PostgreSQL connection string (`?sslmode=require`).
   - Run `npx prisma migrate deploy` and `npm run prisma:seed` against that `DATABASE_URL`.
2. **Render (Backend API)**:
   - Connect the repository using `render.yaml` (`rootDir: backend`, `buildCommand: npm ci && npx prisma generate && npx prisma migrate deploy`, `startCommand: npm start`, `healthCheckPath: /api/health`).
   - Set environment variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL=https://your-app.vercel.app`, `GOOGLE_CLIENT_ID`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `EMAIL_FROM`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. **Vercel (Frontend SPA)**:
   - Import the repository with Root Directory set to `frontend/` (`frontend/vercel.json` handles SPA client-side route rewrites).
   - Set `VITE_API_URL=https://your-kata-api.onrender.com/api`, `VITE_GOOGLE_CLIENT_ID`, and `VITE_RAZORPAY_KEY_ID`.
4. **Google Cloud Console**:
   - Add your `https://your-app.vercel.app` domain to Authorized JavaScript Origins.

---

## My AI Usage

This project was developed with assistance from **Google Antigravity** (powered by Gemini) and **OpenAI ChatGPT** workflows:

- **Architecture Brainstorming**: Designed the monorepo separation (`frontend/` + `backend/`), cross-origin `HttpOnly` cookie + double-submit `X-CSRF-Token` strategy, and row-locking (`SELECT ... FOR UPDATE`) concurrency pattern.
- **Code & Boilerplate Generation**: Generated initial Prisma schema/migration, Express controller/service scaffolding, Zod schemas, React pages, and Tailwind CSS layout components.
- **Test Case Generation (TDD)**: Authored backend Jest + Supertest suites and frontend React Testing Library tests ahead of implementation.
- **Debugging & Corrections**:
  - Identified and fixed an ESM/CommonJS module conflict in frontend Jest where `import.meta.env` and `babel-jest` clashed under `"type": "module"` (resolved via Vite `define` + `src/utils/env.js` and `babel.config.cjs` CommonJS module target).
  - Fixed a jsdom `ResizeObserver is not defined` crash triggered by Recharts `ResponsiveContainer` in `AdminDashboard.test.jsx`.
  - Tightened `EventBooking.test.jsx` assertions with an explicit `data-testid="booking-total"` so ticket price and computed total wouldn't collide in DOM queries.
- **Manual Verification & Limitations**: Verified backend unit/API tests (`33/33`), live Neon PostgreSQL integration tests (`3/3` including `SELECT ... FOR UPDATE` row locking and Prisma migrations), frontend RTL tests (`5/5`), Vite production build, and prohibited-branding checks directly. Live browser Google OAuth sign-in requires configuring `GOOGLE_CLIENT_ID` / `VITE_GOOGLE_CLIENT_ID` in `.env` (backend Google verification flow is covered via mocked ID token tests).

---

## Future Improvements

- QR-code e-ticket PDF generation and email confirmation receipts.
- Waitlist notifications when cancelled tickets return to `availableSeats`.
- Webhook-driven payment gateway integration (e.g., Stripe Checkout).
- Playwright end-to-end suite running against a live ephemeral PostgreSQL container in CI.

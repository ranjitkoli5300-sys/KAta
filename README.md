# KATA – Event Ticket Booking System

> **"Discover Events. Book Experiences."**

> **Live Demo:** [https://kata-teal.vercel.app/](https://kata-teal.vercel.app/)

ADMIN_EMAIL=admin@kataevents.com

ADMIN_PASSWORD=KataAdminStrongPassword123!

KATA is a full-stack event discovery and ticket booking platform engineered with React, Vite, Tailwind CSS, Express.js, Prisma ORM, and PostgreSQL. It supports direct email/password authentication, Google Identity Services OAuth 2.0, instant ticket bookings with price snapshots, role-based access control (`USER` and `ADMIN`), event search and filtering, concurrency-safe seat reservations, cancellations, and an Admin analytics dashboard. Bookings are confirmed immediately; no payment is collected.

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
9. [Ticket Pricing and Bookings](#ticket-pricing-and-bookings)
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
- Register and log in directly via email and password with `bcryptjs` hashing.
- **Continue with Google** via official Google Identity Services (ID token verified server-side).
- Browse upcoming events, filter by category, venue, date range, and ticket price, sort, and paginate.
- View full event details with real-time seat counts.
- Book tickets with immediate confirmation; the event price is snapshotted for the selected quantity, but no payment is collected. Transactional seat reservations prevent overselling.
- View personal booking history (`My Bookings`) and cancel eligible reservations before event start with automatic seat restoration.
- Manage profile details and sign out securely.

### Organizer (`ADMIN`)
- Protected Admin Dashboard with KPI cards (`Booked Value (not collected)`, `Tickets Sold`, `Total Bookings`, `Active Events`, `Registered Users`).
- Interactive category booked-value chart powered by Recharts (amounts are not collected).
- View upcoming events, recent/all bookings, and registered user directory.
- Full Event Management (`Manage Events`): create events with unique `eventCode`, edit details, add seats (`+Seats`), and safely delete/archive events (preserving booking history whenever bookings exist).

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router DOM 6, Axios, React Hook Form, Zod, Lucide React, Recharts, Sonner |
| **Backend** | Node.js 20 (ES Modules), TypeScript, Express.js, Prisma ORM 6, Zod, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, Helmet, CORS, Cookie-Parser |
| **Database** | PostgreSQL (`DECIMAL(10, 2)` monetary fields, row-level locking, indexed queries) |
| **Testing** | Jest, Supertest, React Testing Library, `@testing-library/jest-dom`, `@testing-library/user-event` |
| **CI / Deployment** | GitHub Actions (`.github/workflows/ci.yml`), Vercel (Frontend), Render (Backend), Neon PostgreSQL (Database) |

---

## Architecture

- **Frontend SPA (`frontend/`)**: Uses `AuthContext` for session hydration (`GET /api/auth/me`) and CSRF token bootstrapping (`GET /api/auth/csrf-token`). All API requests go through a centralized Axios client (`withCredentials: true`) that automatically attaches `X-CSRF-Token` on state-changing requests.
- **REST API (`backend/`)**: Clean layered separation across `routes/` -> `controllers/` -> `services/` -> `Prisma`. Input validation is enforced via Zod schemas (`validators/`), errors are normalized in `error.middleware.ts`, and business invariants run inside `prisma.$transaction`.
- **Concurrency & Monetary Integrity**:
  - Ticket booking locks the target `events` row with `SELECT ... FOR UPDATE` inside a PostgreSQL transaction and applies an atomic conditional decrement (`availableSeats >= tickets`).
  - Cancellation locks the `bookings` row, checks ownership and event start time, executes an atomic conditional update (`status = 'CONFIRMED'` -> `'CANCELLED'`), and increments `availableSeats` once.
  - Booking totals are calculated from the event's ticket price while the event row is locked; the resulting amount is stored on the booking and remains unchanged if the event price later changes.
  - Bookings are confirmed immediately without a payment gateway. Dashboard booked value is not money collected.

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
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/          # env.ts, prisma.ts
│   │   ├── controllers/     # auth, event, booking, admin controllers
│   │   ├── middleware/      # auth/RBAC, CSRF protection, error handler
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Business logic & Prisma transactions
│   │   ├── tests/
│   │   │   ├── helpers/     # Stateful unit-test Prisma double
│   │   │   ├── integration/ # Real PostgreSQL integration tests
│   │   │   └── unit/        # TDD unit & Supertest API tests
│   │   ├── utils/           # jwt.ts, googleAuth.ts, errors.ts
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.ts
│   │   └── server.ts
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
│   │   └── utils/           # env.ts, formatters.ts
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
- **`Booking` (`bookings`)**: `id` (UUID), `userId` (FK -> `users.id`, `onDelete: Restrict`), `eventId` (FK -> `events.id`, `onDelete: Restrict`), `tickets`, `totalPrice` (`Decimal(10, 2)` price snapshot), `status` (`CONFIRMED | CANCELLED`), `bookedAt`, `cancelledAt`, `createdAt`, `updatedAt`. Indexed on `userId`, `eventId`, `status`, and `bookedAt`.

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
| `POST` | `/api/auth/register` | Public | Register and create session cookie |
| `POST` | `/api/auth/login` | Public | Authenticate with email/password and create session cookie |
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
| `POST` | `/api/events/:id/book` | Authenticated | Confirm `{ tickets }` immediately; store ticket-price snapshot without collecting payment |
| `GET` | `/api/bookings/me` | Authenticated | List current user's bookings with event details |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Transactionally cancel `CONFIRMED` booking before event start & restore seats |
| `GET` | `/api/admin/dashboard` | `ADMIN` | Stats, confirmed booking value, upcoming events, recent bookings, category booking value |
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

## Ticket Pricing and Bookings

Email/password registration and login create a session immediately after successful authentication. Google Sign-In remains available and uses Google's verified email. Admins set the ticket price in INR when creating or editing an event. A booking stores the event's ticket price multiplied by the number of tickets at booking time, then confirms immediately. No payment is collected and no payment provider or ticket email configuration is required. Event search accepts inclusive `minPrice` and `maxPrice` filters.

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
ADMIN_NAME=KATA Admin
ADMIN_EMAIL=admin@kataevents.com
ADMIN_PASSWORD=ReplaceWithStrongAdminPassword123!
```

### `frontend/.env.example`
```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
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

# Backend typecheck and production compilation
npm --prefix backend run typecheck
npm --prefix backend run build
```

---

## Actual Test Report

Latest verification for this workspace; see [PROJECT_FINAL_REPORT.md](./PROJECT_FINAL_REPORT.md) for audit scope and limitations.

- Backend typecheck and production compilation: **passed**.
- Backend unit/API tests: **5 suites, 38 tests passed**.
- Frontend typecheck and production build: **passed**; Vite reports a large JavaScript chunk (860.85 kB minified).
- Frontend Jest tests: **3 suites, 7 tests passed**.
- PostgreSQL migration status: **up to date (2 migrations)**. Destructive integration tests were not run; they clear tables in the configured test database.
- Live demo homepage: HTTP **200**. No live sign-in or booking was attempted.

---

## Screenshots

Existing screenshots are retained in `screenshots/`; they were not recaptured during this audit:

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
   - Connect the repository using `render.yaml` (`rootDir: backend`, `buildCommand: npm ci && npx prisma generate && npm run build && npx prisma migrate deploy`, `startCommand: npm start`, `healthCheckPath: /api/health`).
   - Set environment variables: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL=https://your-app.vercel.app`, `GOOGLE_CLIENT_ID`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
3. **Vercel (Frontend SPA)**:
   - Import the repository with Root Directory set to `frontend/` (`frontend/vercel.json` handles SPA client-side route rewrites).
   - Set `VITE_API_URL=https://your-kata-api.onrender.com/api` and `VITE_GOOGLE_CLIENT_ID`.
4. **Google Cloud Console**:
   - Add your `https://your-app.vercel.app` domain to Authorized JavaScript Origins.

---

## My AI Usage

Repository artifacts record assistance from **Google Antigravity** (powered by Gemini), **OpenAI ChatGPT**, and **Copilot**. The TypeScript migration and this audit were completed using Copilot SDK in VS Code:

- **Architecture Brainstorming**: Designed the monorepo separation (`frontend/` + `backend/`), cross-origin `HttpOnly` cookie + double-submit `X-CSRF-Token` strategy, and row-locking (`SELECT ... FOR UPDATE`) concurrency pattern.
- **Code & Boilerplate Generation**: Generated initial Prisma schema/migration, Express controller/service scaffolding, Zod schemas, React pages, and Tailwind CSS layout components.
- **Test Case Generation (TDD)**: Authored backend Jest + Supertest suites and frontend React Testing Library tests ahead of implementation.
- **Debugging & Corrections**:
  - Identified and fixed the frontend Jest ESM/CommonJS conflict using the Vite environment helper and CommonJS Babel test configuration.
  - Fixed the jsdom `ResizeObserver` issue in the Recharts dashboard test.
  - Added explicit booking-total assertions and tests for price snapshots and price-range filters.
- **Limitations**: Live Google OAuth was not exercised; its backend verifier is covered by mocked ID-token tests. The preserved transcript may contain sensitive credentials; see [prompts/README.md](./prompts/README.md) and do not publish or share that transcript.

---

## Future Improvements

- QR-code e-ticket PDF generation and email confirmation receipts.
- Waitlist notifications when cancelled tickets return to `availableSeats`.
- Webhook-driven payment gateway integration (e.g., Stripe Checkout).
- Playwright end-to-end suite running against a live ephemeral PostgreSQL container in CI.

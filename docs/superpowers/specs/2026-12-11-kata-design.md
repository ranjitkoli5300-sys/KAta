# KATA – Full-Stack Event Ticket Booking System Design Specification

**Project Name:** KATA  
**Tagline:** "Discover Events. Book Experiences."  
**Date:** 2026-12-11

## 1. Architecture Overview
KATA is a monorepo full-stack web application with a React + Vite + Tailwind CSS SPA frontend (`frontend/`) and an Express.js + Prisma + PostgreSQL REST API backend (`backend/`).

- **Frontend (`frontend/`)**: React 18 (ES6+), Vite, Tailwind CSS, React Router DOM, Axios (with `withCredentials: true` and automatic CSRF header injection), React Hook Form + Zod, Recharts, Sonner toasts, Lucide React icons, and Google Identity Services.
- **Backend (`backend/`)**: Node.js (ES Modules), Express.js, Prisma ORM on PostgreSQL, Zod validation, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, Helmet, CORS, and cookie-parser.
- **Database (`backend/prisma/schema.prisma`)**: PostgreSQL with `User`, `Event`, and `Booking` models, `Decimal(10, 2)` monetary fields, unique constraints (`email`, `googleId`, `eventCode`), foreign keys (`onDelete: Restrict`), and performance indexes.

## 2. Authentication, Security & RBAC
- **Session Strategy**: HttpOnly JWT cookie (`kata_token`) with `SameSite=Lax` in development and `SameSite=None; Secure` in production (`NODE_ENV=production`).
- **CSRF Protection**: Double-submit cookie (`kata_csrf`) paired with `X-CSRF-Token` header validation via `crypto.timingSafeEqual` on all authenticated cookie-bearing mutating routes (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Local Auth**: `POST /api/auth/register` (always assigns `USER`), `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, `GET /api/auth/csrf-token`.
- **Google Auth**: `POST /api/auth/google` verifies Google ID token via `OAuth2Client.verifyIdToken` (`audience: GOOGLE_CLIENT_ID`, valid issuer, `email_verified === true`). Links safely to existing local accounts (`LOCAL` -> `BOTH`) without modifying existing `role`, and never creates `ADMIN` accounts.
- **RBAC**: `authenticate` middleware validates JWT from HttpOnly cookie; `authorizeRoles('ADMIN')` restricts admin endpoints (`POST/PUT/DELETE /api/events`, `POST /api/events/:id/add-seats`, `/api/admin/*`).

## 3. Transactional Booking & Cancellation
- **Monetary Precision**: Uses `Prisma.Decimal` for `ticketPrice * tickets` to eliminate floating-point arithmetic drift.
- **Concurrency-Safe Booking (`POST /api/events/:id/book`)**: Executes inside `prisma.$transaction`, acquires a PostgreSQL row lock (`SELECT ... FOR UPDATE`), validates event exists, is not archived (`isDeleted = false`), has not started (`dateTime > NOW()`), integer `tickets >= 1`, and `availableSeats >= tickets`, then atomically decrements seats and creates a `CONFIRMED` booking.
- **Idempotent Cancellation (`POST /api/bookings/:id/cancel`)**: Executes inside `prisma.$transaction`, verifies ownership (`booking.userId === req.user.id`), checks `event.dateTime > NOW()`, performs an atomic conditional update (`WHERE id = bookingId AND status = 'CONFIRMED'`), and increments `event.availableSeats` exactly once.
- **Event Deletion (`DELETE /api/events/:id`)**: Soft-archives (`isDeleted = true`) when bookings exist so booking history is never lost, and hard-deletes when zero bookings exist.

## 4. Visual Design Direction
- **Palette**: Deep dark navy (`#080D1A`, `#0F172A`), crisp white card/form surfaces where appropriate or cohesive dark-navy architectural surfaces with white typography, electric blue (`#3B82F6`) and royal purple (`#7C3AED`) accents, subtle gradients, clean 12px–16px radius scale, and fluid typography (`Plus Jakarta Sans` / `Space Grotesk` / `JetBrains Mono` via self-hosted/local fallback font stack).
- **Pages**: `Home`, `ExploreEvents`, `EventDetails`, `Login`, `Register`, `MyBookings`, `Profile`, `AdminDashboard`, `ManageEvents`, `NotFound`.

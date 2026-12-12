# KATA – Full-Stack Event Ticket Booking System Design Specification

**Project Name:** KATA  
**Tagline:** "Discover Events. Book Experiences."  
**Date:** 2026-12-11

## 1. Architecture Overview
KATA is a monorepo full-stack web application with a React + Vite + Tailwind CSS SPA frontend (`frontend/`) and an Express.js + Prisma + PostgreSQL REST API backend (`backend/`).

- **Frontend (`frontend/`)**: React 18 (ES6+), Vite, Tailwind CSS, React Router DOM, Axios (with `withCredentials: true` and automatic CSRF header injection), React Hook Form + Zod, Recharts, Sonner toasts, Lucide React icons, and Google Identity Services.
- **Backend (`backend/`)**: Node.js (ES Modules), Express.js, Prisma ORM on PostgreSQL, Zod validation, `bcryptjs`, `jsonwebtoken`, `google-auth-library`, Nodemailer, Razorpay, Helmet, CORS, and cookie-parser.
- **Database (`backend/prisma/schema.prisma`)**: PostgreSQL with `User`, `Event`, `Booking`, and `EmailOtpChallenge` models, `Decimal(10, 2)` monetary fields, unique constraints (`email`, `googleId`, `eventCode`, Razorpay payment IDs), foreign keys (`onDelete: Restrict`), and performance indexes.

## 2. Authentication, Security & RBAC
- **Session Strategy**: HttpOnly JWT cookie (`kata_token`) with `SameSite=Lax` in development and `SameSite=None; Secure` in production (`NODE_ENV=production`).
- **CSRF Protection**: Double-submit cookie (`kata_csrf`) paired with `X-CSRF-Token` header validation via `crypto.timingSafeEqual` on all authenticated cookie-bearing mutating routes (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Local Auth**: `POST /api/auth/register` and `POST /api/auth/login` send a 6-digit Gmail OTP. `POST /api/auth/verify-otp` issues the session only after successful verification; codes expire in 10 minutes and have request/attempt limits. `POST /api/auth/resend-otp` enforces a cooldown. Public registration always assigns `USER`.
- **Google Auth**: `POST /api/auth/google` verifies Google ID token via `OAuth2Client.verifyIdToken` (`audience: GOOGLE_CLIENT_ID`, valid issuer, `email_verified === true`). Links safely to existing local accounts (`LOCAL` -> `BOTH`) without modifying existing `role`, and never creates `ADMIN` accounts.
- **Email delivery**: OTPs use Gmail SMTP via a Google App Password. Google Sign-In relies on Google's verified email and skips the extra OTP.
- **RBAC**: `authenticate` middleware validates JWT from HttpOnly cookie; `authorizeRoles('ADMIN')` restricts admin endpoints (`POST/PUT/DELETE /api/events`, `POST /api/events/:id/add-seats`, `/api/admin/*`).

## 3. Transactional Booking & Cancellation
- **Monetary Precision**: Uses `Prisma.Decimal` for `ticketPrice * tickets` to eliminate floating-point arithmetic drift.
- **Razorpay Booking (`POST /api/events/:id/payment-order`)**: Creates an INR order and a 15-minute pending seat reservation inside a row-locked PostgreSQL transaction. `POST /api/bookings/verify-payment` and the signed `payment.captured` webhook at `/api/payments/razorpay/webhook` verify payment before changing the booking to `CONFIRMED`. Expired reservations release their seats.
- **Ticket email**: A confirmed payment sends event, venue, date, ticket quantity, amount, and booking ID through Gmail. Owners can resend ticket details from My Bookings.
- **Idempotent Cancellation (`POST /api/bookings/:id/cancel`)**: Executes inside `prisma.$transaction`, verifies ownership (`booking.userId === req.user.id`), checks `event.dateTime > NOW()`, performs an atomic conditional update (`WHERE id = bookingId AND status = 'CONFIRMED'`), and increments `event.availableSeats` exactly once.
- **Event Deletion (`DELETE /api/events/:id`)**: Soft-archives (`isDeleted = true`) when bookings exist so booking history is never lost, and hard-deletes when zero bookings exist.

## 4. Visual Design Direction
- **Palette**: Deep dark navy (`#080D1A`, `#0F172A`), crisp white card/form surfaces where appropriate or cohesive dark-navy architectural surfaces with white typography, electric blue (`#3B82F6`) and royal purple (`#7C3AED`) accents, subtle gradients, clean 12px–16px radius scale, and fluid typography (`Plus Jakarta Sans` / `Space Grotesk` / `JetBrains Mono` via self-hosted/local fallback font stack).
- **Pages**: `Home`, `ExploreEvents`, `EventDetails`, `Login`, `Register`, `MyBookings`, `Profile`, `AdminDashboard`, `ManageEvents`, `NotFound`.

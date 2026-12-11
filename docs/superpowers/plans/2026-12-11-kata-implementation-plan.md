# KATA Implementation Plan

> **For agentic workers:** Implementing systematically via TDD (Red-Green-Refactor) across Backend APIs, PostgreSQL/Prisma, React Frontend, Tests, Documentation, and Git commits.

**Goal:** Deliver KATA ("Discover Events. Book Experiences."), a production-ready full-stack event ticket booking system with email/password + Google OAuth authentication, RBAC, event discovery, concurrency-safe bookings, cancellations, and admin analytics.

**Architecture:** Express ES-module REST API backed by PostgreSQL + Prisma ORM with Decimal monetary types and row-level locking inside transactions; React 18 + Vite + Tailwind CSS SPA communicating via Axios with HttpOnly JWT cookies and double-submit CSRF headers.

**Tech Stack:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, React Hook Form, Zod, Lucide React, Recharts, Sonner, Node.js, Express, Prisma ORM, PostgreSQL, bcryptjs, jsonwebtoken, google-auth-library, Jest, Supertest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-11-kata-design.md`

## Global Constraints
- Official name everywhere: `KATA`; tagline: `Discover Events. Book Experiences.` (zero alternative names).
- Monetary math uses `Prisma.Decimal` (PostgreSQL `DECIMAL(10, 2)`), never JS floating point.
- HttpOnly JWT cookies (`SameSite=Lax` dev, `SameSite=None; Secure` prod) + CSRF protection on authenticated mutating endpoints.
- Public registration and Google OAuth always assign `USER` role; never trust client-supplied roles or overwrite existing roles.
- TDD Red-Green-Refactor: write failing tests before implementing each module.
- Every AI-assisted commit includes an honest description and two blank lines before `Co-authored-by: OpenAI ChatGPT <AI@users.noreply.github.com>`.

## Review Focus
- Concurrent booking requests racing on the last available seats must never oversell (`SELECT ... FOR UPDATE` + atomic conditional check).
- Double cancellation or concurrent cancellation requests must restore `availableSeats` exactly once.
- Decimal multiplication (`19.99 * 7`, `64.99 * 3`) must yield exact two-decimal totals without binary float rounding errors.
- Google OAuth linking must reject unverified email tokens, invalid audience/issuer, and must preserve existing `ADMIN` role on `LOCAL` -> `BOTH` link.
- Deleting an event with existing bookings must archive (`isDeleted = true`) rather than deleting or corrupting booking history.

---

### Tasks Overview
1. Initialize KATA monorepo, Prisma schema, initial SQL migration, and seed script.
2. TDD: Backend unit tests & integration test harness (Auth, Google OAuth, RBAC, Events, Bookings, Concurrency, Cancellation).
3. Implement backend utilities (`money`, `jwt`, `csrf`), validators, middleware, controllers, services, routes, and `app.js`.
4. Run backend tests (unit tests directly + PostgreSQL integration tests if DB URL available).
5. Build React frontend design system, AuthContext, Axios client, protected/admin routes, and all 10 pages.
6. Write and run frontend Jest + React Testing Library tests, plus Vite production build check.
7. Add GitHub CI workflow, deployment configs (`render.yaml`, `vercel.json`), screenshots, `prompts/` chat export, and comprehensive `README.md`.

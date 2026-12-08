# VENORA — Flexible Commercial Space Marketplace

> **Tagline:** *"Flexible commercial space, made simpler."*  
> **Motto:** `Find · Book · Grow`  
> **Pilot Market:** Delhi NCR (Delhi, Gurugram, Noida, Faridabad, Ghaziabad, Sonipat)

VENORA is a full-stack marketplace connecting businesses (startups, SMEs, D2C brands, creators, logistics teams) with verified commercial property owners for flexible hourly, daily, weekly, and monthly bookings.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Database:** Prisma ORM + SQLite out-of-the-box (`file:./dev.db`) + full Supabase Postgres/RLS migration (`supabase/migrations/001_initial_schema.sql`)
- **Maps & Geo:** Leaflet + OpenStreetMap (no API key needed) + Haversine geo-distance
- **Validation & Data:** Zod, React Hook Form, TanStack Query
- **Payments & Invoices:** Razorpay TEST mode + built-in Mock Payment Gateway fallback + `jspdf` GST Invoice PDF generator
- **Email & Realtime:** Resend / Nodemailer with dev console fallback; SSE real-time stream + Supabase Realtime schema
- **AI Concierge:** Gemini API (`GEMINI_API_KEY`) with deterministic NLP filter-parser fallback
- **Testing:** Vitest (unit tests) + Playwright (end-to-end tests)

---

## Quick Start (Local Zero-Key Setup)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Environment variables:**
   Copy `.env.example` to `.env` (already pre-configured for local SQLite mode):
   ```bash
   cp .env.example .env
   ```
3. **Initialize database & seed demo data:**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Demo Login Accounts

All demo credentials are also displayed inside the **"Demo Login"** card on `/login`:

| Role | Email | Password |
| :--- | :--- | :--- |
| Business User (Seeker) | `business@venora.demo` | `VenoraDemo@123` |
| Property Owner (Host) | `owner@venora.demo` | `VenoraDemo@123` |
| Admin (Venora Ops) | `admin@venora.demo` | `VenoraDemo@123` |

*Note: All 40 seeded listings, 10 sample bookings, and reviews are clearly marked as **Demo Sample Data**.*

---

## Running Tests

- **Unit Tests (Pricing & Availability Engines):**
  ```bash
  npm test
  ```
- **Production Build Check:**
  ```bash
  npm run build
  ```
- **End-to-End Playwright Suite:**
  ```bash
  npm run test:e2e
  ```

---

## Environment Variables (`.env.example`)

| Variable | Purpose | Fallback when omitted |
| :--- | :--- | :--- |
| `DATABASE_URL` | Database connection string | Local SQLite `./dev.db` |
| `AUTH_SECRET` | JWT session signing key | Local dev secret |
| `NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` | Optional Supabase Postgres & Realtime | Uses Prisma + SSE stream |
| `GOOGLE_CLIENT_ID` / `SECRET` | Optional Google OAuth | Displays config notice; email login works |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` / `SECRET` | Optional Razorpay TEST checkout | Built-in Mock Payment Fallback Toggle |
| `RESEND_API_KEY` or `SMTP_*` | Transactional emails | Logs email content to server console |
| `GEMINI_API_KEY` | AI Space Concierge NLP | Deterministic NCR NLP filter parser |

---

## Deployment Guide (Vercel + Supabase)

1. Create a Supabase project and run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the Supabase SQL Editor.
2. Push this repository to GitHub and import into **Vercel**.
3. Configure `DATABASE_URL` (Supabase Postgres pooling URL), `AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, plus optional Razorpay, Resend, Google OAuth, and Gemini keys in Vercel Project Settings.
4. Update `datasource db { provider = "postgresql" }` in `prisma/schema.prisma` when targeting Supabase Postgres directly, run `npx prisma db push && npm run db:seed`, and deploy.

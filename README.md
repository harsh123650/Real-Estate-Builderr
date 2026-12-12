# PropStack Inventory — Real Estate Builder Project & Unit Inventory System

A full-stack, role-based Real Estate Project Management and Unit Inventory Management System built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma ORM, and PostgreSQL.

Live URL: https://real-estate-builderr.onrender.com

The app is on Render's free plan, so it sleeps after ~15 minutes of inactivity. The first load can take 30–60 seconds to wake up. After that it is fast.

---

## 1. Project Overview

PropStack Inventory replaces error-prone spreadsheets with a transactional, real-time stacking plan and unit reservation platform for real estate developers (Builders) and prospective homebuyers (Buyers). Builders configure projects, towers, unit matrices, specifications, and pricing in Indian Rupees (INR), while buyers browse projects, inspect floor-by-floor unit grids, and place concurrency-safe holds.

---

## 2. Main Features

### Builder Module
- **Executive Dashboard:** Real-time metrics from PostgreSQL (total projects, towers, units, Available / On Hold / Booked counts, inventory valuation, stacked distribution chart, tower breakdown table, and active buyer holds).
- **Project CRUD:** Create, edit, and safely delete projects (blocked when units are On Hold or Booked).
- **Tower Management:** Add, edit, and safely delete towers per project.
- **Automatic Unit Generation:** Transactional generator producing deterministic unit numbers (`<TowerPrefix>-<Floor><Seq>`, e.g., `A-101` to `A-1504`), skipping existing units without overwriting and returning a detailed generation summary.
- **Unit Editing & Status Control:** Update BHK configuration, carpet area (sq ft), price (INR), and facing. Enforce active-hold resolution safeguards before marking a held unit as `BOOKED`.

### Buyer Module
- **Project Discovery:** Search projects by name/locality, filter by city, and sort by dynamically computed starting price (from `AVAILABLE` units only).
- **Project Details & Tower Selector:** Inspect project metadata, possession date, availability totals, and switch between towers seamlessly.
- **Interactive Inventory Grid:** Floor-by-row, unit-by-column stacking plan color-coded by status:
  - **Green:** `AVAILABLE`
  - **Yellow / Amber:** `ON_HOLD`
  - **Red:** `BOOKED`
- **Unit Detail Modal:** Displays configuration, carpet area, facing, total INR price, and calculated **Price Per Sq Ft** (`Total Price / Carpet Area`).
- **Transactional Holds & My Holds:** Hold up to 2 available units simultaneously, release own holds, and view hold history on the dedicated **My Holds** page.

---

## 3. Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Backend:** Next.js Route Handlers (Node.js runtime), Zod request validation
- **Database & ORM:** PostgreSQL, Prisma ORM v6
- **Authentication:** Credentials-based auth with `bcryptjs` password hashing and `jose` HMAC-SHA256 signed `HttpOnly` JWT session cookies
- **Deployment Target:** Vercel (Next.js frontend & API) + Neon or Supabase (PostgreSQL)

---

## 4. Architecture Overview

- `src/proxy.ts`: Route-level authentication and role redirects (`/builder/*`, `/buyer/*`, `/login`, `/register`).
- `src/lib/auth/`: Password hashing, JWT signing/verification, cookie helpers, and server-side guards (`requireApiAuth`, `requireBuilderPage`, `requireBuyerPage`).
- `src/lib/inventory/holds.ts`: Transactional hold/release service using PostgreSQL row locks (`SELECT ... FOR UPDATE` on `User` and `Unit`) and configurable hold expiry synchronization.
- `src/lib/inventory/queries.ts`: Shared PostgreSQL read queries and aggregation metrics.
- `src/lib/validations/schemas.ts`: Zod validation schemas for all API inputs.
- `src/app/api/`: RESTful JSON API route handlers with independent role and ownership checks.
- `src/components/`: Reusable UI (`Sidebar`, `Navbar`, `AppShell`, `DashboardStats`, `ProjectCard`, `ProjectForm`, `TowerManager`, `TowerSelector`, `InventoryGrid`, `UnitDetailModal`, `StatusBadge`, `ConfirmDialog`, `ToastProvider`).

---

## 5. Database Schema Overview

Normalized PostgreSQL schema defined in `prisma/schema.prisma`:

- **`User`**: `id`, `name`, `email` (unique), `passwordHash`, `role` (`BUILDER` | `BUYER`), timestamps
- **`Project`**: `id`, `name`, `city`, `area`, `description`, `possessionDate`, `coverImage`, timestamps
- **`Tower`**: `id`, `projectId` (FK -> `Project`), `name`, `numberOfFloors`, `unitsPerFloor`, unique `[projectId, name]`
- **`Unit`**: `id`, `towerId` (FK -> `Tower`), `unitNumber`, `floorNumber`, `unitSequence`, `configuration`, `carpetArea`, `price`, `facing`, `status` (`AVAILABLE` | `ON_HOLD` | `BOOKED`), unique `[towerId, unitNumber]`
- **`UnitHold`**: `id`, `unitId` (FK -> `Unit`), `buyerId` (FK -> `User`), `status` (`ACTIVE` | `RELEASED`), `heldAt`, `releasedAt`, `expiresAt`

### Database-Level Integrity Constraints
In addition to Prisma transactions with `FOR UPDATE` row locking, the migration SQL enforces:
1. Partial unique index `"UnitHold_unitId_active_unique"` on `"UnitHold"("unitId") WHERE "status" = 'ACTIVE'` (guarantees at most 1 active hold per unit).
2. PostgreSQL trigger `enforce_max_two_active_holds` on `"UnitHold"` (guarantees no buyer can exceed 2 active holds even under concurrent requests).

---

## 6. Installation Instructions

```bash
git clone <repository-url>
cd real-estate-inventory
npm install
```

---

## 7. Environment Variables

Copy `.env.example` to `.env` and configure values:

```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/realestate_inventory?schema=public"
AUTH_SECRET="replace-with-a-long-random-secret-key-at-least-32-chars"
HOLD_EXPIRY_HOURS="48"
```

- `DATABASE_URL`: PostgreSQL connection string (local PostgreSQL, Prisma Postgres `npx prisma dev`, Neon, or Supabase). For pooled connection strings (PgBouncer / Supabase Transaction Pooler / `prisma dev`), include `?pgbouncer=true` to avoid prepared-statement collisions (`42P05`).
- `AUTH_SECRET`: Secret key used to sign session JWT cookies (minimum 16 characters; 32+ recommended in production).
- `HOLD_EXPIRY_HOURS`: Optional duration in hours before active buyer holds automatically expire (`0` or unset disables automatic expiry).

---

## 8. Prisma Migration Commands

```bash
# Generate Prisma Client
npx prisma generate

# Development: apply migrations
npx prisma migrate dev

# Production: apply committed migrations
npx prisma migrate deploy
```

---

## 9. Seed Commands

```bash
npx prisma db seed
```

Seed data creates:
- **Builder account** + **2 Buyer accounts**
- **Green Valley Residency** (Pune — Tower A: 12 floors × 4 units = 48 units; Tower B: 10 floors × 4 units = 40 units; mixed Available, On Hold, and Booked units)
- **Skyline Crest Residences** (Mumbai — Tower C: 6 floors × 4 units = 24 units)
- Active holds for both seeded buyers respecting the 2-hold maximum.

---

## 10. Local Development Instructions

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 11. Demo Credentials (Development Only)

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **BUILDER** | `builder@greenvalley.in` | `Builder@123` | Full admin dashboard, project/tower/unit management |
| **BUYER** | `aarav.buyer@example.com` | `Buyer@123` | 1 active hold (`A-102`), can hold 1 more unit |
| **BUYER** | `priya.buyer@example.com` | `Buyer@123` | 2 active holds (`A-403`, `B-302`), at max hold limit |

> **Warning:** These credentials are for local development and demo environments only. Change or disable seed data before production use.

---

## 12. Deployment Instructions

### Option A: Netlify + Neon / Supabase (Recommended)
1. **Provision Hosted PostgreSQL:** Create a managed PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and copy the connection string (`?sslmode=require`, plus `&pgbouncer=true` if using a pooled endpoint).
2. **Apply Production Migrations & Seed:**
   ```bash
   DATABASE_URL="<production-postgres-url>" npx prisma migrate deploy
   DATABASE_URL="<production-postgres-url>" npx prisma db seed
   ```
3. **Deploy to Netlify:**
   - Connect your GitHub repository `real-estate-inventory-management` in Netlify.
   - Netlify automatically detects Next.js App Router and enables the official `@netlify/plugin-nextjs` runtime (do not set static export).
   - Set environment variables in **Netlify Site Configuration -> Environment variables**:
     - `DATABASE_URL`
     - `AUTH_SECRET` (generate via `openssl rand -base64 32`)
     - `HOLD_EXPIRY_HOURS` (e.g. `48`)
   - Deploy (`npm run build` automatically runs `prisma generate && next build`) and verify `/api/health`, login, inventory grid, and holds.

### Option C: Render.com (Blueprint or Web Service + Render PostgreSQL)
This repository includes a [`render.yaml`](render.yaml) Blueprint that provisions both the Next.js Web Service and a PostgreSQL database automatically:
1. Push your repository to GitHub (already linked to `Real-Estate-Builderr`).
2. In the [Render Dashboard](https://dashboard.render.com), click **New + -> Blueprint** and select `Real-Estate-Builderr`.
   - Or create a **PostgreSQL** database + **Web Service** manually with:
     - **Build Command:** `npm ci --include=dev && npm run build`
     - **Start Command:** `npx prisma migrate deploy && npx tsx prisma/seed.ts --if-empty && npm run start`
     - **Health Check Path:** `/api/health`
     - **Environment Variables:** `DATABASE_URL` (from Render PostgreSQL), `AUTH_SECRET` (random 32+ char string), `HOLD_EXPIRY_HOURS=48`
3. Render automatically runs Prisma migrations and seeds the demo data once on first boot, then serves the live Next.js App Router app on `$PORT`.

### Option B: Vercel + Neon / Supabase
1. **Provision PostgreSQL** and run `npx prisma migrate deploy` + `npx prisma db seed` as above.
2. **Deploy to Vercel** with `DATABASE_URL`, `AUTH_SECRET`, and `HOLD_EXPIRY_HOURS` configured in Vercel Project Settings, then verify `GET /api/health`.

---

## 13. API Endpoint Documentation

### Authentication
- `POST /api/auth/register` — Register a new `BUYER` account and set session cookie.
- `POST /api/auth/login` — Authenticate credentials and set `HttpOnly` session cookie.
- `POST /api/auth/logout` — Clear session cookie.
- `GET /api/auth/session` — Return current authenticated user (`null` if unauthenticated).

### Projects
- `GET /api/projects?search=&city=&sort=` — List projects with computed starting prices and availability counts.
- `POST /api/projects` — Create a project (`BUILDER` only).
- `GET /api/projects/[id]` — Fetch project details and tower summaries.
- `PUT /api/projects/[id]` — Update project metadata (`BUILDER` only).
- `DELETE /api/projects/[id]` — Safely delete project (`BUILDER` only; rejects `409` if any unit is On Hold or Booked).

### Towers
- `GET /api/projects/[id]/towers` — List towers in a project.
- `POST /api/projects/[id]/towers` — Create a tower (`BUILDER` only).
- `PUT /api/towers/[id]` — Update tower info (`BUILDER` only).
- `DELETE /api/towers/[id]` — Safely delete tower (`BUILDER` only; rejects `409` if units are On Hold or Booked).

### Inventory & Units
- `GET /api/towers/[id]/units` — List all units in a tower with sanitized active hold info.
- `POST /api/towers/[id]/generate-units` — Transactionally generate floor/unit matrix (`BUILDER` only).
- `GET /api/units/[id]` — Fetch unit specifications and calculated `pricePerSqFt`.
- `PUT /api/units/[id]` — Edit configuration, carpet area, price, and facing (`BUILDER` only).
- `PATCH /api/units/[id]/status` — Change status (`AVAILABLE` / `ON_HOLD` / `BOOKED`, `BUILDER` only; rejects `409` when booking a unit with an unresolved active buyer hold unless `resolveActiveHold: true`).

### Buyer Holds & Dashboard
- `POST /api/units/[id]/hold` — Atomically place hold on an `AVAILABLE` unit (`BUYER` only).
- `DELETE /api/units/[id]/hold` — Release buyer's own hold (`BUYER` only; `403` for another buyer's hold).
- `GET /api/my-holds` — List authenticated buyer's holds (`BUYER` only).
- `GET /api/dashboard/summary` — Portfolio KPI totals and active holds (`BUILDER` only).
- `GET /api/dashboard/projects` — Project & tower breakdown (`BUILDER` only).
- `GET /api/health` — Database connectivity check.

---

## 14. Important Business Rules

1. **Role-Based Access Control:** Every protected API endpoint independently validates JWT session cookies and user role (`BUILDER` vs `BUYER`). Public registration strictly creates `BUYER` accounts.
2. **Maximum Two Active Holds:** A buyer cannot hold more than 2 units simultaneously, enforced via row-locked PostgreSQL transactions and a database trigger.
3. **Single Active Hold Per Unit:** Concurrent hold requests on the same unit are serialized with `SELECT ... FOR UPDATE` and backed by a partial unique index; only one buyer succeeds.
4. **Hold Ownership:** Only the buyer who placed an active hold may release it via `DELETE /api/units/[id]/hold`.
5. **Booking Safeguards:** Only builders can mark units as `BOOKED`. Units with active buyer holds require explicit hold resolution before booking.
6. **Calculated Pricing:** Project starting prices are computed strictly from `AVAILABLE` units; unit price per sq ft is computed as `price / carpetArea`.

## 15. Known limitations and what I'd improve with more time
1.Store money as Decimal, not Float, to avoid rounding issues on prices.
2.Image upload for project covers (currently a URL).
3.Rate limiting on login, and CSRF tokens for extra hardening beyond SameSite=Lax cookies.

## 16. AI prompts / chat history

This project was built with GOOGLE ANTIGRAVITY. The prompts and chat history are here:



Link / folder: [ADD_LINK_HERE, for example a /prompts folder in this repo or a shared chat link.](https://drive.google.com/file/d/1qYr__ot5iqW0tFhSkmepezj8HoV57XUk/view?usp=sharing)

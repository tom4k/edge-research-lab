# EdgeSys Research Lab Website (Next.js + Prisma ORM)

A modern, responsive research-lab web application prototype built with **Next.js 16 App Router**, **TypeScript**, **Prisma ORM**, and a JWT-authenticated administrator dashboard ready to deploy to **Vercel**.

## Included Features

- **Next.js App Router**: Optimized, production-ready React architecture with server and client components.
- **Prisma ORM**: Full type-safe database schema mapping in `prisma/schema.prisma` configured for PostgreSQL / Vercel Postgres / Neon.
- **Vercel Storage Ready**: Built-in support for **Vercel Postgres** (PostgreSQL Database) & **Vercel Blob** (Image & File CDN Storage).
- **JWT Credential Management**:
  - Secure Web Crypto & `jose` JWT token signing via API routes (`/api/auth/login`, `/api/auth/me`, `/api/auth/users`).
  - **Role-Based Access Control (RBAC)**:
    - **Super Admin**: Full site control, page toggling, content CRUD, AND exclusive **User Management** console (adding & revoking admin accounts).
    - **Admin**: Content CRUD, site settings, and page activation.
- **Page Activation & Deactivation Console**:
  - Activate or deactivate public pages (`Research`, `People`, `Publications`, `Projects`, `News`, `Contact`).
  - Inactive pages automatically hide from header & footer navigation and present a `PageGuard` notice if accessed directly.
- **Interactive CMS & Live Data Sync**: Reactive state synced with `localStorage` fallback for real-time site updates.
- **Light & Dark Theme**: Toggleable with theme preference persistence.
- **Search & Filters**: Real-time searching and filtering for People (group/interests) and Publications (year/type).
- **Contact Form**: Local persistence for submitted inquiries with toast feedback.
- **JSON Backup & Import/Export**: Full website content backup download and restore.

## Run Locally

### 1. Install dependencies

```bash
npm install
```

### 2. Generate Prisma Client

```bash
npx prisma generate
```

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for production

```bash
npm run build
npm run start
```

## Prisma Database Commands

```bash
# Push schema changes directly to PostgreSQL / Vercel Postgres
npx prisma db push

# Open interactive browser GUI to view and edit database tables
npx prisma studio
```

## Administrator Accounts

Sign in at `/admin`. Accounts live in the database, and there are no default passwords.

To create the first Super Admin on an empty database, set these variables for one command:

```bash
SEED_ADMIN_USERNAME=... SEED_ADMIN_EMAIL=... SEED_ADMIN_PASSWORD=... npx tsx prisma/seed.ts
```

Add, edit and remove other admins from **User Management** in the console.

## Required Environment Variables

- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_SECRET`: private key that signs admin sessions, at least 32 characters. Generate one with `openssl rand -base64 48`. Sign-in is disabled when it is missing.

## JRF / SRF Recruitment

`/recruitment` shows the advertisement and the application form. Admins review applications under **Recruitment** in the console, where they can also change the closing date. The page stays hidden until it is switched on in **Page Activation**.

Setup, in this order:

1. Run `prisma/sql/20261215_recruitment_and_news.sql`, then `prisma/sql/20261215_application_verification.sql`, on the database before deploying.
2. Create a second Vercel Blob store with **private** access and connect it with `vercel storage connect <store> --prefix RECRUITMENT_BLOB`, which sets `RECRUITMENT_BLOB_STORE_ID`. The form stays closed without it, because applicants' documents must never go to the public image store.
3. Optional: to email the lab about each application, set `RESEND_API_KEY`, `RECRUITMENT_NOTIFY_FROM` (an address on a domain verified in Resend) and `RECRUITMENT_NOTIFY_TO`. The email contains no applicant details.

## Deploy to Vercel

1. Push code to GitHub and import repository into Vercel.
2. In Vercel Project Dashboard → **Storage** tab, create:
   - **Postgres** (Database)
   - **Blob** (File Storage)
3. Run `npx prisma db push` or sign in as Super Admin and visit `/api/db/init` to set up tables.

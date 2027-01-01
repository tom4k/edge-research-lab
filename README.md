# EdgeSys Research Lab Website (Next.js + Prisma ORM)

A modern, responsive research-lab web application prototype built with **Next.js 16 App Router**, **TypeScript**, **Prisma ORM**, and a JWT-authenticated administrator dashboard.

## Included Features

- **Next.js App Router**: Optimized, production-ready React architecture with server and client components.
- **Prisma ORM**: Full type-safe database schema mapping in `prisma/schema.prisma` configured for PostgreSQL.
- **Self-hosted storage**: PostgreSQL plus folders on the server for site images and applicants' documents.
- **JWT Credential Management**:
  - Secure Web Crypto & `jose` JWT token signing via API routes (`/api/auth/login`, `/api/auth/me`, `/api/auth/users`).
  - **Role-Based Access Control (RBAC)**:
    - **Super Admin**: Full site control, page toggling, content CRUD, AND exclusive **User Management** console (adding & revoking admin accounts).
    - **Admin**: Content CRUD, site settings, and page activation.
    - **Lab Member**: edits their own People profile, syncs their own publications, and adds projects, patents and gallery photos. See [Lab Members](#lab-members).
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

## Lab Members

A Super Admin adds a member under **User Management** with a name and an email address. If one People entry has that email address, the login is linked to it. Anyone else creates their own profile at first sign-in and joins the People page when they save it. The link and the role of any login can be changed under **Edit**. Photo, Google Scholar, LinkedIn and research interests are required. Each entry can have one login. Deleting the entry leaves the login without access, and the member cannot add themselves again unless a Super Admin allows it.

Adding a member emails them a welcome message with a link to choose their password. The link works once, within 7 days. Until then the login has a random password that nobody knows. If the email cannot be sent, the login still exists and the console says so. The member can then use **Forgot password?**, or a Super Admin can set a password under **Edit**.

Removing a member's login under **User Management** also hides their People entry from the website. The entry and their work stay in the CMS. **Hide** and **Show** under **People** do the same by hand, without changing the login. A hidden member can still sign in and edit their profile. **Show** brings the entry back, and adding a member with the same email brings back both.

Members can edit and delete the projects, patents and photos they added, and choose which of their own papers are lab relevant. They pick their designation and group when they create the profile. After that only an admin can change those. Their API routes are `/api/member/*`, `/api/upload` and `/api/publications/fetch`. Every other CMS route uses `requireAdmin`, which refuses them.

Run `prisma/sql/20261215_lab_members.sql`, then `prisma/sql/20261215_member_profiles.sql` and `prisma/sql/20261215_hidden_people.sql`, on the database before deploying. Do not go back to code from before this feature while Lab Member logins exist: that code treats them as admins.

## Project Funding Amount

Run `prisma/sql/20270101_project_funding_amount.sql` on the database before deploying. Without that column the whole site falls back to the built-in sample content.

## Saving Content

The console saves the whole site content at once. `lab_collections` holds a `content_version` that rises with every change, and a save that started from an older version is refused, so nobody overwrites another person's change. Use `writeContent` in `src/lib/contentStore.ts` for every new route that changes content.

## Required Environment Variables

- `DATABASE_URL`: PostgreSQL connection string.
- `JWT_SECRET`: private key that signs admin sessions, at least 32 characters. Generate one with `openssl rand -base64 48`. Sign-in is disabled when it is missing.
- `STORAGE_DIR`: absolute path of the folder for uploaded files, outside the app. `public/` holds site images, `private/` holds applicants' documents.
- `SITE_URL`: public address of the site, used in the links of emails. Password reset needs it, except on Vercel, where the deployment's own address is used. It is also the address that search engines are told to list. Without it, and always on Vercel, that is `https://pulselab.iiitkottayam.ac.in`.
- `SMTP_USER`, `SMTP_PASSWORD`: mailbox that sends welcome and password reset emails (see below).
- `CRON_SECRET`: at least 32 random characters, only on the institute server. It lets the daily job there email Lab Members who have no profile (see `deploy/README.md`).
- `GOOGLE_SITE_VERIFICATION`: optional, the code from Google Search Console's "HTML tag" method (only the `content` value).

## Password Reset Email

**Forgot password?** on the sign-in page emails a link that works once and expires after 30 minutes. Each admin needs a real email address in **User Management**.

The institute's mail is Google Workspace. Sign in to the sending mailbox, turn on 2-Step Verification, and create an app password at <https://myaccount.google.com/apppasswords>. Set `SMTP_USER` to the mailbox address and `SMTP_PASSWORD` to the app password without its spaces. The mailbox's normal password does not work.

For another mail server, also set `SMTP_HOST` (default `smtp.gmail.com`) and `SMTP_PORT` (default `587`; `465` uses TLS from the start).

## JRF / SRF Recruitment

`/recruitment` shows the advertisement and the application form. Admins review applications under **Recruitment** in the console, where they can also change the closing date. The page stays hidden until it is switched on in **Page Activation**.

Phones and tablets cannot show a whole PDF inside a page, so there the console draws the merged documents itself with `pdfjs-dist`. `public/pdfjs/standard_fonts` is a copy of that package's folder of the same name; copy it again when upgrading the package.

Applicants verify their email address with a 6-digit code at `/recruitment/apply`, and can then save an unfinished application and return to it. Each address has one application. Submitting moves it from `application_drafts` to `job_applications`, after which the applicant cannot change it and receives a confirmation email with the application ID. Admins only see submitted applications.

Setup, in this order:

1. Run `prisma/sql/20261215_recruitment_and_news.sql`, then `prisma/sql/20261215_application_verification.sql`, `prisma/sql/20261215_application_drafts.sql` and `prisma/sql/20261215_application_notifications.sql`, on the database before deploying.
2. On the institute server, set `STORAGE_DIR` (see above). On Vercel, connect a **private** Blob store with `vercel storage connect <store> --prefix RECRUITMENT_BLOB`. The form stays closed without one of them.
3. Set `SMTP_USER` and `SMTP_PASSWORD` (see Password Reset Email). Applicants verify their email address with a code, so the form also stays closed without them.
4. Optional: enter addresses to email about each new application under **Recruitment** in the console. The email contains no applicant details.

## Search Engines

`/robots.txt` and `/sitemap.xml` are generated. The sitemap lists the pages switched on in **Page Activation**. Titles and descriptions are in each page's `layout.tsx`, or in `page.tsx` for the home and recruitment pages. A new public page needs `pageMetadata` from `src/lib/pageMetadata.ts`.

Vercel hosts the test copy, so everything there is marked `noindex`.

## Deployment

The site runs in the institute's container, entirely from `~/pulse`, without root. See [deploy/README.md](deploy/README.md).

Never run `npx prisma db push` on the live database: `lab_collections` is not in the Prisma schema and would be dropped.

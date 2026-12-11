# ExploreGB Enterprise Admin Dashboard & Backend Guide

This guide covers architecture, database setup, security controls, deployment, backups, and external configuration for **ExploreGB**.

---

## 1. Database Schema & Architecture

ExploreGB uses a real relational SQLite database stored at `data/exploregb.db` (powered by Node.js built-in `node:sqlite` `DatabaseSync` in WAL mode) initialized by `src/lib/db.ts`, alongside a full PostgreSQL / Supabase migration schema with Row Level Security (RLS) policies in `supabase/schema.sql`.

Both schemas define **21 relational tables**:
- **Authentication & RBAC**: `roles`, `admin_users`, `admin_sessions`, `login_history`, `password_resets`
- **Travelers & Operations**: `customers`, `bookings`, `payments`, `inquiries`
- **Catalog & Itineraries**: `categories`, `destinations`, `hotels`, `tours`, `tour_itineraries`
- **Content & Governance**: `reviews`, `blog_posts`, `media`, `notifications`, `website_settings`, `audit_logs`, `page_views`

### Seeded vs. Real Data Policy
- Catalog tables (`destinations`, `hotels`, `tours`, `tour_itineraries`, `categories`, `website_settings`, and local `/images/*` entries in `media`) are idempotently seeded on first boot from existing site catalog data in `src/data/tourismData.ts`.
- Operational KPIs (`bookings`, `payments`, `customers`, `inquiries`, `page_views`) start clean and increment exclusively from real website submissions and admin updates.

---

## 2. Environment Variables Setup

Create a `.env.local` file (never commit `.env*` to git) in the project root:

```env
# Required for production session cookie signing (32+ random bytes hex/base64)
ADMIN_SESSION_SECRET=replace-with-a-cryptographically-random-64-char-secret

# Required to enable live HTTPS Strict-Transport-Security & Secure cookie flag
NODE_ENV=production
FORCE_HTTPS=true

# Optional: Payment Gateway & Webhooks
# Stripe Hosted Card Checkout (leave unset if not using Stripe online cards yet)
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Optional: Custom HMAC webhook secret for external gateways (JazzCash/Easypaisa/Bank API)
# Leave unset if webhooks are not yet connected (webhook returns HTTP 503 safely)
PAYMENT_WEBHOOK_SECRET=

# Optional: Transactional Email (Booking, Contact Form, & Payment Receipt Emails)
# Option A: SMTP (e.g., Gmail App Password, Zoho, Hostinger, SendGrid SMTP)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM=ExploreGB <no-reply@exploregb.pk>

# Option B: Resend HTTP API
RESEND_API_KEY=
MAIL_FROM=ExploreGB <no-reply@exploregb.pk>
```

> **Note:** When `ADMIN_SESSION_SECRET` is omitted locally, `src/lib/security.ts` derives an ephemeral per-process secret (`crypto.randomBytes(32)`), which invalidates admin cookies across server restarts. Always set a persistent `ADMIN_SESSION_SECRET` in production.

---

## 3. Admin Account Creation & 2FA Instructions

### First-Time Super Admin Bootstrap
1. Ensure the production or dev server is running and visit `/admin/login`.
2. When zero records exist in `admin_users`, `/api/admin/auth/setup` detects `needsSetup: true` and renders the **First-Time Super Admin Setup** form.
3. Submit your **Full Name**, **Email**, and a strong **Password (minimum 8 characters)**.
4. Once the first Super Admin exists, `/api/admin/auth/setup` permanently locks (`HTTP 403`).

### Adding Team Staff (RBAC Roles)
Inside `/admin` -> **Users & Roles**:
- **Super Admin** (`*`): Full system access, roles/users management, audit logs, and database backups.
- **Manager**: Catalog, bookings, customers, payments, CMS, blogs, reviews, inquiries, and reports.
- **Editor**: Tours, destinations, blogs, CMS, SEO, media library, and reviews.
- **Support Staff**: Bookings, customers, inquiries, reviews, and read-only catalog overview.

### Enabling Two-Factor Authentication (TOTP)
1. Go to `/admin` -> **Profile & 2FA Settings**.
2. Click **Setup 2FA Authenticator** (`init_2fa`), copy the base32 secret or `otpauth://` URI into Google Authenticator, Authy, or 1Password.
3. Enter the current 6-digit code and click **Verify & Activate 2FA** (`enable_2fa`). Future sign-ins will require your password plus the 6-digit RFC 6238 TOTP code.

---

## 4. Security Architecture & Checklist

Implemented controls across `src/lib/security.ts`, `src/lib/auth.ts`, `src/proxy.ts`, `next.config.ts`, and API routes:
- [x] **Edge / Proxy Route Guard (`src/proxy.ts`)**: Redirects unauthenticated `/admin` requests to `/admin/login` (`HTTP 307`) and rejects missing session cookies on protected `/api/admin/*` routes (`HTTP 401`) before route execution.
- [x] **Authoritative Server Session Verification (`requireAdmin`)**: Verifies HMAC-signed opaque tokens against `admin_sessions` in SQLite (`HttpOnly`, `SameSite=Lax`, `Secure` when HTTPS).
- [x] **Password Hashing**: `crypto.scryptSync` with per-user 16-byte random salt and `crypto.timingSafeEqual`.
- [x] **Brute-Force Lockout & Alerts**: Rate-limits login attempts per IP (`HTTP 429`) and locks an account for 15 minutes (`HTTP 423`) after 5 consecutive failed logins while creating a suspicious login notification.
- [x] **CSRF Origin Verification**: State-changing `/api/admin/*` requests validate `Origin`/`Referer` against the request `Host`.
- [x] **Server-Authoritative Pricing**: `POST /api/bookings` computes prices on the server from DB tour/hotel records and decrements seats on tour bookings.
- [x] **Media Upload Hardening**: Enforces max byte limits, allowed MIME allowlist, and binary magic-byte inspection (`JPEG`, `PNG`, `WEBP`, `PDF`).
- [x] **HTTP Security Headers (`next.config.ts`)**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security`, and `Content-Security-Policy`.
- [x] **Zero Card/CVV Storage**: Card numbers and CVVs are never accepted or persisted in any table; payments track reference codes, methods, and statuses.

---

## 5. Deployment Instructions

```bash
npm install
npm run lint
npm run build
npx next start -p 3123
```

For internet-facing production deployment:
1. Run behind an HTTPS-terminating reverse proxy (Nginx, Caddy, Cloudflare, or managed host) and set `FORCE_HTTPS=true` and `ADMIN_SESSION_SECRET`.
2. Persist the `data/` directory (`exploregb.db`) and `public/uploads/` directory across deployments on durable disk storage (or migrate the database layer to PostgreSQL using `supabase/schema.sql`).
3. Ensure `turbopackPluginRuntimeStrategy: "forceWorkerThreads"` stays configured in `next.config.ts` on Windows hosts if required by your Node.js runtime.

---

## 6. Backup & Recovery Instructions

### Creating a Backup
- From the Admin UI: open **Security & Audit Logs** (`/admin?tab=security`) and click **Download SQLite Backup (.db)** (`GET /api/admin/users?backup=sqlite`). This action records a `DOWNLOAD_DATABASE_BACKUP` event in `audit_logs`.
- Or copy `data/exploregb.db` while write activity is quiet (if `.db-wal` exists, stop the Node process cleanly first so SQLite checkpoints the WAL).

### Restoring from Backup
1. Stop the running Next.js server process.
2. Replace `data/exploregb.db` with your backup `.db` file (remove stale `exploregb.db-wal` / `exploregb.db-shm` files if replacing from a checkpointed snapshot).
3. Start the server (`npx next start -p 3123`).

---

## 7. Features Requiring External Credentials or Manual Configuration

| Feature | Current Behavior | Required Configuration for Full External Integration |
| :--- | :--- | :--- |
| **Transactional Emails (Forms, Bookings, Payment Receipts & Resets)** | `nodemailer` + Resend transport logs all triggered emails into `email_logs` (`logged_unconfigured` until credentials are set); visible in Admin **Email Logs**. | Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (or `RESEND_API_KEY` + `MAIL_FROM`) in `.env.local` for live inbox delivery. |
| **Payment Gateway Webhooks & Cards** | Public checkout at `/checkout/[referenceCode]` supports IBFT Bank Transfer, JazzCash, Easypaisa proof submission, Pay on Arrival, and Stripe Hosted Checkout when configured; `/api/webhooks/payments` safely returns `HTTP 503` when webhook secrets are unset. | Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (or `PAYMENT_WEBHOOK_SECRET`) in `.env.local`, configure your merchant accounts in **Admin -> Payments & Revenue -> Gateway Settings**, and point your Stripe webhook to `/api/webhooks/payments`. |
| **PostgreSQL / Supabase Migration** | Local runtime uses `data/exploregb.db` (`node:sqlite`); migration DDL is ready in `supabase/schema.sql`. | Provision a Supabase/PostgreSQL database, apply `supabase/schema.sql`, and adapt `src/lib/db.ts` queries to a Postgres client (`pg` or `@supabase/supabase-js`). |
| **Production HTTPS & CDN WAF** | Security headers configured in `next.config.ts`; running locally over HTTP (`localhost:3123`). | Terminate TLS at your reverse proxy/cloud host and set `FORCE_HTTPS=true`. |

---

## 8. Observed Verification Summary

- **`npm run lint`**: Passed (`0` errors, `35` pre-existing `@next/next/no-img-element` warnings).
- **`npm run build`**: Passed (`Next.js 16.5.0 Turbopack`, TypeScript clean, `184/184` static/partial/dynamic routes + `Proxy` built cleanly).
- **Live E2E Verification (`e2e_verify.mjs` against `http://localhost:3123`)**: `13 / 13` checks passed covering security headers, `/admin` HTTP `307` redirect & `401` API protection, CSRF origin rejection (`403`), Super Admin setup (`201`), RFC 6238 TOTP 2FA enrollment + challenge + login, RBAC enforcement (`support_staff` allowed `200` on bookings and blocked `403` on tour creation), live two-way tour/blog/CMS publishing to public pages + JSON-LD + `sitemap.xml` + `robots.txt`, booking seat decrement -> confirmation -> payment -> overview revenue KPI update + CSV export, inquiry/review/customer signup+login/webhook `503` guard, media magic-byte spoof rejection (`400`) + PNG upload/delete, and SQLite `.db` backup export. All ephemeral E2E test rows were cleaned afterwards so the database starts ready for first-time Super Admin setup.

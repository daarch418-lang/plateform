# Crownstone Vault & Logistics — platform

The corporate website, customer portal, operations dashboard, shipment tracking, secure vault management and security monitoring for Crownstone Vault & Logistics, in one Next.js application backed by PostgreSQL.

| Area | Path | Who |
|---|---|---|
| Public website | `/`, `/about`, `/services/*`, `/vault`, `/videos`, `/contact`, `/quote`, `/track` | Everyone |
| Customer portal | `/portal/*` | Registered customers (own records only) |
| Account security | `/account/security` | Any signed-in user (MFA, password, sessions) |
| Administration | `/admin/*` | Staff, by role; MFA mandatory |

## Stack

Next.js 15 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS · Framer Motion · PostgreSQL 16 + Prisma · argon2id · TOTP MFA · S3-compatible private storage · Stripe Checkout · Nodemailer (SMTP).

## Quick start (development)

```bash
cp .env.example .env            # fill in DATABASE_URL and two keys: openssl rand -base64 32
npm install
npm run db:migrate              # applies netlify/database/migrations to the configured local database
npm run db:seed                 # roles, permissions and the video library (no customer data)
npm run create-admin            # first Super Administrator (prompts for a password)
npm run dev                     # http://localhost:3000
npm run lint && npm run typecheck   # code checks
```

To preview tracking, the portal and the admin with something in them, `npm run db:sample` adds one clearly labelled sample customer and in-transit shipment to your **local** database and prints its tracking code and customer login. It refuses to run in production. Remove sample data by resetting the local database (`npx prisma migrate reset`).

In development, emails such as verification and reset links are printed to the server console when `SMTP_HOST` is empty. Files are stored in `./storage` when no S3 bucket is configured.

## Documentation

| Document | Contents |
|---|---|
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Hosting, environment variables, HTTPS, Stripe, S3, go-live checklist |
| [docs/ADMIN_SETUP.md](docs/ADMIN_SETUP.md) | First administrator, company profile, staff and roles |
| [docs/SECURITY.md](docs/SECURITY.md) | Security controls, monitoring, incident response |
| [docs/BACKUP_AND_RECOVERY.md](docs/BACKUP_AND_RECOVERY.md) | Backups, restore and data export |
| [docs/API.md](docs/API.md) | HTTP routes and server actions |
| [docs/USER_GUIDE.md](docs/USER_GUIDE.md) | Customer and staff guide |
| [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) | What was tested and the results |
| [docs/MEDIA_CREDITS.md](docs/MEDIA_CREDITS.md) | Photo and video sources and licenses |

## Project layout

```
prisma/            schema.prisma, migrations/ (incl. append-only log triggers), seed.ts
scripts/           create-admin.ts
src/middleware.ts  CSP nonce, cross-origin request blocking, route protection
src/lib/           auth, rbac, mfa, ledger (hash-chained logs), security, storage, stripe, settings …
src/app/(site)     public website           src/app/portal   customer portal
src/app/(auth)     sign-in flows            src/app/admin    administration
src/app/api        documents, files, media, Stripe webhook, health, CSV export
src/components     site, ui and dashboard components
public/media       licensed stock photos, video clips and posters
tests/             e2e.mjs (workflow test), screenshots.mjs
```

## What the platform does not invent

There are no demo accounts, sample shipments, testimonials, certifications or statistics. The homepage figures are counted from the database. Testimonials appear only once staff record them with the customer's consent. Address, phone and carrier registration numbers (USDOT, MC, FMC OTI) appear only after the company enters its real details in **Admin → Content**.
# plateform
# plateform
# plateform

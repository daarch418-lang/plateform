# Deployment

The application is a standard Node.js (≥ 20) Next.js server with a PostgreSQL database. It runs on any mainstream host: Vercel, Render, Railway, Fly.io, AWS (App Runner, ECS or Elastic Beanstalk), DigitalOcean App Platform, or a VM behind a reverse proxy.

Use **company-owned** accounts for hosting, the database, DNS/domain, email, storage and Stripe. Never use a personal account. Enable MFA on every provider console.

## Deploy on Vercel (recommended)

The repository is ready for Vercel: `vercel.json` pins functions to `iad1` (Washington, D.C., US East), and the `vercel-build` script generates the Prisma client, applies database migrations on **production** deployments only, and builds the site.

1. **Database.** In the Vercel project → Storage → Marketplace, add **Neon** Postgres and choose region **AWS US East 1 (N. Virginia)**, next to the functions. The integration sets `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct); migrations use the direct one automatically. Any other PostgreSQL works too: set `DATABASE_URL` (with `sslmode=require`) and, for migrations, `DIRECT_DATABASE_URL`.
2. **File storage.** Create a private S3 bucket (block all public access, versioning on), then:
   - add a CORS rule so the admin can upload straight from the browser:
     ```json
     [{ "AllowedOrigins": ["https://YOUR_DOMAIN"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3000 }]
     ```
   - add a lifecycle rule that **expires objects under `incoming/` after 1 day** (uploads that were started but never saved);
   - give the access key only `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` on that bucket.
3. **Environment variables** (Project → Settings → Environment Variables, Production): see section 2. `APP_URL` is your domain, e.g. `https://www.crownstonevaultlogistics.com`.
4. **Deploy**, then once, from your computer with the production database URL in `DATABASE_URL`:
   ```bash
   npm run db:seed
   INITIAL_ADMIN_EMAIL=… INITIAL_ADMIN_NAME=… npm run create-admin
   ```
5. Add your domain under Project → Settings → Domains.

Notes for Vercel:

- **Uploads.** Vercel limits a request to 4.5 MB, so admin uploads (videos up to 200 MB, documents, site images) go straight from the browser to the private bucket through a signed link valid for 10 minutes. When the form is saved, the server checks the stored file's size and real type, records its SHA-256, moves it to its final private location and deletes the temporary copy. Without `S3_BUCKET` uploads are refused in production.
- **Client IP.** Detected automatically from `x-vercel-forwarded-for`, which Vercel sets itself from the connection, so visitors cannot fake it. No setting needed.
- **Links in emails** use `APP_URL`, falling back to the project's production domain.
- **Preview deployments** never run migrations. Point their `DATABASE_URL` at a separate database (Neon creates a branch per preview when enabled), never at production.

Public pages render without email, storage or payment settings; those features stay unavailable until configured. `GET /api/health` checks the database connection and schema.

## 1. Provision services

| Service | Requirements | Examples |
|---|---|---|
| PostgreSQL 14+ | TLS required, automated backups / PITR, encryption at rest, US region | Neon (via Vercel), AWS RDS, Supabase |
| Object storage | **Private** bucket (block all public access), versioning on, CORS for PUT from your domain, `incoming/` expiry rule | AWS S3, Cloudflare R2, Backblaze B2 |
| SMTP | A transactional sender on the company domain with SPF, DKIM and DMARC | Amazon SES, Postmark, SendGrid, Mailgun (Gmail works for testing only) |
| Payments | Stripe account in the company's legal name (US) | Stripe |

## 2. Environment variables

Set these in the host's secret manager, never in committed files. See `.env.example` for descriptions.

- `APP_URL` — the site's HTTPS address, used in email links and payment redirects
- `DATABASE_URL` — set by the Neon integration on Vercel; otherwise your PostgreSQL URL with `sslmode=require`
- `APP_ENCRYPTION_KEY`, `APP_SIGNING_KEY` — each from `openssl rand -base64 32`, and the two must differ
- `SMTP_HOST`, `SMTP_PORT` (465 for SSL, 587 for STARTTLS), `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `SECURITY_ALERT_EMAIL`
- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and `S3_ENDPOINT` for non-AWS providers
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `CLIENT_IP_HEADER` — not needed on Vercel. On other hosts, a header the platform sets itself with the visitor's IP (e.g. `cf-connecting-ip` behind Cloudflare). Takes precedence over `TRUSTED_PROXY_HOPS`.
- `TRUSTED_PROXY_HOPS` — on a VM or container host, the verified number of proxies that append to `X-Forwarded-For`. Without this or `CLIENT_IP_HEADER` (outside Vercel), every visitor shares one sign-in limit; the server logs a `[config]` warning at start-up. To check, sign in with a wrong password from a known network and confirm Admin → Security shows that network's public IP.

Store `APP_ENCRYPTION_KEY` safely and separately from database backups. If it is lost, every user's MFA must be reset.

## 3. Build and release on a container or VM host

```bash
npm ci
npm run db:migrate      # prisma migrate deploy — run on every release, before starting
npm run build
npm start               # honours PORT
```

On first deployment only: `npm run db:seed`, then `INITIAL_ADMIN_EMAIL=… INITIAL_ADMIN_NAME=… npm run create-admin`, then remove `INITIAL_ADMIN_*` from the environment. Give the instance at least 1 GB of memory.

## 4. Stripe

1. In Stripe Dashboard → Developers → Webhooks, add the endpoint `https://YOUR_DOMAIN/api/webhooks/stripe` for the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired` and `checkout.session.async_payment_failed`.
2. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
3. Invoices are marked paid **only** by the signed webhook, after the amount and currency are checked. Card data is entered on Stripe's hosted page and never touches this server.

## 5. Domain, HTTPS and edge

- Point DNS at the host and enable managed TLS certificates. Redirect HTTP to HTTPS (HSTS is already sent by the app).
- Add a WAF or edge rate limiting if the host offers it (Cloudflare, AWS WAF, Vercel Firewall). The app also rate-limits sign-in, registration, forms and tracking lookups itself.
- Restrict database ingress to the application's network or IP ranges.

## 6. Go-live checklist

- [ ] Production settings configured for each feature in use
- [ ] `GET /api/health` returns `{"status":"ok"}`
- [ ] Super Administrator created and MFA enrolled; `INITIAL_ADMIN_*` removed
- [ ] Company profile completed in Admin → Content (legal name, address, phones, emails, hours, map coordinates; USDOT/MC/FMC numbers **only if issued**)
- [ ] Privacy Policy and Terms reviewed by counsel (`src/app/(site)/legal/*` are templates)
- [ ] Test email delivery (register a test customer, then disable it in Admin → Customers)
- [ ] Stripe test mode payment end-to-end, then switch to live keys
- [ ] Bucket confirmed private (a direct object URL returns 403), CORS and the `incoming/` expiry rule in place
- [ ] A test document uploaded in Admin and downloaded again
- [ ] Database backups and a storage backup verified with a test restore (see BACKUP_AND_RECOVERY.md)
- [ ] `npm run audit:deps` reviewed
- [ ] Uptime monitor on `/api/health`; error alerts routed to a company mailbox

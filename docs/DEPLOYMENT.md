# Deployment

The application is a standard Node.js (≥ 20) Next.js server with a PostgreSQL database. It runs on any mainstream host: Vercel, Render, Railway, Fly.io, AWS (App Runner, ECS or Elastic Beanstalk), DigitalOcean App Platform, or a VM behind a reverse proxy.

Use **company-owned** accounts for hosting, the database, DNS/domain, email, storage and Stripe. Never use a personal account. Enable MFA on every provider console.

## 1. Provision services

| Service | Requirements | Examples |
|---|---|---|
| PostgreSQL 14+ | TLS required, automated backups / PITR, encryption at rest, network access restricted to the app | AWS RDS, Neon, Supabase, Render Postgres, DigitalOcean Managed DB |
| Object storage | **Private** bucket (block all public access), versioning on | AWS S3, Cloudflare R2, Backblaze B2, DO Spaces |
| SMTP | A transactional sender on the company domain with SPF, DKIM and DMARC | Amazon SES, Postmark, SendGrid, Mailgun |
| Payments | Stripe account in the company's legal name (US) | Stripe |

## 2. Environment variables

Set these in the host's secret manager, never in committed files. See `.env.example` for descriptions.

Required in production (the server refuses to start without them; see `src/instrumentation.ts`):

- `APP_URL` — must be `https://…`
- `DATABASE_URL` — append `sslmode=require`
- `APP_ENCRYPTION_KEY`, `APP_SIGNING_KEY` — each from `openssl rand -base64 32`, and the two must differ
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, `SECURITY_ALERT_EMAIL`
- `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and `S3_ENDPOINT` for non-AWS providers
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `TRUSTED_PROXY_HOPS` — how many proxies sit in front of the app and append to `X-Forwarded-For`, at least `1`. Usually `1` on Vercel, Render, a single load balancer or nginx; `2` with a CDN such as Cloudflare in front of a load balancer. If it is set wrong, client IPs in security logs will be wrong or spoofable. To check, sign in with a wrong password from a known network and confirm Admin → Security shows that network's public IP.

Store `APP_ENCRYPTION_KEY` safely and separately from database backups. If it is lost, every user's MFA must be reset.

## 3. Build and release

```bash
npm ci
npm run db:migrate      # prisma migrate deploy — run on every release, before starting
npm run build
npm start               # or the host's start command; honours PORT
```

On first deployment only:

```bash
npm run db:seed         # roles, permissions, video library
INITIAL_ADMIN_EMAIL=… INITIAL_ADMIN_NAME=… npm run create-admin
```

Then remove `INITIAL_ADMIN_*` from the environment.

Uploads go through server actions (limit 200 MB, for corporate videos). Serverless hosts cap request bodies far lower (Vercel: 4.5 MB), so deploy on a container or VM host (Render, Railway, Fly.io, AWS App Runner/ECS, DigitalOcean) if staff will upload videos through the browser, and give the instance at least 1 GB of memory.

## 4. Stripe

1. In Stripe Dashboard → Developers → Webhooks, add the endpoint `https://YOUR_DOMAIN/api/webhooks/stripe` for the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired` and `checkout.session.async_payment_failed`.
2. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
3. Invoices are marked paid **only** by the signed webhook, after the amount and currency are checked. Card data is entered on Stripe's hosted page and never touches this server.

## 5. Domain, HTTPS and edge

- Point DNS at the host and enable managed TLS certificates. Redirect HTTP to HTTPS (HSTS is already sent by the app).
- Add a WAF or edge rate limiting if the host offers it (Cloudflare, AWS WAF, Vercel Firewall). The app also rate-limits sign-in, registration, forms and tracking lookups itself.
- Restrict database ingress to the application's network or IP ranges.

## 6. Go-live checklist

- [ ] All production variables set; app starts without configuration errors
- [ ] `GET /api/health` returns `{"status":"ok"}`
- [ ] Super Administrator created and MFA enrolled; `INITIAL_ADMIN_*` removed
- [ ] Company profile completed in Admin → Content (legal name, address, phones, emails, hours, map coordinates; USDOT/MC/FMC numbers **only if issued**)
- [ ] Privacy Policy and Terms reviewed by counsel (`src/app/(site)/legal/*` are templates)
- [ ] Test email delivery (register a test customer, then disable it in Admin → Customers)
- [ ] Stripe test mode payment end-to-end, then switch to live keys
- [ ] Bucket confirmed private (a direct object URL returns 403)
- [ ] Database backups and a storage backup verified with a test restore (see BACKUP_AND_RECOVERY.md)
- [ ] `npm run audit:deps` reviewed
- [ ] Uptime monitor on `/api/health`; error alerts routed to a company mailbox

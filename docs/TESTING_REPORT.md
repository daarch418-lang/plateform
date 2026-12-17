# Testing report

**Date:** 2026-12-17 · **Build:** Next.js 15.5, Node 20+, PostgreSQL 16 (local) · **Browser:** Google Chrome via Playwright

## Summary

| Check | Result |
|---|---|
| TypeScript (`npm run typecheck`) | Pass — 0 errors |
| ESLint (`npm run lint`, Next.js core-web-vitals + TypeScript rules) | Pass — 0 errors, 0 warnings |
| Production build (`npm run build`) | Pass — all routes server-rendered (needed for per-request CSP nonces) |
| End-to-end workflow test (`tests/e2e.mjs`) | **41 / 41 pass** on a fresh database |
| Security headers / CSP | Verified: HSTS, nosniff, frame DENY, referrer and permissions policy, nonce-based CSP; no inline script without a nonce |
| Public route smoke test | All public pages 200; `/portal` and `/admin` redirect to sign-in when signed out |
| Visual review | Desktop (1440 px) and mobile (390 px) screenshots of home, about, services, vault, contact, tracking, portal and admin pages |

## End-to-end coverage

**Public site:** every public page renders on desktop and mobile; the mobile menu works; there are no console or CSP errors; the route simulation animates and switches between sea, air and road; video plays; the contact form creates a ticket; the quote form rejects invalid input and then submits.

**Customer:** registers and confirms their email (link taken from the mail log); a quote requested before signup is linked to the account; books a shipment; requests vault storage; raises a support ticket; **accepts a priced quote** (the status stays ACCEPTED and the booking form opens); sees milestones, downloads a document (a real PDF is served), and sees the issued invoice and stored item.

**Staff:** an account without MFA is forced to enroll; sign-in rejects a wrong TOTP and accepts a correct one; prices a quote; confirms a booking into a shipment with a `CS…` reference; records milestones, and a future-dated milestone is rejected; a fake PDF (wrong file signature) is rejected while a real one is accepted; creates and issues a $6,450.00 invoice; creates a vault location, approves a reservation and records intake; replies to a ticket; the analytics page loads; **Verify integrity** passes on the security and audit logs; CSV export downloads.

**Content:** staff replace a website photo (Contact header) with an uploaded image; the public page serves it; "Use default" restores the stock photo.

**Security:**

- Five failed sign-ins against different accounts from one IP raise SUSPICIOUS_IP_ACTIVITY (HIGH) and sign-in from that IP is then refused, even with correct credentials.

- A second customer gets 404 for the first customer's shipment and document, and cannot open `/admin`.
- Five wrong passwords lock the account and record a HIGH ACCOUNT_LOCKED event.
- `UPDATE` and `DELETE` on the audit and security tables are refused by the database.
- A cross-origin POST is rejected with 403.
- Public tracking does not reveal the cargo description.

## Defects found during testing and fixed

1. **Quote and approval buttons sent the wrong decision.** Buttons using `name`/`value` lost their value in server actions, so "Accept" could record DECLINED and reservation approval sent an empty status (a server error). All eight multi-outcome actions now use bound arguments, checked against a server-side allowlist. A regression test was added.
2. **Audit chain verification failed** on entries whose metadata had undefined fields, because the hash and the stored JSON differed. Metadata is now normalised before hashing.
3. **Production build required SMTP at build time.** The configuration check moved to server start-up (`instrumentation.ts`).
4. **Statically pre-rendered pages lacked CSP nonces.** All pages now render per request.
5. A dependency upgrade (otplib v13) changed the TOTP API; it is pinned to v12.

### Full audit (second pass)

6. **Client IP could be spoofed.** With no proxy configured the server trusted `X-Real-IP`, which any client can send — defeating per-IP limits and falsifying security logs. It now uses only the address added by trusted proxies, never `X-Real-IP`, and production refuses to start without `TRUSTED_PROXY_HOPS ≥ 1`.
7. **Suspicious IPs were only reported.** An IP flagged for credential stuffing is now refused sign-in for 30 minutes.
8. **Video uploads over 25 MB failed with an error page** although the form allowed 500 MB. The limit is now a consistent 200 MB.
9. **Subtitles would not load from S3** (browsers block cross-origin `<track>` files). Subtitles are now served from the site's own origin.
10. **Corporate image upload was missing.** Added Site images in Admin → Videos & media.
11. **Staff MFA reset was missing.** Added a Super-Administrator-only, audited "Reset MFA".
12. **Admin menu items were hidden** below the fold with no visible scrollbar on smaller laptops. Fixed.
13. **Vulnerable dependencies:** nodemailer and zod upgraded; remaining advisories reviewed and documented in SECURITY.md.
14. A stock photo showed a real airline's name and aircraft registration; it was removed.
15. Importing the icon library as one package pulled ~9,000 icons into every page (≈12,000 modules per route in development, causing time-outs). Icons are now imported individually (≈2,600 modules per route).

## Not covered by automated tests

- Real email delivery (SMTP) — dev mode logs emails instead. Test it on staging.
- Stripe Checkout and webhook — needs Stripe test keys and the Stripe CLI (`stripe listen --forward-to localhost:3000/api/webhooks/stripe`). The signature and amount checks are implemented but have not been exercised end to end.
- S3 storage — tested with local signed storage only. Test presigned links against the real bucket on staging.
- Physical iOS and Android devices — tested with mobile viewport emulation in Chrome.
- Load and penetration testing — recommended before launch, by an independent tester.

## How to run the tests

The e2e test creates throwaway data and **must run against a separate, disposable database**, never production:

```bash
createdb crownstone_test
export DATABASE_URL="postgresql://USER@localhost:5432/crownstone_test?schema=public"
npx prisma migrate deploy && npm run db:seed
APP_URL=http://localhost:3100 npx next dev -p 3100 > /tmp/dev.log 2>&1 &   # same DATABASE_URL; a separate port so it never hits your normal dev site
E2E_BASE=http://localhost:3100 E2E_MAIL_LOG=/tmp/dev.log npm run test:e2e
dropdb crownstone_test                                # afterwards
```

The test uses the locally installed Google Chrome. Screenshots on failure go to `tests/screenshots/` (git-ignored).

### Third pass (2026-12-17)

16. **No branded error pages.** Unknown addresses and unexpected failures showed Next.js's default screens. Added a branded 404 page, an error page (shows a reference code, never internal details) and a last-resort error screen.
17. Route-level loading skeletons were tried and removed: with a streaming boundary in place, protected pages could no longer return a real HTTP 404 or a server-side redirect (the automated isolation and role tests caught this). Forms and buttons keep their own pending states.
18. **`npm run lint` could not run** (ESLint was not installed). Installed and configured it; it is now part of CI. Its findings (unused imports, a helper misnamed like a React hook) were fixed.
19. New automated coverage: every admin page (27) and portal page (18) is opened and checked for errors; a Finance Officer is blocked from security, staff, audit, vault and content areas with each attempt logged; the 404 page; and the company phone and email on the contact page and footer, as working tap-to-call and email links.

# Security

This document describes the controls built into the platform, how monitoring works, and the incident-response procedure. It does not cover the security of the hosting provider, DNS registrar, email provider or the company's own devices. Those must be secured separately (MFA on every console, least-privilege IAM, company-owned accounts).

## Principles

- **Company-owned infrastructure.** Hosting, database, storage, domain, email and payment accounts belong to the company, not to individuals. No credentials appear in source code; everything comes from environment variables or a secrets manager.
- **Defensive only.** The platform detects, records, restricts and reports. It does **not** retaliate, "hack back", plant backdoors, fingerprint or covertly track visitors, or access anyone's device. Every legal response goes through the hosting provider and the appropriate authorities.
- **Minimal data.** Security logs record what the server itself observes: timestamp, account, event, IP (as seen by the server or a trusted proxy), user agent and request path. Nothing is collected from visitors' devices.

## Authentication

| Control | Implementation |
|---|---|
| Password hashing | argon2id (`@node-rs/argon2`); minimum 12 characters with letters and numbers |
| Sessions | Random 256-bit token in an `HttpOnly; Secure; SameSite=Lax` cookie (`__Host-` prefix in production). Only its SHA-256 hash is stored. Staff: 12 h absolute / 60 min idle. Customers: 7 days. |
| MFA | TOTP (RFC 6238, any authenticator app). Secrets are encrypted with AES-256-GCM; 10 single-use recovery codes are stored hashed. **Mandatory for every staff role** — staff cannot reach `/admin` until enrolled. The session token rotates after MFA. |
| Lockout | 5 failed passwords → 15-minute lock, with a security event (HIGH; CRITICAL for staff accounts). Unknown emails cost the same time (dummy hash) to prevent account enumeration. |
| Email verification | Single-use, hashed, expiring tokens; 24-hour links, required before the customer portal can be used |
| Password reset | Single-use, hashed, 60-minute tokens. A reset revokes every session. Responses never reveal whether an email exists. |
| Session control | Users can see and revoke their sessions. Admins can force sign-out, disable or unlock accounts. |
| Passkeys | **Not implemented.** Planned as an optional addition (WebAuthn). |

## Authorization

- Role-based permissions are defined in `src/lib/rbac.ts` and mirrored into the `Role`, `Permission` and `RolePermission` tables by the seed.
- Roles: Super Administrator, Operations Manager, Shipping Officer, Vault Manager, Customer Support, Finance Officer, Customer.
- Every admin page and server action checks the permission on the server; hiding a menu item is not the protection.
- Customer queries are always scoped to the signed-in customer's ID. Another customer's records return 404, not 403, to avoid confirming that they exist.
- Documents and files are served only through short-lived signed links (S3 presigned URLs or HMAC-signed local links), issued after an authorization check.

## Web application protections

| Threat | Control |
|---|---|
| XSS | React output escaping; strict Content-Security-Policy with a per-request nonce (`script-src 'nonce-…' 'strict-dynamic'`); no `dangerouslySetInnerHTML` with user input |
| CSRF | Middleware rejects state-changing requests whose `Origin` is not the site (except the signed Stripe webhook); Server Actions add their own origin check; `SameSite=Lax` cookies |
| SQL injection | Prisma queries; the few raw SQL statements use tagged templates, so values are always bound parameters |
| Input validation | zod schemas on every form and action, with length limits; server-side allowlists for every status transition |
| Uploads | Size limits; type checked by **file signature (magic bytes)**, not extension; random storage keys; private storage; rejected uploads are logged |
| Clickjacking / sniffing | `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff` |
| Transport | HSTS (2 years, includeSubDomains); the app refuses to start in production without an `https` APP_URL |
| Rate limiting | Postgres-backed limits on sign-in (per IP and per account), MFA, registration, password reset, contact/quote forms, tracking lookups and portal actions |
| CSV export | Formula-injection characters (`= + - @`) are neutralised |
| Payments | Stripe Checkout (hosted). No card data touches the server. Webhooks are verified by signature, and the amount and currency are checked before an invoice is marked paid. |
| Dependencies | `npm run audit:deps` (`npm audit --omit=dev`); `.github/dependabot.yml` opens weekly update PRs; `.github/workflows/ci.yml` runs typecheck, build and a weekly audit |

### Accepted dependency advisories (reviewed 2026-12-12)

| Package | Advisory | Why it is accepted |
|---|---|---|
| `next` 15.5.29 (bundled `postcss`) | PostCSS source-map / stringify issues | PostCSS only processes the project's own CSS at build time; exploitation needs attacker-controlled CSS. 15.5.29 is the latest Next 15 security release; revisit when upgrading to Next 16. |
| `prisma` / `@prisma/config` (`effect`, `deepmerge-ts`) | ReDoS / stack exhaustion | Used by the Prisma CLI and config loader at build/deploy time on trusted input, never on user input. Fixed in Prisma 7; plan that upgrade separately. |

`nodemailer` (10.6.6) and `zod` (4.6.7) were upgraded to fix their advisories.

## Monitoring and tamper-evident logs

**Security events** (`SecurityEvent` table): LOGIN_FAILED, LOGIN_SUCCEEDED, ACCOUNT_LOCKED, MFA_FAILED, MFA_ENABLED, MFA_DISABLED, PASSWORD_CHANGED, PASSWORD_RESET_REQUESTED, SESSION_REVOKED, ROLE_CHANGED, FORBIDDEN_ACCESS, RATE_LIMITED, UPLOAD_REJECTED, SUSPICIOUS_IP_ACTIVITY, WEBHOOK_SIGNATURE_INVALID.

- **Suspicious-pattern detection:** 15 failed sign-ins from one IP in 15 minutes, or failures against 5 or more different accounts, raises SUSPICIOUS_IP_ACTIVITY (HIGH), and sign-in from that IP is then refused for 30 minutes (public pages stay available). Rotate or widen this in `src/lib/security.ts` if customers share a corporate NAT.
- **Alerts:** HIGH and CRITICAL events create an in-app notification for administrators with `security.view` and send an email to `SECURITY_ALERT_EMAIL`.
- **Audit log** (`AuditLog` table): every administrative change records who, what, which record, before/after where relevant, IP and time.

**Tamper evidence:**

1. Each audit and security row stores a SHA-256 hash of its content plus the previous row's hash (a hash chain). Writers are serialized with a Postgres advisory lock.
2. Database triggers reject `UPDATE`, `DELETE` and `TRUNCATE` on `AuditLog`, `SecurityEvent` and `SecurityEventAck`. Acknowledging an event adds a separate row instead of editing the event.
3. **Admin → Security / Audit → Verify integrity** recomputes the chain and reports the first broken row, if any.

For stronger guarantees, connect the application with a database role that is not the table owner (so it cannot drop the triggers), and ship logs to write-once storage (S3 Object Lock or a SIEM) — see BACKUP_AND_RECOVERY.md.

**Retention:** keep security and audit logs for at least 1 year (longer if your legal counsel or contracts require it). Logs are excluded from routine deletion.

## Incident response

1. **Detect** — an alert email or notification, or an anomaly in Admin → Security.
2. **Contain** — from Admin → Employees / Customers: force sign-out, disable the account, or unlock it after verification. If the platform itself may be compromised, rotate `APP_SIGNING_KEY`, the database password, the S3 keys, the Stripe keys and the SMTP password in the host's secret manager, then redeploy. Rotating `APP_ENCRYPTION_KEY` requires every user to re-enroll MFA.
3. **Preserve** — open **Admin → Security → Incident report** for the time window, print or save it as a PDF, and take a database snapshot. Do not alter logs; the database prevents it, and the integrity check proves it.
4. **Report** — send the incident report to the hosting provider's abuse/security contact, and where appropriate to law enforcement (in the US: FBI IC3, https://www.ic3.gov, or your local field office). Notify affected customers and regulators as state breach-notification laws require; get legal advice.
5. **Recover** — restore from backup if needed (BACKUP_AND_RECOVERY.md), patch, and review the root cause.
6. **Review** — record lessons learned; adjust rate limits, alerts or permissions.

Do not attempt to access, scan or disrupt systems behind an attacking IP address. Hand the evidence to people with legal authority to act on it.

## Privacy note for owners

The application contains no personal details of the owner or developer — no home IP, location or private accounts. Public pages show only the business contact information entered in Admin → Content. Use company mailboxes (for example security@, support@) for alerts and contact details.

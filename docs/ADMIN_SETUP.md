# Administrator setup

## 1. Create the first Super Administrator

Run on the server, or from a machine with the production `DATABASE_URL`:

```bash
INITIAL_ADMIN_EMAIL=ops-admin@your-company-domain.com INITIAL_ADMIN_NAME="Full Name" npm run create-admin
```

The script asks for a password (hidden input, at least 12 characters) and creates a Super Administrator with a verified email. Afterwards, remove `INITIAL_ADMIN_*` from the environment. Use a company mailbox, not a personal address.

## 2. First sign-in and MFA

1. Sign in at `/login`.
2. Staff are sent straight to **Account → Security** to set up two-step verification. Scan the QR code with an authenticator app (1Password, Authy, Google Authenticator, Microsoft Authenticator), enter the 6-digit code, and **store the 10 recovery codes offline**.
3. Every later sign-in asks for a code. The admin area cannot be opened without MFA.

If a staff member loses their authenticator and recovery codes, a Super Administrator can use **Reset MFA** on Admin → Employees after verifying their identity in person or by phone. The reset is audited, raises a HIGH security event, signs the user out everywhere, and they must enrol again at next sign-in. Customers who lose their authenticator use one of their recovery codes.

## 3. Company profile and content (Admin → Content)

Enter only true, verifiable information:

- Legal name, brand name, tagline
- Business emails (general, support, sales) and phones — pre-filled with info@crownstonevaultlogistics.com and +44 7436 739009, shown in the header, footer, contact page and mobile menu; change them here at any time
- Registered office address, business hours, and map latitude/longitude (for the contact-page map)
- **USDOT, MC and FMC OTI numbers only if the company has been issued them**; leave them blank otherwise and they stay hidden
- Social links
- About page: background, mission, vision, philosophy, security commitments, capabilities, coverage regions, history and management team

The default texts describe how the platform works. They make no claims about the company's size, age, certifications or insurance. Review all of them before launch.

**Homepage key figures** (Admin → Content → About): up to two figures, e.g. `1,250 | Shipments handled in 2026` or `2009 | Operating since`. Enter only numbers the company can substantiate. Until figures are entered, the homepage shows service facts (9 recorded milestones, 24/7 online access).

**Site images** (Admin → Videos & media → Site images): replace any photograph on the public website — homepage, About, Services and each service page, Secure Vault, Contact, Get a quote and the sign-in pages — with the company's own image, or switch back to the licensed stock default. Replacing the stock photos with real photos of the company's own operations is strongly recommended.

**Testimonials** (Admin → Content): add only real statements from real customers, with their consent. The consent checkbox is required, and nothing is shown until a testimonial is both consented and published.

**Media library** (Admin → Media): upload MP4/WebM videos (≤ 200 MB via the browser), posters, optional WebVTT subtitles, a category (Home intro, Operations, Port, Warehouse, Mission, Customer information) and whether the video is public or portal-only. Use footage the company owns or has licensed.

**Announcements** (Admin → Announcements): public (homepage) or portal-only, with optional expiry.

## 4. Staff and roles (Admin → Employees)

Invite staff by name, email, job title and role. They receive a link (valid for 72 hours) to set a password, then must enrol MFA.

| Role | Can |
|---|---|
| Super Administrator | Everything, including settings, roles, security logs and audit |
| Operations Manager | Customers, shipments, tracking, quotes, bookings, vault, documents, support, analytics, exports; view invoices |
| Shipping Officer | Shipments, tracking milestones, quotes, bookings, documents; view customers |
| Vault Manager | Vault locations, inventory, reservations, access requests, documents; view customers |
| Customer Support | Support tickets; view customers, shipments and vault records |
| Finance Officer | Invoices, payments, quotes, analytics, exports; view customers and shipments |
| Customer | Customer portal only, own records only |

The full matrix is shown on the Employees page and defined in `src/lib/rbac.ts`. Role changes, disabling, unlocking and forced sign-outs are all recorded in the audit log and the security log.

**Off-boarding:** disable the account (which ends all its sessions immediately). Do not delete it; its audit history must stay attributable.

## 5. Daily operations

- **Quotes** → price and send; the customer accepts in the portal, which creates a booking.
- **Bookings** → confirm, then create the shipment. A `CS…` tracking reference is assigned automatically.
- **Shipments** → add milestones as they really happen (time, location, status, note). Milestones cannot be dated in the future. Upload documents (bill of lading, commercial invoice, packing list, customs entry, proof of delivery).
- **Invoices** → create with line items, issue, and the customer can pay online by card (Stripe). Offline payments (ACH or wire) can be recorded manually with a reference.
- **Vault** → set up locations; approve reservations; record intake, moves and releases; approve or deny access requests for named visitors.
- **Support** → reply to tickets and change their status.
- **Security** → review and acknowledge alerts; run **Verify integrity**; produce incident reports.

# API reference

The platform is server-rendered. Most writes go through **Next.js Server Actions** (POST requests that are origin-checked and authorized on the server) instead of a public REST API. The HTTP routes below are the only other endpoints.

## HTTP routes

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | none | Liveness + database check. `200 {"status":"ok"}` or `503 {"status":"degraded"}` |
| GET | `/api/documents/{id}` | session | Authorizes access to a document (owner customer, or staff with `documents.manage` / `shipments.view` / `vault.view`), then `303` redirects to a short-lived signed URL. Access is logged. |
| GET | `/api/files?key=…&exp=…&sig=…` | HMAC signature | Serves a file from local storage (development / no-S3 mode) when the signature and expiry are valid. `Content-Disposition: attachment`, `nosniff`. |
| GET | `/api/media/{key}` | none for published public videos; session otherwise | Poster images and subtitle files of uploaded videos: `302` to a 10-minute signed URL |
| POST | `/api/webhooks/stripe` | Stripe signature | Handles `checkout.session.completed`, `…async_payment_succeeded`, `…expired`, `…async_payment_failed`. Verifies the signature, amount and currency; idempotent. An invalid signature raises a HIGH security event. |
| GET | `/api/admin/export?type=…&from=YYYY-MM-DD&to=YYYY-MM-DD` | staff + MFA + `reports.export` + the type's view permission | CSV export. `type`: `shipments`, `invoices`, `quotes`, `vault`, `customers` . Audited. |

## Server actions (by module)

| Module | File | Actions |
|---|---|---|
| Public | `src/app/(site)/actions.ts` | `submitContact`, `submitQuote` (honeypot + rate limit) |
| Auth | `src/app/(auth)/actions.ts` | `register`, `login`, `verifyMfa`, `logout`, `resendVerification`, `forgotPassword`, `resetPassword` |
| Account | `src/app/account/actions.ts` | `startMfa`, `confirmMfa`, `disableMfa` (customers only), `changePassword`, `revokeSession` |
| Portal | `src/app/portal/actions.ts` | `createBooking`, `respondToQuote`, `requestReservation`, `requestAccess`, `cancelAccess`, `createTicket`, `replyTicket`, `updateProfile`, `markAllRead`, `payInvoice` |
| Shipping | `src/app/admin/_actions/shipping.ts` | `createShipment`, `updateShipment`, `addTrackingEvent`, `deleteTrackingEvent`, `uploadDocument`, `respondQuote`, `setBookingStatus` |
| Finance | `src/app/admin/_actions/finance.ts` | `createInvoice`, `setInvoiceStatus`, `recordOfflinePayment` |
| Vault | `src/app/admin/_actions/vault.ts` | `saveLocation`, `addInventory`, `moveOrRelease`, `reviewReservation`, `reviewAccess` |
| People | `src/app/admin/_actions/people.ts` | `inviteEmployee`, `changeRole`, `setUserDisabled`, `forceSignOut`, `unlockUser`, `resetMfa` |
| Content | `src/app/admin/_actions/content.ts` | `saveProfile`, `saveAbout`, `uploadVideo`, `updateVideo`, `saveAnnouncement`, `toggleAnnouncement`, `saveTestimonial`, `toggleTestimonial` |
| Support | `src/app/admin/_actions/support.ts` | `staffReply` |
| Security | `src/app/admin/security/actions.ts` | `acknowledgeEvent` |

Each admin action calls `staffActor(permission)` first. It requires a staff role, completed MFA and the permission, and it writes an audit entry. Each portal action scopes every query to the signed-in customer.

## Tracking references

| Prefix | Entity |
|---|---|
| `CS` + 10 characters | Shipment tracking reference (public lookup at `/track?ref=`) |
| `QT-` | Quotation |
| `BK-` | Booking |
| `INV-YYYY-` | Invoice |
| `VLT-` | Vault inventory item |
| `RSV-` | Storage reservation |
| `ACC-` | Vault access request |
| `SUP-` | Support ticket |
| `C` + 8 | Customer account number |

Public tracking shows route, method, status, dates and milestones only — never cargo description, documents, customer identity or values.

## Data model

See `prisma/schema.prisma` (34 models) and `netlify/database/migrations/`, which include the append-only triggers on the log tables and the CHECK constraints on amounts and quantities.

/**
 * LOCAL PREVIEW ONLY — adds one clearly-labelled sample customer and shipment so the tracking page,
 * customer portal and admin screens can be seen working on a developer machine.
 * Refuses to run when NODE_ENV=production or when APP_URL is an https:// (deployed) address.
 *
 *   npm run db:sample
 */
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import { randomBytes } from "node:crypto";

if (process.env.NODE_ENV === "production" || (process.env.APP_URL ?? "").startsWith("https://")) {
  console.error("Refusing to add sample data to a production environment.");
  process.exit(1);
}

const db = new PrismaClient();
const day = 86_400_000;
const at = (daysAgo: number, hour: number) => { const d = new Date(Date.now() - daysAgo * day); d.setHours(hour, 0, 0, 0); return d; };
const code = (n: number) => Array.from(randomBytes(n), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");

async function main() {
  const password = `Sample-${code(6)}-${code(4)}9`;
  const email = "sample.customer@example.com";
  const existing = await db.user.findUnique({ where: { email }, include: { customer: true } });
  const customer = existing?.customer ?? (await db.user.create({
    data: {
      email, name: "Sample Customer", emailVerifiedAt: new Date(), passwordHash: await hash(password),
      customer: { create: { accountNumber: `C${code(8)}`, companyName: "Sample Imports LLC (sample data)", city: "Chicago", state: "IL", country: "US" } },
    },
    include: { customer: true },
  })).customer!;
  if (existing) await db.user.update({ where: { id: existing.id }, data: { passwordHash: await hash(password), lockedUntil: null, failedLoginCount: 0 } });

  const desk = await db.user.upsert({
    where: { email: "sample.operations@example.com" },
    update: {},
    create: { email: "sample.operations@example.com", name: "Operations Desk (sample)", role: "SHIPPING_OFFICER", emailVerifiedAt: new Date(), disabledAt: new Date(), passwordHash: await hash(randomBytes(32).toString("hex")), employee: { create: { title: "Shipping Officer (sample)" } } },
  });

  const ref = `CS${code(10)}`;
  const events: [string, string, string, Date][] = [
    ["BOOKING_RECEIVED", "Chicago, IL", "Booking received and tracking reference assigned.", at(16, 9)],
    ["SHIPMENT_CONFIRMED", "Chicago, IL", "Booking confirmed: 1 × 40′ high-cube container, CY/door.", at(15, 14)],
    ["CARGO_COLLECTED", "Shenzhen, China", "Container loaded and sealed at the supplier's warehouse; seal number recorded.", at(13, 10)],
    ["PROCESSING", "Yantian Terminal, Shenzhen", "Export declaration lodged; container gated in at the terminal.", at(11, 16)],
    ["IN_TRANSIT", "Yantian Terminal, Shenzhen", "Loaded on vessel and departed for the Port of Los Angeles.", at(9, 22)],
  ];
  const shipment = await db.shipment.create({
    data: {
      trackingRef: ref, customerId: customer.id, method: "SEA",
      originCity: "Shenzhen", originCountry: "China", destinationCity: "Chicago, IL", destinationCountry: "United States",
      cargoDescription: "Sample data — 18 pallets of LED lighting fixtures", pieces: 18, weightLbs: 14200,
      bookingDate: at(16, 9), estimatedDelivery: new Date(Date.now() + 12 * day), status: "IN_TRANSIT",
      internalNotes: "Sample shipment created by scripts/sample-shipment.ts for local preview.",
      events: { create: events.map(([status, location, description, occurredAt]) => ({ status: status as never, location, description, occurredAt, createdById: desk.id })) },
    },
  });
  console.log(`\nSample shipment created (local database only).\n`);
  console.log(`  Tracking code:   ${shipment.trackingRef}`);
  console.log(`  Public tracking: ${process.env.APP_URL || "http://localhost:3000"}/track?ref=${shipment.trackingRef}`);
  console.log(`  Customer login:  ${email}  /  ${password}\n`);
}

main().finally(() => db.$disconnect());

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCustomer } from "@/lib/auth";
import { ref } from "@/lib/refs";
import { audit } from "@/lib/audit";
import { notifyStaff } from "@/lib/notify";
import { bookingSchema, fieldErrors, formObject } from "@/lib/validation";
import { rateLimit } from "@/lib/security";
import { paymentsEnabled, stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import type { FormState } from "@/components/ui/Form";

async function ctx() {
  const { user, customer } = await requireCustomer();
  return { user, customer, actor: { id: user.id, role: user.role } };
}

async function limited(userId: string, action: string, n = 20) {
  return !(await rateLimit(`portal:${action}:${userId}`, n, 3600));
}

export async function createBooking(_: FormState, fd: FormData): Promise<FormState> {
  const { user, customer, actor } = await ctx();
  if (await limited(user.id, "booking")) return { message: "Too many requests. Please try again later." };
  const parsed = bookingSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const { quotationId, ...d } = parsed.data;
  if (quotationId) {
    const q = await db.quotation.findFirst({ where: { id: quotationId, customerId: customer.id, status: "ACCEPTED" }, include: { booking: true } });
    if (!q || q.booking) return { message: "That quotation cannot be booked." };
  }
  const b = await db.booking.create({ data: { ...d, quotationId: quotationId || undefined, reference: ref.booking(), customerId: customer.id } });
  await audit(actor, "booking.create", "Booking", b.id, { reference: b.reference });
  await notifyStaff(["SHIPPING_OFFICER", "OPERATIONS_MANAGER"], "New booking request", `${b.reference} from account ${customer.accountNumber}`, `/admin/bookings`);
  redirect(`/portal/bookings?created=${b.reference}`);
}

export async function respondToQuote(choice: string, fd: FormData) {
  const { customer, actor } = await ctx();
  const id = String(fd.get("id"));
  if (choice !== "accept" && choice !== "decline") return;
  const decision = choice === "accept" ? "ACCEPTED" : "DECLINED";
  const q = await db.quotation.findFirst({ where: { id, customerId: customer.id, status: "QUOTED" } });
  if (!q) return;
  if (q.validUntil && q.validUntil < new Date()) {
    await db.quotation.update({ where: { id }, data: { status: "EXPIRED" } });
  } else {
    await db.quotation.update({ where: { id }, data: { status: decision } });
    await audit(actor, `quote.${decision.toLowerCase()}`, "Quotation", id);
    await notifyStaff(["SHIPPING_OFFICER", "OPERATIONS_MANAGER", "FINANCE_OFFICER"], `Quotation ${decision.toLowerCase()}`, `${q.reference} was ${decision.toLowerCase()} by the client`, `/admin/quotes/${id}`);
  }
  revalidatePath("/portal/quotes");
  if (decision === "ACCEPTED") redirect(`/portal/bookings/new?quote=${id}`);
}

const reservationSchema = z.object({
  storageType: z.enum(["DOCUMENT_VAULT", "SAFE_DEPOSIT", "SECURE_CAGE", "PALLET_BAY", "CLIMATE_ROOM"]),
  startDate: z.string().min(1, "Required").transform((v) => new Date(v)),
  endDate: z.string().optional().transform((v) => (v ? new Date(v) : undefined)),
  description: z.string().trim().min(5, "Describe the goods").max(2000),
});

export async function requestReservation(_: FormState, fd: FormData): Promise<FormState> {
  const { user, customer, actor } = await ctx();
  if (await limited(user.id, "reservation", 10)) return { message: "Too many requests. Please try again later." };
  const parsed = reservationSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  if (parsed.data.endDate && parsed.data.endDate < parsed.data.startDate) return { message: "End date must be after the start date.", errors: { endDate: "Must be after start" } };
  const r = await db.storageReservation.create({ data: { ...parsed.data, reference: ref.reservation(), customerId: customer.id } });
  await db.vaultActivity.create({ data: { customerId: customer.id, action: "RESERVATION_REQUESTED", detail: `${r.reference} requested`, actorId: user.id } });
  await audit(actor, "reservation.request", "StorageReservation", r.id);
  await notifyStaff(["VAULT_MANAGER", "OPERATIONS_MANAGER"], "New storage reservation request", r.reference, "/admin/vault/reservations");
  redirect(`/portal/vault?requested=${r.reference}`);
}

const accessSchema = z.object({
  inventoryId: z.string().optional(),
  requestedFor: z.string().min(1, "Required").transform((v) => new Date(v)).refine((d) => d > new Date(), "Choose a future date and time"),
  purpose: z.string().trim().min(3).max(1000),
  visitorName: z.string().trim().min(2, "Enter the visitor's full legal name").max(120),
  visitorIdType: z.enum(["Driver's license", "US passport", "Foreign passport", "State ID card"]),
});

export async function requestAccess(_: FormState, fd: FormData): Promise<FormState> {
  const { user, customer, actor } = await ctx();
  if (await limited(user.id, "access", 10)) return { message: "Too many requests. Please try again later." };
  const parsed = accessSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  let locationId: string | undefined;
  if (parsed.data.inventoryId) {
    const item = await db.vaultInventory.findFirst({ where: { id: parsed.data.inventoryId, customerId: customer.id, status: "IN_STORAGE" } });
    if (!item) return { message: "Select one of your stored items." };
    locationId = item.locationId;
  }
  const a = await db.accessRequest.create({ data: { ...parsed.data, inventoryId: parsed.data.inventoryId || undefined, locationId, reference: ref.access(), customerId: customer.id } });
  await db.vaultActivity.create({ data: { customerId: customer.id, inventoryId: a.inventoryId, action: "ACCESS_REQUESTED", detail: `${a.reference} for ${a.visitorName}`, actorId: user.id } });
  await audit(actor, "access.request", "AccessRequest", a.id);
  await notifyStaff(["VAULT_MANAGER"], "New vault access request", `${a.reference} — ${a.visitorName}`, "/admin/vault/access");
  redirect(`/portal/vault?access=${a.reference}`);
}

export async function cancelAccess(fd: FormData) {
  const { customer, actor } = await ctx();
  const id = String(fd.get("id"));
  const r = await db.accessRequest.updateMany({ where: { id, customerId: customer.id, status: { in: ["REQUESTED", "APPROVED"] } }, data: { status: "CANCELLED" } });
  if (r.count) await audit(actor, "access.cancel", "AccessRequest", id);
  revalidatePath("/portal/vault");
}

const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(200),
  category: z.enum(["Shipment", "Booking", "Invoice & payment", "Vault & storage", "Documents", "Account", "Other"]),
  message: z.string().trim().min(10, "Please add a little more detail").max(5000),
});

export async function createTicket(_: FormState, fd: FormData): Promise<FormState> {
  const { user, customer, actor } = await ctx();
  if (await limited(user.id, "ticket", 10)) return { message: "Too many requests. Please try again later." };
  const parsed = ticketSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const t = await db.supportTicket.create({
    data: { reference: ref.ticket(), customerId: customer.id, subject: parsed.data.subject, category: parsed.data.category, messages: { create: { authorId: user.id, body: parsed.data.message } } },
  });
  await audit(actor, "ticket.create", "SupportTicket", t.id);
  await notifyStaff(["CUSTOMER_SUPPORT"], "New support ticket", `${t.reference}: ${t.subject}`, `/admin/support/${t.id}`);
  redirect(`/portal/support/${t.id}`);
}

export async function replyTicket(fd: FormData) {
  const { user, customer } = await ctx();
  const id = String(fd.get("id"));
  const body = String(fd.get("body") ?? "").trim().slice(0, 5000);
  if (!body || (await limited(user.id, "reply", 60))) return;
  const t = await db.supportTicket.findFirst({ where: { id, customerId: customer.id, status: { not: "CLOSED" } } });
  if (!t) return;
  await db.$transaction([
    db.ticketMessage.create({ data: { ticketId: id, authorId: user.id, body } }),
    db.supportTicket.update({ where: { id }, data: { status: "OPEN" } }),
  ]);
  await notifyStaff(["CUSTOMER_SUPPORT"], "Customer replied", `${t.reference}: ${t.subject}`, `/admin/support/${id}`);
  revalidatePath(`/portal/support/${id}`);
}

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(40).optional(),
  companyName: z.string().trim().max(120).optional(),
  addressLine1: z.string().trim().max(120).optional(),
  addressLine2: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(40).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().max(60).optional(),
});

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const { user, customer, actor } = await ctx();
  const parsed = profileSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const { name, phone, ...c } = parsed.data;
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { name, phone: phone ?? null } }),
    db.customer.update({ where: { id: customer.id }, data: { ...c, country: c.country ?? "US" } }),
  ]);
  await audit(actor, "profile.update", "Customer", customer.id);
  revalidatePath("/portal/profile");
  return { ok: true, message: "Profile saved." };
}

export async function markAllRead() {
  const { user } = await ctx();
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/portal", "layout");
}

export async function payInvoice(fd: FormData) {
  const { customer, actor, user } = await ctx();
  const id = String(fd.get("id"));
  const inv = await db.invoice.findFirst({ where: { id, customerId: customer.id, status: "ISSUED" }, include: { lines: true } });
  if (!inv || !paymentsEnabled()) redirect(`/portal/invoices/${id}`);
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: inv.id,
    metadata: { invoiceId: inv.id, invoiceNumber: inv.number },
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: inv.totalCents, product_data: { name: `Invoice ${inv.number}` } } }],
    success_url: `${env.appUrl}/portal/invoices/${inv.id}?paid=1`,
    cancel_url: `${env.appUrl}/portal/invoices/${inv.id}`,
  });
  await db.payment.create({ data: { invoiceId: inv.id, providerRef: session.id, amountCents: inv.totalCents, status: "PENDING" } });
  await audit(actor, "invoice.checkout", "Invoice", inv.id);
  redirect(session.url!);
}

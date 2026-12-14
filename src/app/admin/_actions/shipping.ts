"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ShipmentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { staffActor } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { ref } from "@/lib/refs";
import { notifyCustomer } from "@/lib/notify";
import { STATUS_LABEL } from "@/lib/format";
import { DOC_TYPES, putObject, validateUpload } from "@/lib/storage";
import { securityEvent } from "@/lib/security";
import { fieldErrors, formObject, METHODS } from "@/lib/validation";
import type { FormState } from "@/components/ui/Form";
import { cents, opt, optDate, s } from "./util";

const STATUSES = Object.keys(STATUS_LABEL) as [ShipmentStatus, ...ShipmentStatus[]];

const shipmentSchema = z.object({
  customerId: z.string().min(1, "Select a customer"),
  method: z.enum(METHODS),
  originCity: z.string().trim().min(1).max(100), originCountry: z.string().trim().min(1).max(60),
  destinationCity: z.string().trim().min(1).max(100), destinationCountry: z.string().trim().min(1).max(60),
  cargoDescription: z.string().trim().min(1).max(2000),
  pieces: z.coerce.number().int().min(1).max(100000),
  weightLbs: z.coerce.number().min(0).optional(),
  estimatedDelivery: z.string().optional().transform((v) => (v ? new Date(v) : undefined)),
  internalNotes: z.string().max(4000).optional(),
  bookingId: z.string().optional(),
});

export async function createShipment(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("shipments.manage");
  const parsed = shipmentSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const { bookingId, ...d } = parsed.data;
  if (bookingId) {
    const b = await db.booking.findUnique({ where: { id: bookingId }, include: { shipment: true } });
    if (!b || b.shipment || b.customerId !== d.customerId) return { message: "Booking is not valid for this customer or already has a shipment." };
  }
  const shipment = await db.$transaction(async (tx) => {
    const sh = await tx.shipment.create({ data: { ...d, bookingId: bookingId || undefined, trackingRef: ref.tracking(), status: "BOOKING_RECEIVED" } });
    await tx.trackingEvent.create({ data: { shipmentId: sh.id, status: "BOOKING_RECEIVED", location: `${d.originCity}, ${d.originCountry}`, description: "Booking received and tracking reference assigned.", occurredAt: new Date(), createdById: actor.id } });
    if (bookingId) await tx.booking.update({ where: { id: bookingId }, data: { status: "CONFIRMED" } });
    return sh;
  });
  await audit(actor, "shipment.create", "Shipment", shipment.id, { trackingRef: shipment.trackingRef, bookingId });
  await notifyCustomer(d.customerId, "Shipment created", `Your shipment ${shipment.trackingRef} (${d.originCity} → ${d.destinationCity}) has a tracking reference.`, `/portal/shipments/${shipment.trackingRef}`);
  redirect(`/admin/shipments/${shipment.id}`);
}

export async function updateShipment(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("shipments.manage");
  const id = s(fd, "id");
  const parsed = shipmentSchema.omit({ customerId: true, bookingId: true }).safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const before = await db.shipment.findUnique({ where: { id } });
  if (!before) return { message: "Shipment not found." };
  await db.shipment.update({ where: { id }, data: parsed.data });
  const changed = Object.keys(parsed.data).filter((k) => String((before as Record<string, unknown>)[k] ?? "") !== String((parsed.data as Record<string, unknown>)[k] ?? ""));
  await audit(actor, "shipment.update", "Shipment", id, { changed });
  revalidatePath(`/admin/shipments/${id}`);
  return { ok: true, message: "Shipment updated." };
}

const eventSchema = z.object({
  status: z.enum(STATUSES),
  location: z.string().trim().min(2, "Where did this happen?").max(160),
  description: z.string().trim().max(1000).default(""),
  occurredAt: z.string().min(1).transform((v) => new Date(v)).refine((d) => !isNaN(d.getTime()) && d.getTime() <= Date.now() + 5 * 60_000, "Milestones cannot be in the future"),
});

/** Records a real operational milestone. Tracking only ever reflects these entries. */
export async function addTrackingEvent(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("tracking.update");
  const id = s(fd, "shipmentId");
  const parsed = eventSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const sh = await db.shipment.findUnique({ where: { id } });
  if (!sh) return { message: "Shipment not found." };
  const e = parsed.data;
  await db.$transaction([
    db.trackingEvent.create({ data: { ...e, shipmentId: id, createdById: actor.id } }),
    db.shipment.update({ where: { id }, data: { status: e.status, deliveredAt: e.status === "DELIVERED" ? e.occurredAt : sh.deliveredAt } }),
  ]);
  await audit(actor, "tracking.event", "Shipment", id, { status: e.status, location: e.location, from: sh.status });
  await notifyCustomer(sh.customerId, `Shipment ${sh.trackingRef}: ${STATUS_LABEL[e.status]}`, `${STATUS_LABEL[e.status]} — ${e.location}${e.description ? `. ${e.description}` : ""}`, `/portal/shipments/${sh.trackingRef}`);
  revalidatePath(`/admin/shipments/${id}`);
  return { ok: true, message: `Milestone “${STATUS_LABEL[e.status]}” recorded and the customer notified.` };
}

export async function deleteTrackingEvent(fd: FormData) {
  const actor = await staffActor("shipments.manage");
  const ev = await db.trackingEvent.findUnique({ where: { id: s(fd, "id") } });
  if (!ev) return;
  await db.trackingEvent.delete({ where: { id: ev.id } });
  const latest = await db.trackingEvent.findFirst({ where: { shipmentId: ev.shipmentId }, orderBy: { occurredAt: "desc" } });
  await db.shipment.update({ where: { id: ev.shipmentId }, data: { status: latest?.status ?? "BOOKING_RECEIVED", deliveredAt: latest?.status === "DELIVERED" ? latest.occurredAt : null } });
  await audit(actor, "tracking.event.delete", "Shipment", ev.shipmentId, { removed: { status: ev.status, location: ev.location, occurredAt: ev.occurredAt.toISOString() }, reason: s(fd, "reason") });
  revalidatePath(`/admin/shipments/${ev.shipmentId}`);
}

export async function uploadDocument(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("documents.manage");
  const file = fd.get("file") as File | null;
  const v = await validateUpload(file as File, DOC_TYPES, 20 * 1024 * 1024);
  if ("error" in v) {
    await securityEvent("UPLOAD_REJECTED", "LOW", { userId: actor.id, metadata: { name: file?.name, size: file?.size, reason: v.error } });
    return { message: v.error };
  }
  const shipmentId = opt(fd, "shipmentId"), inventoryId = opt(fd, "inventoryId");
  let customerId = opt(fd, "customerId");
  if (shipmentId) customerId = (await db.shipment.findUnique({ where: { id: shipmentId } }))?.customerId;
  if (inventoryId) customerId = (await db.vaultInventory.findUnique({ where: { id: inventoryId } }))?.customerId;
  const kind = s(fd, "kind") as never;
  const title = s(fd, "title") || (file as File).name;
  const key = await putObject("documents", v.ext, v.buf, v.mime);
  const doc = await db.document.create({
    data: { kind, title: title.slice(0, 200), storageKey: key, fileName: (file as File).name.slice(0, 200), mimeType: v.mime, sizeBytes: v.buf.length, sha256: v.sha, customerId, shipmentId, inventoryId, visibleToCustomer: fd.get("visible") === "on", uploadedById: actor.id },
  });
  await audit(actor, "document.upload", "Document", doc.id, { sha256: v.sha, shipmentId, inventoryId });
  if (customerId && doc.visibleToCustomer) await notifyCustomer(customerId, "New document available", title, "/portal/documents");
  revalidatePath(shipmentId ? `/admin/shipments/${shipmentId}` : "/admin/vault");
  return { ok: true, message: "Document uploaded." };
}

export async function respondQuote(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("quotes.manage");
  const id = s(fd, "id");
  const status = s(fd, "status") as "REVIEWING" | "QUOTED" | "DECLINED";
  const amount = cents(fd, "amount");
  const validUntil = optDate(fd, "validUntil");
  if (status === "QUOTED" && (amount == null || !validUntil)) return { message: "Enter an amount and validity date to send a quotation." };
  const q = await db.quotation.update({ where: { id }, data: { status, quotedAmountCents: amount, validUntil, responseNote: opt(fd, "responseNote") ?? null } });
  await audit(actor, `quote.${status.toLowerCase()}`, "Quotation", id, { amount });
  if (status === "QUOTED") {
    if (q.customerId) await notifyCustomer(q.customerId, `Quotation ${q.reference} ready`, `Your quotation for ${q.originCity} → ${q.destinationCity} is ready to review.`, "/portal/quotes");
    else {
      const { sendMail } = await import("@/lib/mail");
      const { env } = await import("@/lib/env");
      await sendMail({ to: q.contactEmail, subject: `Your quotation ${q.reference}`, text: `Hello ${q.contactName},\n\nYour quotation ${q.reference} for ${q.originCity} → ${q.destinationCity} is ready. Create an account with this email address to review and accept it: ${env.appUrl}/register` }).catch(() => undefined);
    }
  }
  revalidatePath(`/admin/quotes/${id}`);
  return { ok: true, message: "Quotation updated." };
}

export async function setBookingStatus(status: "CANCELLED" | "COMPLETED", fd: FormData) {
  const actor = await staffActor("bookings.manage");
  if (status !== "CANCELLED" && status !== "COMPLETED") return;
  const id = s(fd, "id");
  const b = await db.booking.update({ where: { id }, data: { status } });
  await audit(actor, `booking.${status.toLowerCase()}`, "Booking", id);
  await notifyCustomer(b.customerId, `Booking ${b.reference} ${status.toLowerCase()}`, `Your booking ${b.reference} is now ${status.toLowerCase()}.`, "/portal/bookings");
  revalidatePath("/admin/bookings");
}

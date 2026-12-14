"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { staffActor } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { ref } from "@/lib/refs";
import { notifyCustomer } from "@/lib/notify";
import type { FormState } from "@/components/ui/Form";
import { cents, opt, optDate, s } from "./util";

export async function createInvoice(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("invoices.manage");
  const customerId = s(fd, "customerId");
  if (!customerId) return { message: "Select a customer." };
  const kind = (s(fd, "kind") || "SHIPPING") as "SHIPPING" | "STORAGE" | "OTHER";
  const lines: { description: string; quantity: number; unitCents: number; totalCents: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const description = s(fd, `line${i}_desc`);
    if (!description) continue;
    const quantity = Number(s(fd, `line${i}_qty`) || "1");
    const unit = cents(fd, `line${i}_unit`);
    if (!Number.isFinite(quantity) || quantity <= 0 || unit == null) return { message: `Line ${i + 1}: enter a valid quantity and unit price.` };
    lines.push({ description: description.slice(0, 300), quantity, unitCents: unit, totalCents: Math.round(quantity * unit) });
  }
  if (!lines.length) return { message: "Add at least one line item." };
  const subtotal = lines.reduce((a, l) => a + l.totalCents, 0);
  const taxRate = Number(s(fd, "taxRate") || "0");
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 30) return { message: "Tax rate must be between 0 and 30%." };
  const tax = Math.round((subtotal * taxRate) / 100);
  const shipmentId = opt(fd, "shipmentId"), reservationId = opt(fd, "reservationId");
  if (shipmentId && !(await db.shipment.findFirst({ where: { id: shipmentId, customerId } }))) return { message: "Shipment does not belong to this customer." };
  if (reservationId && !(await db.storageReservation.findFirst({ where: { id: reservationId, customerId } }))) return { message: "Reservation does not belong to this customer." };
  const inv = await db.invoice.create({
    data: { number: ref.invoice(), customerId, kind, shipmentId, reservationId, subtotalCents: subtotal, taxCents: tax, totalCents: subtotal + tax, dueAt: optDate(fd, "dueAt"), notes: opt(fd, "notes"), lines: { create: lines } },
  });
  await audit(actor, "invoice.create", "Invoice", inv.id, { number: inv.number, total: inv.totalCents });
  redirect(`/admin/invoices/${inv.id}`);
}

export async function setInvoiceStatus(to: "ISSUED" | "VOID", fd: FormData) {
  const actor = await staffActor("invoices.manage");
  if (to !== "ISSUED" && to !== "VOID") return;
  const id = s(fd, "id");
  const inv = await db.invoice.findUnique({ where: { id } });
  if (!inv) return;
  if (to === "ISSUED" && inv.status === "DRAFT") {
    await db.invoice.update({ where: { id }, data: { status: "ISSUED", issuedAt: new Date(), dueAt: inv.dueAt ?? new Date(Date.now() + 30 * 864e5) } });
    await notifyCustomer(inv.customerId, `Invoice ${inv.number} issued`, `A new invoice is available in your account.`, `/portal/invoices/${id}`);
  } else if (to === "VOID" && inv.status !== "PAID") {
    await db.invoice.update({ where: { id }, data: { status: "VOID" } });
  } else return;
  await audit(actor, `invoice.${to.toLowerCase()}`, "Invoice", id, { from: inv.status, reason: opt(fd, "reason") });
  revalidatePath(`/admin/invoices/${id}`);
}

/** Records a payment received outside the online processor (e.g. ACH/wire). Requires a bank reference. */
export async function recordOfflinePayment(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("invoices.manage");
  const id = s(fd, "id"), reference = s(fd, "reference");
  const inv = await db.invoice.findUnique({ where: { id } });
  if (!inv || inv.status !== "ISSUED") return { message: "Only issued invoices can be marked as paid." };
  if (reference.length < 4) return { message: "Enter the bank or transaction reference." };
  await db.$transaction([
    db.payment.create({ data: { invoiceId: id, provider: s(fd, "method") || "bank-transfer", providerRef: `offline:${inv.number}:${reference}`.slice(0, 190), amountCents: inv.totalCents, status: "SUCCEEDED" } }),
    db.invoice.update({ where: { id }, data: { status: "PAID", paidAt: new Date() } }),
  ]);
  await audit(actor, "invoice.paid.offline", "Invoice", id, { reference, method: s(fd, "method") });
  await notifyCustomer(inv.customerId, "Payment received", `Invoice ${inv.number} is marked as paid.`, `/portal/invoices/${id}`);
  revalidatePath(`/admin/invoices/${id}`);
  return { ok: true, message: "Payment recorded." };
}

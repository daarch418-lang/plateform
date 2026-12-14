"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { staffActor } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { ref } from "@/lib/refs";
import { notifyCustomer } from "@/lib/notify";
import type { FormState } from "@/components/ui/Form";
import { cents, opt, s } from "./util";

const TYPES = ["DOCUMENT_VAULT", "SAFE_DEPOSIT", "SECURE_CAGE", "PALLET_BAY", "CLIMATE_ROOM"];

export async function saveLocation(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("vault.manage");
  const code = s(fd, "code").toUpperCase(), name = s(fd, "name"), facility = s(fd, "facility"), type = s(fd, "type");
  if (!/^[A-Z0-9-]{2,20}$/.test(code) || !name || !facility || !TYPES.includes(type)) return { message: "Code (A–Z, 0–9, -), name, facility and type are required." };
  const capacity = Math.max(1, Number(s(fd, "capacity") || "1"));
  const loc = await db.vaultLocation.upsert({
    where: { code }, create: { code, name, facility, zone: opt(fd, "zone"), type: type as never, capacity, notes: opt(fd, "notes") },
    update: { name, facility, zone: opt(fd, "zone"), type: type as never, capacity, notes: opt(fd, "notes"), active: fd.get("active") !== "off" },
  });
  await audit(actor, "vault.location.save", "VaultLocation", loc.id, { code });
  revalidatePath("/admin/vault");
  return { ok: true, message: `Location ${code} saved.` };
}

export async function addInventory(_: FormState, fd: FormData): Promise<FormState> {
  const actor = await staffActor("vault.manage");
  const customerId = s(fd, "customerId"), locationId = s(fd, "locationId"), description = s(fd, "description"), category = s(fd, "category");
  if (!customerId || !locationId || !description || !category) return { message: "Customer, location, description and category are required." };
  const loc = await db.vaultLocation.findUnique({ where: { id: locationId } });
  if (!loc?.active) return { message: "Choose an active location." };
  const item = await db.vaultInventory.create({
    data: { reference: ref.inventory(), customerId, locationId, description: description.slice(0, 300), category: category.slice(0, 80), quantity: Math.max(1, Number(s(fd, "quantity") || "1")), declaredValueCents: cents(fd, "declaredValue"), status: "IN_STORAGE", intakeAt: new Date(), notes: opt(fd, "notes") },
  });
  await db.vaultActivity.create({ data: { customerId, inventoryId: item.id, locationId, action: "INTAKE", detail: `${item.reference} received into ${loc.code}`, actorId: actor.id } });
  await audit(actor, "vault.intake", "VaultInventory", item.id, { location: loc.code });
  await notifyCustomer(customerId, "Item received into storage", `${item.reference}: ${item.description} is now in storage.`, "/portal/vault");
  revalidatePath("/admin/vault");
  return { ok: true, message: `${item.reference} added.` };
}

export async function moveOrRelease(fd: FormData) {
  const actor = await staffActor("vault.manage");
  const id = s(fd, "id"), op = s(fd, "op");
  const item = await db.vaultInventory.findUnique({ where: { id }, include: { location: true } });
  if (!item || item.status === "RELEASED") return;
  if (op === "release") {
    await db.vaultInventory.update({ where: { id }, data: { status: "RELEASED", releasedAt: new Date() } });
    await db.vaultActivity.create({ data: { customerId: item.customerId, inventoryId: id, locationId: item.locationId, action: "RELEASE", detail: `${item.reference} released from ${item.location.code}${opt(fd, "note") ? ` — ${opt(fd, "note")}` : ""}`, actorId: actor.id } });
    await notifyCustomer(item.customerId, "Item released from storage", `${item.reference} was released.`, "/portal/vault");
  } else if (op === "move") {
    const to = await db.vaultLocation.findUnique({ where: { id: s(fd, "locationId") } });
    if (!to?.active || to.id === item.locationId) return;
    await db.vaultInventory.update({ where: { id }, data: { locationId: to.id } });
    await db.vaultActivity.create({ data: { customerId: item.customerId, inventoryId: id, locationId: to.id, action: "MOVE", detail: `${item.reference} moved ${item.location.code} → ${to.code}`, actorId: actor.id } });
  } else return;
  await audit(actor, `vault.${op}`, "VaultInventory", id);
  revalidatePath("/admin/vault");
}

export async function reviewReservation(status: "APPROVED" | "REJECTED" | "ACTIVE" | "ENDED", fd: FormData) {
  const actor = await staffActor("vault.manage");
  if (!["APPROVED", "REJECTED", "ACTIVE", "ENDED"].includes(status)) return;
  const id = s(fd, "id");
  const r = await db.storageReservation.update({ where: { id }, data: { status, locationId: opt(fd, "locationId"), reviewNote: opt(fd, "note") } });
  await db.vaultActivity.create({ data: { customerId: r.customerId, locationId: r.locationId, action: `RESERVATION_${status}`, detail: `${r.reference} ${status.toLowerCase()}`, actorId: actor.id } });
  await audit(actor, `reservation.${status.toLowerCase()}`, "StorageReservation", id);
  await notifyCustomer(r.customerId, `Storage reservation ${status.toLowerCase()}`, `${r.reference} is now ${status.toLowerCase()}.${r.reviewNote ? ` ${r.reviewNote}` : ""}`, "/portal/vault");
  revalidatePath("/admin/vault/reservations");
}

export async function reviewAccess(status: "APPROVED" | "DENIED" | "COMPLETED", fd: FormData) {
  const actor = await staffActor("vault.manage");
  if (!["APPROVED", "DENIED", "COMPLETED"].includes(status)) return;
  const id = s(fd, "id");
  const a = await db.accessRequest.update({ where: { id }, data: { status, reviewedById: actor.id, reviewNote: opt(fd, "note") } });
  await db.vaultActivity.create({ data: { customerId: a.customerId, inventoryId: a.inventoryId, locationId: a.locationId, action: status === "COMPLETED" ? "VISIT_COMPLETED" : `ACCESS_${status}`, detail: `${a.reference} — ${a.visitorName}${status === "COMPLETED" ? " (ID checked on arrival)" : ""}`, actorId: actor.id } });
  await audit(actor, `access.${status.toLowerCase()}`, "AccessRequest", id);
  await notifyCustomer(a.customerId, `Vault access ${status.toLowerCase()}`, `${a.reference} for ${a.visitorName} is ${status.toLowerCase()}.${a.reviewNote ? ` ${a.reviewNote}` : ""}`, "/portal/vault");
  revalidatePath("/admin/vault/access");
}

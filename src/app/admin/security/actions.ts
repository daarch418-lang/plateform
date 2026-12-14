"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { staffActor } from "@/lib/auth";
import { audit } from "@/lib/audit";

export async function acknowledgeEvent(fd: FormData) {
  const actor = await staffActor("security.view");
  const id = BigInt(String(fd.get("id")));
  await db.securityEventAck.upsert({ where: { eventId: id }, create: { eventId: id, acknowledgedById: actor.id, note: String(fd.get("note") ?? "").slice(0, 500) || null }, update: {} });
  await audit(actor, "security.ack", "SecurityEvent", String(id));
  revalidatePath("/admin/security");
}

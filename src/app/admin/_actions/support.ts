"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { staffActor } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { notifyCustomer } from "@/lib/notify";
import { sendMail } from "@/lib/mail";
import { s } from "./util";

export async function staffReply(fd: FormData) {
  const actor = await staffActor("support.manage");
  const id = s(fd, "id"), body = s(fd, "body").slice(0, 5000), internal = fd.get("internal") === "on";
  const status = (s(fd, "status") || (internal ? "" : "PENDING_CUSTOMER")) as never;
  const t = await db.supportTicket.findUnique({ where: { id } });
  if (!t) return;
  if (body) await db.ticketMessage.create({ data: { ticketId: id, authorId: actor.id, body, internal } });
  await db.supportTicket.update({ where: { id }, data: { ...(status ? { status } : {}), assignedToId: t.assignedToId ?? actor.id, priority: (s(fd, "priority") || t.priority) as never } });
  await audit(actor, internal ? "ticket.note" : "ticket.reply", "SupportTicket", id, { status });
  if (body && !internal) {
    if (t.customerId) await notifyCustomer(t.customerId, `Reply to ${t.reference}`, t.subject, `/portal/support/${id}`);
    else if (t.contactEmail) await sendMail({ to: t.contactEmail, subject: `Re: ${t.subject} (${t.reference})`, text: body }).catch(() => undefined);
  }
  revalidatePath(`/admin/support/${id}`);
}

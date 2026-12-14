"use server";

import { db } from "@/lib/db";
import { ref } from "@/lib/refs";
import { contactSchema, quoteSchema, fieldErrors, formObject } from "@/lib/validation";
import { guardAction } from "@/lib/security";
import { currentUser } from "@/lib/auth";
import { notifyStaff } from "@/lib/notify";
import { sendMail } from "@/lib/mail";
import type { FormState } from "@/components/ui/Form";

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you — your message has been received." }; // honeypot
  if (!(await guardAction("contact", 5, 3600))) return { message: "Too many messages from your connection. Please try again later." };
  const parsed = contactSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const d = parsed.data;
  const user = await currentUser();
  const t = await db.supportTicket.create({
    data: {
      reference: ref.ticket(), source: "CONTACT_FORM", subject: d.topic, category: d.topic,
      contactName: d.name, contactEmail: d.email, contactPhone: d.phone, customerId: user?.customer?.id,
      messages: { create: { body: `${d.message}${d.company ? `\n\nCompany: ${d.company}` : ""}`, authorId: user?.id } },
    },
  });
  await notifyStaff(["CUSTOMER_SUPPORT", "OPERATIONS_MANAGER"], "New contact enquiry", `${t.reference} — ${d.topic} from ${d.name}`, `/admin/support/${t.id}`);
  await sendMail({ to: d.email, subject: `We received your message (${t.reference})`, text: `Hello ${d.name},\n\nThank you for contacting us. Your reference is ${t.reference}. A member of our team will reply by email.\n` }).catch(() => undefined);
  return { ok: true, message: `Thank you — your message has been received. Reference ${t.reference}.` };
}

export async function submitQuote(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.get("website")) return { ok: true, message: "Thank you — your request has been received." };
  if (!(await guardAction("quote", 8, 3600))) return { message: "Too many requests from your connection. Please try again later." };
  const parsed = quoteSchema.safeParse(formObject(fd));
  if (!parsed.success) return { message: "Please correct the highlighted fields.", errors: fieldErrors(parsed.error) };
  const user = await currentUser();
  const q = await db.quotation.create({ data: { ...parsed.data, reference: ref.quote(), customerId: user?.customer?.id } });
  await notifyStaff(["SHIPPING_OFFICER", "OPERATIONS_MANAGER"], "New quotation request", `${q.reference}: ${q.originCity} → ${q.destinationCity}`, `/admin/quotes/${q.id}`);
  await sendMail({ to: q.contactEmail, subject: `Quotation request received (${q.reference})`, text: `Hello ${q.contactName},\n\nWe have received your quotation request ${q.reference} (${q.originCity} → ${q.destinationCity}). We will reply with a written quotation.\n` }).catch(() => undefined);
  return { ok: true, message: `Request received. Your reference is ${q.reference}. We will reply by email with a written quotation.` };
}

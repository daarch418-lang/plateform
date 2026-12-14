"use client";
import { useActionState } from "react";
import { createTicket } from "../../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

const CATS = ["Shipment", "Booking", "Invoice & payment", "Vault & storage", "Documents", "Account", "Other"];

export function TicketForm({ subject, category }: { subject?: string; category?: string }) {
  const [state, action] = useActionState<FormState, FormData>(createTicket, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-6 bg-white border border-ink/10 p-6 sm:p-8">
      <FormMessage state={state} />
      <Field label="Subject" name="subject" error={e.subject}><input id="subject" name="subject" defaultValue={subject} className="input" required /></Field>
      <Field label="Category" name="category"><select id="category" name="category" defaultValue={CATS.includes(category ?? "") ? category : "Other"} className="input">{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Message" name="message" error={e.message}><textarea id="message" name="message" rows={7} className="input" required /></Field>
      <div><Submit className="btn-dark" pendingText="Sending…">Submit request</Submit></div>
    </form>
  );
}

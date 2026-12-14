"use client";
import { useActionState } from "react";
import { submitContact } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function ContactForm() {
  const [state, action] = useActionState<FormState, FormData>(submitContact, undefined);
  const e = state?.errors ?? {};
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <Field label="Full name" name="name" error={e.name}><input id="name" name="name" className="input" autoComplete="name" required /></Field>
      <Field label="Email" name="email" error={e.email}><input id="email" name="email" type="email" className="input" autoComplete="email" required /></Field>
      <Field label="Phone (optional)" name="phone"><input id="phone" name="phone" type="tel" className="input" autoComplete="tel" /></Field>
      <Field label="Company (optional)" name="company"><input id="company" name="company" className="input" autoComplete="organization" /></Field>
      <div className="sm:col-span-2">
        <Field label="Topic" name="topic" error={e.topic}>
          <select id="topic" name="topic" className="input">
            {["Shipping enquiry", "Vault & storage", "Existing shipment", "Billing", "Other"].map((t) => <option key={t}>{t}</option>)}
          </select>
        </Field>
      </div>
      <div className="sm:col-span-2"><Field label="Message" name="message" error={e.message}><textarea id="message" name="message" className="input" rows={6} required /></Field></div>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
        <Submit className="btn-dark" pendingText="Sending…">Send message</Submit>
        <p className="text-[12px] text-mute">We use your details only to reply to this enquiry.</p>
      </div>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { updateProfile } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

type P = { name: string; email: string; phone: string; companyName: string; addressLine1: string; addressLine2: string; city: string; state: string; postalCode: string; country: string };

export function ProfileForm({ p }: { p: P }) {
  const [state, action] = useActionState<FormState, FormData>(updateProfile, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2 bg-white border border-ink/10 p-6 sm:p-8">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <Field label="Full name" name="name" error={e.name}><input id="name" name="name" defaultValue={p.name} className="input" required /></Field>
      <Field label="Email" name="email" hint="Contact support to change your sign-in email."><input id="email" value={p.email} className="input bg-paper-grey" disabled /></Field>
      <Field label="Phone" name="phone"><input id="phone" name="phone" defaultValue={p.phone} className="input" /></Field>
      <Field label="Company" name="companyName"><input id="companyName" name="companyName" defaultValue={p.companyName} className="input" /></Field>
      <div className="sm:col-span-2"><Field label="Address line 1" name="addressLine1"><input id="addressLine1" name="addressLine1" defaultValue={p.addressLine1} className="input" autoComplete="address-line1" /></Field></div>
      <div className="sm:col-span-2"><Field label="Address line 2" name="addressLine2"><input id="addressLine2" name="addressLine2" defaultValue={p.addressLine2} className="input" autoComplete="address-line2" /></Field></div>
      <Field label="City" name="city"><input id="city" name="city" defaultValue={p.city} className="input" /></Field>
      <Field label="State" name="state"><input id="state" name="state" defaultValue={p.state} className="input" /></Field>
      <Field label="ZIP code" name="postalCode"><input id="postalCode" name="postalCode" defaultValue={p.postalCode} className="input" /></Field>
      <Field label="Country" name="country"><input id="country" name="country" defaultValue={p.country} className="input" /></Field>
      <div className="sm:col-span-2"><Submit pendingText="Saving…">Save profile</Submit></div>
    </form>
  );
}

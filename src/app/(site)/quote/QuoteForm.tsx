"use client";
import { useActionState } from "react";
import { submitQuote } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function QuoteForm({ defaults }: { defaults: { name?: string; email?: string; phone?: string; company?: string; method?: string; service?: string } }) {
  const [state, action] = useActionState<FormState, FormData>(submitQuote, undefined);
  const e = state?.errors ?? {};
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-10" noValidate>
      <FormMessage state={state} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {defaults.service && <input type="hidden" name="serviceSlug" value={defaults.service} />}
      <fieldset className="grid gap-6 sm:grid-cols-2">
        <legend className="eyebrow mb-6">Your details</legend>
        <Field label="Full name" name="contactName" error={e.contactName}><input id="contactName" name="contactName" defaultValue={defaults.name} className="input" required /></Field>
        <Field label="Email" name="contactEmail" error={e.contactEmail}><input id="contactEmail" name="contactEmail" type="email" defaultValue={defaults.email} className="input" required /></Field>
        <Field label="Phone (optional)" name="contactPhone"><input id="contactPhone" name="contactPhone" type="tel" defaultValue={defaults.phone} className="input" /></Field>
        <Field label="Company (optional)" name="companyName"><input id="companyName" name="companyName" defaultValue={defaults.company} className="input" /></Field>
      </fieldset>
      <fieldset className="grid gap-6 sm:grid-cols-2">
        <legend className="eyebrow mb-6">Shipment</legend>
        <div className="sm:col-span-2">
          <Field label="Transport mode" name="method" error={e.method}>
            <select id="method" name="method" defaultValue={defaults.method ?? "SEA"} className="input">
              <option value="SEA">Sea freight</option><option value="AIR">Air freight</option><option value="ROAD">Road transportation</option><option value="EXPRESS">Express</option>
            </select>
          </Field>
        </div>
        <Field label="Origin city" name="originCity" error={e.originCity}><input id="originCity" name="originCity" className="input" required /></Field>
        <Field label="Origin country" name="originCountry" error={e.originCountry}><input id="originCountry" name="originCountry" className="input" defaultValue="United States" required /></Field>
        <Field label="Destination city" name="destinationCity" error={e.destinationCity}><input id="destinationCity" name="destinationCity" className="input" required /></Field>
        <Field label="Destination country" name="destinationCountry" error={e.destinationCountry}><input id="destinationCountry" name="destinationCountry" className="input" required /></Field>
        <div className="sm:col-span-2"><Field label="Cargo description" name="cargoDescription" error={e.cargoDescription} hint="What is it, how is it packed, and is anything hazardous or temperature-sensitive?"><textarea id="cargoDescription" name="cargoDescription" className="input" rows={4} required /></Field></div>
        <Field label="Total weight (lb)" name="weightLbs" error={e.weightLbs}><input id="weightLbs" name="weightLbs" type="number" min="0" step="0.1" className="input" /></Field>
        <Field label="Dimensions / pallet count" name="dimensions" hint="e.g. 4 pallets, 48×40×60 in"><input id="dimensions" name="dimensions" className="input" /></Field>
        <Field label="Cargo ready date" name="readyDate" error={e.readyDate}><input id="readyDate" name="readyDate" type="date" className="input" /></Field>
      </fieldset>
      <Submit className="btn-dark" pendingText="Submitting…">Request quotation</Submit>
    </form>
  );
}

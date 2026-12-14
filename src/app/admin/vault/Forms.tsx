"use client";
import { useActionState } from "react";
import { addInventory, saveLocation } from "../_actions/vault";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function LocationForm() {
  const [state, action] = useActionState<FormState, FormData>(saveLocation, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <Field label="Code" name="code" hint="e.g. NJ1-CAGE-04"><input id="code" name="code" className="input uppercase" required /></Field>
      <Field label="Name" name="name"><input id="name" name="name" className="input" required /></Field>
      <Field label="Facility" name="facility"><input id="facility" name="facility" className="input" required /></Field>
      <Field label="Zone" name="zone"><input id="zone" name="zone" className="input" /></Field>
      <Field label="Type" name="type"><select id="type" name="type" className="input"><option value="PALLET_BAY">Pallet bay</option><option value="SECURE_CAGE">Secure cage</option><option value="SAFE_DEPOSIT">Safe deposit</option><option value="DOCUMENT_VAULT">Document vault</option><option value="CLIMATE_ROOM">Climate room</option></select></Field>
      <Field label="Capacity (units)" name="capacity"><input id="capacity" name="capacity" type="number" min={1} defaultValue={1} className="input" /></Field>
      <div className="sm:col-span-2"><Submit className="btn-outline-dark btn-sm" pendingText="Saving…">Save location</Submit></div>
    </form>
  );
}

export function IntakeForm({ customers, locations }: { customers: { id: string; label: string }[]; locations: { id: string; label: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(addInventory, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <Field label="Customer" name="customerId"><select id="customerId" name="customerId" className="input" required><option value="">Select…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
      <Field label="Location" name="locationId"><select id="locationId" name="locationId" className="input" required><option value="">Select…</option>{locations.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
      <div className="sm:col-span-2"><Field label="Description" name="description"><input id="description" name="description" className="input" required /></Field></div>
      <Field label="Category" name="category"><input id="category" name="category" className="input" placeholder="Documents, electronics, artwork…" required /></Field>
      <Field label="Quantity" name="quantity"><input id="quantity" name="quantity" type="number" min={1} defaultValue={1} className="input" /></Field>
      <Field label="Declared value (USD, as stated by the client)" name="declaredValue"><input id="declaredValue" name="declaredValue" inputMode="decimal" className="input" /></Field>
      <Field label="Condition notes" name="notes"><input id="notes" name="notes" className="input" /></Field>
      <div className="sm:col-span-2"><Submit pendingText="Recording…">Record intake</Submit></div>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { requestReservation } from "../../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function ReserveForm() {
  const [state, action] = useActionState<FormState, FormData>(requestReservation, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2 bg-white border border-ink/10 p-6 sm:p-8">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <div className="sm:col-span-2"><Field label="Type of storage" name="storageType" error={e.storageType}>
        <select id="storageType" name="storageType" className="input">
          <option value="PALLET_BAY">Pallet bay — commercial inventory</option><option value="SECURE_CAGE">Secure cage — high-value goods</option>
          <option value="SAFE_DEPOSIT">Safe deposit box — small valuables</option><option value="DOCUMENT_VAULT">Document vault — original documents</option><option value="CLIMATE_ROOM">Climate-controlled room</option>
        </select></Field></div>
      <Field label="Start date" name="startDate" error={e.startDate}><input id="startDate" name="startDate" type="date" className="input" required /></Field>
      <Field label="End date (optional)" name="endDate" error={e.endDate}><input id="endDate" name="endDate" type="date" className="input" /></Field>
      <div className="sm:col-span-2"><Field label="Description of goods" name="description" error={e.description} hint="Item types, quantity, approximate dimensions and any handling requirements."><textarea id="description" name="description" rows={5} className="input" required /></Field></div>
      <div className="sm:col-span-2"><Submit className="btn-dark" pendingText="Submitting…">Submit reservation request</Submit></div>
    </form>
  );
}

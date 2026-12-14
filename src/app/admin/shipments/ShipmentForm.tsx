"use client";
import { useActionState } from "react";
import { createShipment, updateShipment } from "../_actions/shipping";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

type Init = { id?: string; customerId?: string; bookingId?: string; method?: string; originCity?: string; originCountry?: string; destinationCity?: string; destinationCountry?: string; cargoDescription?: string; pieces?: number; weightLbs?: string; estimatedDelivery?: string; internalNotes?: string };

export function ShipmentForm({ init, customers }: { init: Init; customers?: { id: string; label: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(init.id ? updateShipment : createShipment, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      {init.id && <input type="hidden" name="id" value={init.id} />}
      {init.bookingId && <input type="hidden" name="bookingId" value={init.bookingId} />}
      {customers && (
        <div className="sm:col-span-2"><Field label="Customer" name="customerId" error={e.customerId}>
          <select id="customerId" name="customerId" defaultValue={init.customerId ?? ""} className="input" required disabled={!!init.bookingId}><option value="">Select…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          {init.bookingId && <input type="hidden" name="customerId" value={init.customerId} />}
        </Field></div>
      )}
      <Field label="Transport mode" name="method"><select id="method" name="method" defaultValue={init.method ?? "SEA"} className="input"><option value="SEA">Sea freight</option><option value="AIR">Air freight</option><option value="ROAD">Road</option><option value="EXPRESS">Express</option></select></Field>
      <Field label="Estimated delivery" name="estimatedDelivery"><input id="estimatedDelivery" name="estimatedDelivery" type="date" defaultValue={init.estimatedDelivery} className="input" /></Field>
      <Field label="Origin city" name="originCity" error={e.originCity}><input id="originCity" name="originCity" defaultValue={init.originCity} className="input" required /></Field>
      <Field label="Origin country" name="originCountry" error={e.originCountry}><input id="originCountry" name="originCountry" defaultValue={init.originCountry ?? "United States"} className="input" required /></Field>
      <Field label="Destination city" name="destinationCity" error={e.destinationCity}><input id="destinationCity" name="destinationCity" defaultValue={init.destinationCity} className="input" required /></Field>
      <Field label="Destination country" name="destinationCountry" error={e.destinationCountry}><input id="destinationCountry" name="destinationCountry" defaultValue={init.destinationCountry} className="input" required /></Field>
      <div className="sm:col-span-2"><Field label="Cargo description" name="cargoDescription" error={e.cargoDescription}><textarea id="cargoDescription" name="cargoDescription" defaultValue={init.cargoDescription} rows={3} className="input" required /></Field></div>
      <Field label="Pieces" name="pieces" error={e.pieces}><input id="pieces" name="pieces" type="number" min={1} defaultValue={init.pieces ?? 1} className="input" /></Field>
      <Field label="Weight (lb)" name="weightLbs" error={e.weightLbs}><input id="weightLbs" name="weightLbs" type="number" step="0.01" min={0} defaultValue={init.weightLbs} className="input" /></Field>
      <div className="sm:col-span-2"><Field label="Internal notes (staff only)" name="internalNotes"><textarea id="internalNotes" name="internalNotes" defaultValue={init.internalNotes} rows={3} className="input" /></Field></div>
      <div className="sm:col-span-2"><Submit pendingText="Saving…">{init.id ? "Save changes" : "Create shipment & assign tracking reference"}</Submit></div>
    </form>
  );
}

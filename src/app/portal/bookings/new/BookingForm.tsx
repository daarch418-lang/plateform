"use client";
import { useActionState } from "react";
import { createBooking } from "../../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

type Q = { id: string; reference: string; method: string; origin: string; destination: string; cargo: string; weight?: string } | null;

export function BookingForm({ quote }: { quote: Q }) {
  const [state, action] = useActionState<FormState, FormData>(createBooking, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2 bg-white border border-ink/10 p-6 sm:p-8" noValidate>
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      {quote && <input type="hidden" name="quotationId" value={quote.id} />}
      {quote && <p className="sm:col-span-2 text-[14px] bg-paper-grey px-4 py-3">Booking against accepted quotation <b>{quote.reference}</b>.</p>}
      <Field label="Transport mode" name="method" error={e.method}>
        <select id="method" name="method" defaultValue={quote?.method ?? "SEA"} className="input"><option value="SEA">Sea freight</option><option value="AIR">Air freight</option><option value="ROAD">Road transportation</option><option value="EXPRESS">Express</option></select>
      </Field>
      <Field label="Pickup date" name="pickupDate" error={e.pickupDate}><input id="pickupDate" name="pickupDate" type="date" className="input" required /></Field>
      <Field label="Pickup address" name="originAddress" error={e.originAddress}><textarea id="originAddress" name="originAddress" defaultValue={quote?.origin} rows={3} className="input" required /></Field>
      <Field label="Delivery address" name="destinationAddress" error={e.destinationAddress}><textarea id="destinationAddress" name="destinationAddress" defaultValue={quote?.destination} rows={3} className="input" required /></Field>
      <div className="sm:col-span-2"><Field label="Cargo description" name="cargoDescription" error={e.cargoDescription}><textarea id="cargoDescription" name="cargoDescription" defaultValue={quote?.cargo} rows={3} className="input" required /></Field></div>
      <Field label="Pieces / pallets" name="pieces" error={e.pieces}><input id="pieces" name="pieces" type="number" min={1} defaultValue={1} className="input" required /></Field>
      <Field label="Total weight (lb)" name="weightLbs" error={e.weightLbs}><input id="weightLbs" name="weightLbs" type="number" min={0} step="0.1" defaultValue={quote?.weight} className="input" /></Field>
      <div className="sm:col-span-2"><Field label="Notes (optional)" name="notes" hint="Dock hours, liftgate, contact on site, reference numbers."><textarea id="notes" name="notes" rows={3} className="input" /></Field></div>
      <div className="sm:col-span-2"><Submit className="btn-dark" pendingText="Submitting…">Submit booking</Submit></div>
    </form>
  );
}

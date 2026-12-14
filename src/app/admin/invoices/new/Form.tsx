"use client";
import { useActionState, useState } from "react";
import { createInvoice } from "../../_actions/finance";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

type Opt = { id: string; label: string };

export function InvoiceForm({ customers, shipments, reservations, init }: { customers: Opt[]; shipments: (Opt & { customerId: string })[]; reservations: (Opt & { customerId: string })[]; init: { customerId?: string; shipmentId?: string } }) {
  const [state, action] = useActionState<FormState, FormData>(createInvoice, undefined);
  const [customerId, setCustomerId] = useState(init.customerId ?? "");
  const [n, setN] = useState(3);
  return (
    <form action={action} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <div className="sm:col-span-2"><Field label="Customer" name="customerId"><select id="customerId" name="customerId" value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="input" required><option value="">Select…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field></div>
      <Field label="Invoice type" name="kind"><select id="kind" name="kind" className="input" defaultValue={init.shipmentId ? "SHIPPING" : "SHIPPING"}><option value="SHIPPING">Shipping</option><option value="STORAGE">Storage</option><option value="OTHER">Other</option></select></Field>
      <Field label="Due date" name="dueAt" hint="Defaults to 30 days after issue."><input id="dueAt" name="dueAt" type="date" className="input" /></Field>
      <Field label="Shipment (optional)" name="shipmentId"><select id="shipmentId" name="shipmentId" defaultValue={init.shipmentId ?? ""} className="input"><option value="">—</option>{shipments.filter((s) => s.customerId === customerId).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
      <Field label="Storage reservation (optional)" name="reservationId"><select id="reservationId" name="reservationId" className="input"><option value="">—</option>{reservations.filter((s) => s.customerId === customerId).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
      <fieldset className="sm:col-span-2 space-y-3">
        <legend className="label">Line items</legend>
        {Array.from({ length: n }, (_, i) => (
          <div key={i} className="grid grid-cols-12 gap-2">
            <input name={`line${i}_desc`} placeholder="Description" aria-label={`Line ${i + 1} description`} className="input col-span-12 sm:col-span-7" />
            <input name={`line${i}_qty`} placeholder="Qty" defaultValue="1" aria-label={`Line ${i + 1} quantity`} inputMode="decimal" className="input col-span-4 sm:col-span-2" />
            <input name={`line${i}_unit`} placeholder="Unit $" aria-label={`Line ${i + 1} unit price`} inputMode="decimal" className="input col-span-8 sm:col-span-3" />
          </div>
        ))}
        {n < 10 && <button type="button" onClick={() => setN(n + 1)} className="text-[13px] underline">+ Add line</button>}
      </fieldset>
      <Field label="Sales tax rate (%)" name="taxRate" hint="Apply only where sales tax is due on the service."><input id="taxRate" name="taxRate" inputMode="decimal" defaultValue="0" className="input" /></Field>
      <div className="sm:col-span-2"><Field label="Notes / payment instructions" name="notes"><textarea id="notes" name="notes" rows={3} className="input" /></Field></div>
      <div className="sm:col-span-2"><Submit pendingText="Creating…">Create draft invoice</Submit></div>
    </form>
  );
}

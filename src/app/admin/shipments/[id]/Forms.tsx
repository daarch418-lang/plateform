"use client";
import { useActionState } from "react";
import { addTrackingEvent, uploadDocument } from "../../_actions/shipping";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";
import { STATUS_LABEL } from "@/lib/format";
import { DirectFileInput } from "@/components/ui/DirectFileInput";

function nowLocal() {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function EventForm({ shipmentId, current }: { shipmentId: string; current: string }) {
  const [state, action] = useActionState<FormState, FormData>(addTrackingEvent, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <input type="hidden" name="shipmentId" value={shipmentId} />
      <Field label="New status" name="status"><select id="status" name="status" defaultValue={current} className="input">{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label="Occurred at (your local time)" name="occurredAt" error={e.occurredAt}><input id="occurredAt" name="occurredAt" type="datetime-local" defaultValue={nowLocal()} className="input" required /></Field>
      <div className="sm:col-span-2"><Field label="Location" name="location" error={e.location}><input id="location" name="location" className="input" placeholder="e.g. Port of Savannah, GA" required /></Field></div>
      <div className="sm:col-span-2"><Field label="Details shown to the customer" name="description"><textarea id="description" name="description" rows={2} className="input" placeholder="e.g. Container discharged; awaiting customs release." /></Field></div>
      <p className="sm:col-span-2 text-[12px] text-mute">Record only what has actually happened. The customer is notified by email and in their portal.</p>
      <div className="sm:col-span-2"><Submit pendingText="Recording…">Record milestone</Submit></div>
    </form>
  );
}

export function DocUploadForm({ shipmentId, inventoryId, customerId }: { shipmentId?: string; inventoryId?: string; customerId?: string }) {
  const [state, action] = useActionState<FormState, FormData>(uploadDocument, undefined);
  return (
    <form action={action} className="grid gap-4">
      <FormMessage state={state} />
      {shipmentId && <input type="hidden" name="shipmentId" value={shipmentId} />}
      {inventoryId && <input type="hidden" name="inventoryId" value={inventoryId} />}
      {customerId && <input type="hidden" name="customerId" value={customerId} />}
      <Field label="Document type" name="kind"><select id="kind" name="kind" className="input">
        {["BILL_OF_LADING", "AIR_WAYBILL", "COMMERCIAL_INVOICE", "PACKING_LIST", "CUSTOMS", "PROOF_OF_DELIVERY", "STORAGE_RECEIPT", "CONTRACT", "OTHER"].map((k) => <option key={k} value={k}>{k.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</option>)}
      </select></Field>
      <Field label="Title" name="title"><input id="title" name="title" className="input" /></Field>
      <Field label="File (PDF, PNG, JPG, WebP · max 20 MB)" name="file"><DirectFileInput id="file" name="file" kind="document" accept=".pdf,.png,.jpg,.jpeg,.webp" className="block w-full text-[13px]" required /></Field>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="visible" defaultChecked className="accent-ink" /> Visible to customer</label>
      <div><Submit className="btn-outline-dark btn-sm" pendingText="Uploading…">Upload</Submit></div>
    </form>
  );
}

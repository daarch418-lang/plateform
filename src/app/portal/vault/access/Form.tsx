"use client";
import { useActionState } from "react";
import { requestAccess } from "../../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function AccessForm({ items }: { items: { id: string; label: string }[] }) {
  const [state, action] = useActionState<FormState, FormData>(requestAccess, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2 bg-white border border-ink/10 p-6 sm:p-8">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <div className="sm:col-span-2"><Field label="Stored item (optional)" name="inventoryId"><select id="inventoryId" name="inventoryId" className="input"><option value="">General visit</option>{items.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}</select></Field></div>
      <Field label="Requested date & time" name="requestedFor" error={e.requestedFor}><input id="requestedFor" name="requestedFor" type="datetime-local" className="input" required /></Field>
      <Field label="Purpose" name="purpose" error={e.purpose}><input id="purpose" name="purpose" className="input" placeholder="Inspection, partial release…" required /></Field>
      <Field label="Visitor full legal name" name="visitorName" error={e.visitorName}><input id="visitorName" name="visitorName" className="input" required /></Field>
      <Field label="ID the visitor will present" name="visitorIdType" error={e.visitorIdType}><select id="visitorIdType" name="visitorIdType" className="input"><option>Driver&apos;s license</option><option>US passport</option><option>Foreign passport</option><option>State ID card</option></select></Field>
      <p className="sm:col-span-2 text-[13px] text-mute">Visitors must present the stated government-issued photo ID on arrival. Access is refused if the name does not match an approved request.</p>
      <div className="sm:col-span-2"><Submit className="btn-dark" pendingText="Submitting…">Submit access request</Submit></div>
    </form>
  );
}

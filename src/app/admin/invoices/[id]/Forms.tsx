"use client";
import { useActionState } from "react";
import { recordOfflinePayment } from "../../_actions/finance";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function OfflinePaymentForm({ id }: { id: string }) {
  const [state, action] = useActionState<FormState, FormData>(recordOfflinePayment, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3 sm:items-end">
      <div className="sm:col-span-3"><FormMessage state={state} /></div>
      <input type="hidden" name="id" value={id} />
      <Field label="Method" name="method"><select id="method" name="method" className="input"><option value="ach">ACH</option><option value="wire">Wire transfer</option><option value="check">Check</option></select></Field>
      <Field label="Bank / transaction reference" name="reference"><input id="reference" name="reference" className="input" required /></Field>
      <Submit className="btn-outline-dark" pendingText="Saving…">Record payment</Submit>
    </form>
  );
}

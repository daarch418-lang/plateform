"use client";
import { useActionState } from "react";
import { respondQuote } from "../../_actions/shipping";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function QuoteResponse({ id, amount, validUntil, note }: { id: string; amount?: string; validUntil?: string; note?: string }) {
  const [state, action] = useActionState<FormState, FormData>(respondQuote, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><FormMessage state={state} /></div>
      <input type="hidden" name="id" value={id} />
      <Field label="Quoted amount (USD)" name="amount"><input id="amount" name="amount" inputMode="decimal" defaultValue={amount} className="input" placeholder="e.g. 4,850.00" /></Field>
      <Field label="Valid until" name="validUntil"><input id="validUntil" name="validUntil" type="date" defaultValue={validUntil} className="input" /></Field>
      <div className="sm:col-span-2"><Field label="Note to customer (inclusions, exclusions, assumptions)" name="responseNote"><textarea id="responseNote" name="responseNote" rows={4} defaultValue={note} className="input" /></Field></div>
      <div className="sm:col-span-2 flex flex-wrap gap-2">
        <input type="hidden" name="status" value="QUOTED" /><Submit className="btn-dark" pendingText="Sending…">Send quotation</Submit>
      </div>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { verifyMfa } from "../../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function MfaForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(verifyMfa, undefined);
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Authentication code" name="code" hint="6-digit code from your authenticator app, or one of your recovery codes.">
        <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" autoFocus className="input tracking-[0.3em] text-[18px]" required />
      </Field>
      <Submit className="btn-dark" pendingText="Verifying…">Verify</Submit>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { resetPassword } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState<FormState, FormData>(resetPassword, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <input type="hidden" name="token" value={token} />
      <Field label="New password" name="password" error={e.password} hint="At least 12 characters, including a letter and a number."><input id="password" name="password" type="password" autoComplete="new-password" className="input" required /></Field>
      <Field label="Confirm new password" name="confirm" error={e.confirm}><input id="confirm" name="confirm" type="password" autoComplete="new-password" className="input" required /></Field>
      <Submit className="btn-dark" pendingText="Saving…">Set new password</Submit>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { forgotPassword } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function ForgotForm() {
  const [state, action] = useActionState<FormState, FormData>(forgotPassword, undefined);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-5">
      <FormMessage state={state} />
      <Field label="Email" name="email"><input id="email" name="email" type="email" autoComplete="email" className="input" required /></Field>
      <Submit className="btn-dark" pendingText="Sending…">Send reset link</Submit>
    </form>
  );
}

"use client";
import { useActionState } from "react";
import { changePassword, confirmMfa, disableMfa, type MfaState } from "../actions";
import { Field, FormMessage, Submit, type FormState } from "@/components/ui/Form";

export function ConfirmMfaForm() {
  const [state, action] = useActionState<MfaState, FormData>(confirmMfa, undefined);
  if (state?.codes) {
    return (
      <div>
        <FormMessage state={state} />
        <ul className="grid grid-cols-2 gap-2 font-mono text-[15px] bg-paper-grey p-4">{state.codes.map((c) => <li key={c}>{c}</li>)}</ul>
        <a href="/account/security" className="btn-dark btn-sm mt-6">I&apos;ve saved my codes</a>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4 max-w-xs">
      <FormMessage state={state} />
      <Field label="Code from your app" name="code"><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" className="input tracking-[0.3em]" required /></Field>
      <Submit pendingText="Verifying…">Turn on</Submit>
    </form>
  );
}

export function DisableMfaForm() {
  const [state, action] = useActionState<FormState, FormData>(disableMfa, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3 sm:items-end">
      <div className="sm:col-span-3"><FormMessage state={state} /></div>
      <Field label="Password" name="dpassword"><input id="dpassword" name="password" type="password" autoComplete="current-password" className="input" required /></Field>
      <Field label="Current code" name="dcode"><input id="dcode" name="code" inputMode="numeric" className="input" required /></Field>
      <Submit className="btn-outline-dark" pendingText="…">Turn off</Submit>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState<FormState, FormData>(changePassword, undefined);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3">
      <div className="sm:col-span-3"><FormMessage state={state} /></div>
      <Field label="Current password" name="current" error={e.current}><input id="current" name="current" type="password" autoComplete="current-password" className="input" required /></Field>
      <Field label="New password" name="password" error={e.password}><input id="password" name="password" type="password" autoComplete="new-password" className="input" required /></Field>
      <Field label="Confirm new" name="confirm" error={e.confirm}><input id="confirm" name="confirm" type="password" autoComplete="new-password" className="input" required /></Field>
      <div className="sm:col-span-3"><Submit pendingText="Saving…">Change password</Submit></div>
    </form>
  );
}
